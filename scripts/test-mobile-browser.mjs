// Phone layout checks: no sideways overflow, a working bottom bar, compact cards.
// Needs a running site: npm start, or any static server plus LAB_BASE_URL.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LAB_BASE_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });

const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const open = async (page, path) => {
  await page.goto(`${base}/${path}`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
};

try {
  const TABBED = ['index.html', 'laboratories.html', 'subjects.html', 'history.html', 'checker.html', 'account.html', 'photo-credits.html'];
  const PLAIN = ['studio.html', 'docs.html', 'presentation.html', 'biology.html', 'converter.html', 'transform.html', 'photosynthesis.html'];

  await Promise.all([320, 390].map(async width => {
    const context = await browser.newContext({ viewport: { width, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    await context.addInitScript(lang => localStorage.setItem('vsh-lang', lang), width === 320 ? 'ru' : 'kk');
    const page = await context.newPage();
    for (const path of [...TABBED, ...PLAIN]) {
      await open(page, path);
      assert.ok(await overflow(page) <= 1, `${path} overflows at ${width}px`);
      assert.equal(await page.locator('.ashyq-tabbar').count(), TABBED.includes(path) ? 1 : 0, `${path}: bottom bar`);
      if (!TABBED.includes(path)) continue;
      const clipped = await page.locator('.ashyq-tabbar span').evaluateAll(list => list.filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent));
      assert.deepEqual(clipped, [], `${path}: bar labels at ${width}px`);
    }
    await context.close();
  }));

  const context = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const bar = page.locator('.ashyq-tabbar');

  await open(page, 'index.html');
  for (const [selector, limit] of [['.showcase-card', 90], ['.about-card', 130]])
    for (const box of await page.locator(selector).evaluateAll(list => list.map(e => e.offsetHeight)))
      assert.ok(box <= limit, `${selector} is ${box}px tall, expected at most ${limit}px`);
  await page.locator('#heroBurgerBtn').click();
  await page.waitForTimeout(300);
  assert.equal(await bar.isVisible(), false, 'The open menu is not covered by the bar');
  await page.keyboard.press('Escape');
  await page.locator('[data-tab=tools]').click();
  await page.waitForTimeout(900);
  const toolsTop = await page.locator('#aiTools').evaluate(e => e.getBoundingClientRect().top);
  assert.ok(toolsTop >= 0 && toolsTop < 300, `Tools tab scrolls to the tools (top ${toolsTop})`);
  await page.locator('#searchInput').focus();
  assert.equal(await bar.isVisible(), false, 'The bar steps aside for the keyboard');

  await page.evaluate(() => document.activeElement.blur());
  await page.locator('[data-tab=labs]').click();
  await page.waitForURL(/laboratories/);
  await page.locator('.lesson-card').first().waitFor();
  assert.ok(await page.locator('.lesson-card').first().evaluate(e => e.offsetHeight) <= 190, 'Experiment cards are compact');
  await page.locator('.lesson-card .favorite-button').first().click();
  assert.equal(await page.locator('.lesson-card .favorite-button').first().getAttribute('aria-pressed'), 'true');
  await page.locator('.lesson-card .card-open').first().click();
  await page.locator('.workbench').waitFor();
  assert.equal(await bar.isVisible(), false, 'An open experiment uses the full height');
  await page.goBack();
  await page.locator('.lesson-card').first().waitFor();
  assert.equal(await bar.isVisible(), true);

  // Experiments: the scene and the run buttons stay on screen while a slider is used.
  await page.setViewportSize({ width: 390, height: 664 });
  for (const lab of ['physics-7-2', 'chemistry-9-1', 'biology-9-2']) {
    await open(page, `laboratories.html?lab=${lab}`);
    const slider = page.locator('.stage-console input[type=range]').nth(1);
    await slider.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const box = await page.evaluate(() => Object.fromEntries(['.stage3d', '.stage-actions'].map(s => [s, document.querySelector(s).getBoundingClientRect().toJSON()])));
    const track = await slider.boundingBox();
    assert.ok(box['.stage3d'].top >= -1 && box['.stage3d'].bottom < track.y, `${lab}: the scene stays above the slider`);
    assert.ok(box['.stage-actions'].bottom <= 665 && box['.stage-actions'].top > track.y, `${lab}: the run buttons stay below it`);
    assert.ok(await overflow(page) <= 1, `${lab} overflows`);
  }

  // Older labs and simulators: one column, and the scene answers a finger.
  for (const path of ['bio8_lab1.html', 'bio8_lab4.html', 'bio8_lab7.html', 'bio8_lab9.html']) {
    await open(page, path);
    const wide = await page.locator('.main > .pn, .main > .center, .main canvas, .main button').evaluateAll(list => list.filter(e => e.getBoundingClientRect().right > innerWidth + 1).length);
    assert.equal(wide, 0, `${path}: nothing is cut off on the right`);
  }
  await open(page, 'optics.html');
  const canvas = await page.locator('.simulation-container > canvas').boundingBox();
  const touch = await context.newCDPSession(page);
  const at = (dx, dy) => [{ x: canvas.x + dx, y: canvas.y + dy }];
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(80, 80) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(200, 160) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(300);
  assert.notEqual((await page.locator('#ray-count').textContent()).trim(), '0', 'A finger draws a laser');

  await open(page, 'bio8_lab3.html');
  await page.locator('.cbtn').first().click();
  await page.waitForTimeout(600);
  const cure = await page.evaluate('({ organ: CASES[ci].broken, med: MEDICINES.find(m => m.targets.includes(CASES[ci].broken)).id })');
  await page.locator(`#tool-${cure.med}`).tap();
  await page.locator(`#org-${cure.organ}`).tap();
  assert.match(await page.locator('#cell-info').textContent(), /^✅/, 'A medicine is given with two taps');

  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, 'index.html');
  assert.equal(await bar.isVisible(), false, 'No bottom bar on a computer');
  console.log('Phone layouts, the bottom bar and compact cards passed.');
} finally {
  await browser.close();
}
