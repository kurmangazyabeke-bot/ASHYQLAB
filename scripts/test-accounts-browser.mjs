import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import dotenv from 'dotenv';

dotenv.config({path: '.env.local', quiet: true});
dotenv.config({path: '.env.vercel.local', quiet: true});
const {query} = await import('../server/db.js');
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LAB_BASE_URL || 'http://localhost:3000';
const out = 'test-results/accounts';
fs.mkdirSync(out, {recursive: true});
const email = 'browser-qa-' + randomUUID() + '@example.test';
const password = randomUUID() + '!';
const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']});
const errors = [];
let userId;

async function newContext(viewport) {
  const context = await browser.newContext({viewport, reducedMotion: 'reduce'});
  context.setDefaultTimeout(25000);
  await context.addInitScript(() => {
    try { localStorage.setItem('vsh-lang', 'ru'); } catch {}
  });
  return context;
}

const context = await newContext({width: 1440, height: 1050});
const page = await context.newPage();
page.on('pageerror', error => errors.push(error.message));
const modal = '#ashyqAuthModal[open]';
const form = '#cloud-auth-form';
async function open(page, route) {
  await page.goto(base + '/' + route, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.AshyqAuth);
  await page.evaluate(() => AshyqAuth.ready);
}
async function fillLogin(page) {
  await page.locator(form + ' [name="email"]').fill(email);
  await page.locator(form + ' [name="password"]').fill(password);
}
async function library(page) {
  await page.locator('.account-work-card').first().waitFor();
  assert.equal(await page.locator('.account-work-card').count(), 3);
}

try {
  await open(page, 'index.html');
  assert.equal(await page.locator('a[href="physics-codex.html"]').count(), 0);
  await page.locator('#cloud-open-account').click();
  await page.locator(modal).waitFor();
  await page.locator(form + ' [name="password"]').fill(password);
  await page.locator('[data-show-password]').click();
  assert.equal(await page.locator('#cloud-password').getAttribute('type'), 'text');
  await page.keyboard.press('Escape');
  await page.locator(modal).waitFor({state: 'hidden'});
  await page.waitForFunction(() => document.activeElement.id === 'cloud-open-account');
  await page.locator('#cloud-open-account').click();
  await page.mouse.click(8, 8);
  await page.locator(modal).waitFor({state: 'hidden'});

  for (const [route, button] of [['presentation.html', '#btn-generate'], ['docs.html', '#btn-generate-doc']]) {
    await open(page, route);
    await page.locator(button).click();
    await page.locator(modal).waitFor();
    assert.match(await page.locator('#cloud-auth-description').textContent(), /Для генерации/);
    await page.locator('[data-cloud-close]').click();
  }
  await open(page, 'studio.html');
  await page.evaluate(() => navigate('editor', 'quiz'));
  await page.getByRole('button', {name: '✨ AI Генерация', exact: true}).click();
  await page.locator(modal).waitFor();
  await page.locator(form + ' [name="email"]').fill(email);
  await page.locator('[data-auth-tab="register"]').click();
  assert.equal(await page.locator(form + ' [name="email"]').inputValue(), email);
  await page.locator(form + ' [name="name"]').fill('Browser Cloud QA');
  await fillLogin(page);
  await page.locator(form + ' [type="submit"]').click();
  await page.waitForFunction(() => AshyqAuth.currentUser && !document.querySelector('#ashyqAuthModal').open);
  userId = await page.evaluate(() => AshyqAuth.currentUser.id);
  assert.match(page.url(), /studio\.html/);
  await page.locator('#save-studio-game').click();
  await page.waitForFunction(() => AshyqAuth.games.length === 1);
  const gameId = await page.evaluate(() => AshyqAuth.games[0].id);
  await page.evaluate(async () => {
    await AshyqAuth.saveDocument({id: crypto.randomUUID(), title: 'Cloud document QA', html: '<h1>Saved lesson</h1><p>Lesson body</p>', docType: 'qmj'});
    await AshyqAuth.saveDocument({id: crypto.randomUUID(), title: 'Cloud presentation QA', docType: 'presentation',
      data: {title: 'Cloud presentation QA', slides: [{title: 'Persisted slide', points: ['Full slide content'], layout: 'title'}]}});
    await AshyqAuth.saveRecord('lab:physics-7-2', {completed: true});
    await AshyqAuth.saveRecord('favorites', ['physics-7-2']);
  });

  await page.locator('#cloud-open-account').click();
  await page.waitForURL('**/account.html');
  await library(page);
  await page.screenshot({path: out + '/account-desktop.png', fullPage: true});
  await page.locator('#work-search').fill('document QA');
  assert.equal(await page.locator('.account-work-card').count(), 1);
  await page.locator('#work-search').fill('');
  await page.locator('#work-filters [data-filter="presentation"]').click();
  assert.equal(await page.locator('.account-work-card').count(), 1);
  await page.locator('[data-work-open]').click();
  await page.waitForURL('**/presentation.html?cloud=*');
  const slideUrl = page.url();
  const title = page.getByPlaceholder('Название презентации...');
  await title.waitFor();
  assert.equal(await title.inputValue(), 'Cloud presentation QA');
  const presentationId = new URL(slideUrl).searchParams.get('cloud');
  const legacy = await context.request.get(base + '/api/slides?' + new URLSearchParams({route: 'get', id: presentationId}));
  assert.equal((await legacy.json()).presentation.slides[0].textBlocks[0].content, 'Full slide content');
  await title.fill('SlideAI browser QA');
  await page.getByRole('button', {name: 'Сохранить', exact: true}).click();
  await page.getByText('Сохранено в БД', {exact: true}).waitFor();
  await page.reload({waitUntil: 'domcontentloaded'});
  await title.waitFor();
  assert.equal(await title.inputValue(), 'SlideAI browser QA');
  const [pptx] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', {name: 'Скачать PPTX', exact: true}).click()
  ]);
  assert.match(pptx.suggestedFilename(), /\.pptx$/);
  assert.equal(await page.locator('[data-platform-theme]').count(), 0);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  await page.screenshot({path: out + '/slideai-editor.png', fullPage: true});

  await open(page, 'account.html?tab=profile');
  await page.locator('#account-profile-form [name="name"]').fill('Aigerim Test');
  await page.locator('#account-profile-form [name="school"]').fill('AshyqLab School');
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 120;
    canvas.height = 80;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(0, 0, 120, 80);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(40, 20, 40, 40);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#profile-photo').setInputFiles({name: 'avatar.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64')});
  await page.locator('#profile-avatar-preview img').waitFor();
  await page.locator('#account-profile-form [type="submit"]').click();
  await page.waitForFunction(() => document.querySelector('.account-hero h1').textContent === 'Aigerim Test');
  assert.ok(await page.locator('.account-hero .cloud-avatar img').isVisible());

  await page.locator('.account-sidebar [data-tab="progress"]').click();
  await page.locator('.account-lab-row').first().waitFor();
  assert.equal(await page.locator('.account-lab-row').count(), 2);
  await page.goBack();
  await page.locator('#account-profile-form').waitFor();

  const second = await newContext({width: 390, height: 900});
  const other = await second.newPage();
  await open(other, 'index.html');
  assert.equal(await other.evaluate(() => AshyqAuth.isLoggedIn()), false);
  await other.locator('#cloud-open-account').click();
  await other.locator(modal).waitFor();
  await other.screenshot({path: out + '/auth-mobile.png'});
  const rect = await other.locator(modal).boundingBox();
  assert.ok(rect.y > 0 && Math.abs(rect.y + rect.height - 900) <= 2);
  await fillLogin(other);
  await other.locator(form + ' [type="submit"]').click();
  await other.waitForURL('**/account.html');
  await library(other);
  assert.equal(await other.locator('.account-hero h1').textContent(), 'Aigerim Test');
  assert.ok(await other.locator('.account-hero img').isVisible());
  await other.setViewportSize({width: 320, height: 870});
  assert.equal(await other.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await other.setViewportSize({width: 390, height: 900});
  await other.screenshot({path: out + '/account-mobile.png', fullPage: true});
  await other.locator('#work-filters [data-filter="document"]').click();
  await other.locator('[data-work-open]').click();
  await other.waitForURL('**/docs.html?cloud=*');
  await other.locator('#a4-document-paper').getByText('Lesson body').waitFor();
  await open(other, 'presentation.html?view=library');
  await other.getByRole('link', {name: 'SlideAI browser QA'}).click();
  await other.getByPlaceholder('Название презентации...').waitFor();
  assert.equal(await other.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await other.screenshot({path: out + '/slideai-editor-mobile.png', fullPage: true});
  await other.goto(base + '/studio.html?gameId=' + gameId + '&auto=1', {waitUntil: 'domcontentloaded'});
  await other.locator('#game-canvas').waitFor();
  await second.close();

  await open(page, 'docs.html');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(async id => {
    const {game} = await AshyqAuth.api('games', {action: 'get', gameId: id});
    game.title = 'Shared game QA';
    window._ashyqCurrentQmjGames = {[id]: game};
    await window.copyQmjGameLink(id, game.template, '');
  }, gameId);
  const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(new URL(sharedUrl).searchParams.get('share'));
  const guest = await newContext({width: 390, height: 900});
  const guestPage = await guest.newPage();
  await guestPage.goto(sharedUrl, {waitUntil: 'domcontentloaded'});
  await guestPage.locator('#game-canvas').waitFor();
  assert.match(await guestPage.locator('#app-root').textContent(), /Shared game QA/);
  assert.equal(await guestPage.evaluate(() => AshyqAuth.isLoggedIn()), false);
  await guest.close();

  const popupPromise = page.waitForEvent('popup');
  await page.evaluate(id => window.openQmjGame(id, 'quiz', ''), gameId);
  const popup = await popupPromise;
  await popup.waitForURL('**/studio.html?gameId=*&auto=1');
  await popup.locator('#game-canvas').waitFor();
  assert.equal(new URL(popup.url()).searchParams.has('payload'), false);
  await popup.close();

  await open(page, 'account.html');
  await page.locator('#work-filters [data-filter="game"]').click();
  await page.locator('[data-delete]').click();
  await page.locator('.account-confirm[open] button[value="cancel"]').click();
  assert.equal(await page.locator('.account-work-card').count(), 1);
  await page.locator('[data-delete]').click();
  await page.locator('.account-confirm[open] button[value="delete"]').click();
  await page.locator('.account-work-card').waitFor({state: 'detached'});
  await page.locator('[data-action="logout"]').click();
  await page.locator('.account-welcome').waitFor();
  assert.equal(await page.locator('.account-work-card').count(), 0);
  console.log('PASS: dismissible auth, editor gates, registration, account library, profile photo, cross-device login, work reopening, sharing, lab journal and logout');
} catch (error) {
  await page.screenshot({path: out + '/failure.png', fullPage: true});
  console.log('Page errors:', errors.map(message => message.slice(0, 220)));
  throw error;
} finally {
  await browser.close();
  if (userId) await query('DELETE FROM ashyq_users WHERE id=$1 AND email=$2', [userId, email]);
}
