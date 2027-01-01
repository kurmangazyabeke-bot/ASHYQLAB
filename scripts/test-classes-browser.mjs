import assert from 'node:assert/strict';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import dotenv from 'dotenv';
dotenv.config({path: '.env.local', quiet: true});
dotenv.config({path: '.env.vercel.local', quiet: true});
const {query} = await import('../server/db.js');
const {hash, randomToken} = await import('../server/security.js');
const {labs} = await import('../src/features/laboratories/catalog.js');
const {correctComprehension} = await import('../src/features/laboratories/comprehension.js');
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LAB_BASE_URL || 'http://localhost:3000';
const out = 'test-results/classes';
fs.mkdirSync(out, {recursive: true});
const users = [], errors = [];
const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']});

async function signedIn(name, viewport) {
 const id = randomUUID(), token = randomToken(), email = 'class-browser-' + id + '@example.test';
 await query('INSERT INTO ashyq_users(id,email,name,created_at,email_verified) VALUES($1,$2,$3,$4,TRUE)', [id, email, name, Date.now()]);
 users.push({id, email});
 await query('INSERT INTO ashyq_sessions(token_hash,user_id,expires_at) VALUES($1,$2,$3)', [hash(token), id, Date.now() + 3600000]);
 const context = await browser.newContext({viewport, reducedMotion: 'reduce'});
 context.setDefaultTimeout(20000);
 await context.route(/^https?:\/\//, route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
 await context.addInitScript(() => { try { if (!localStorage.getItem('vsh-lang')) localStorage.setItem('vsh-lang', 'ru'); } catch {} });
 await context.addCookies([{name: 'ashyq_session', value: token, url: base}]);
 const page = await context.newPage();
 page.on('pageerror', error => errors.push(error.message));
 return page;
}
const noOverflow = async page => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal overflow');

try {
 const teacher = await signedIn('Гульнара Сериковна', {width: 1280, height: 900});
 const student = await signedIn('Айша Нурланова', {width: 390, height: 844});
 const ohm = labs.find(lab => lab.id === 'physics-8-1');

 // The lab page hands the experiment to a class, including a class created on the way.
 await teacher.goto(base + '/laboratories.html?lab=' + ohm.id);
 await teacher.locator('.assign-lab').click();
 await teacher.locator('.class-callout').getByText(ohm.title.ru).waitFor();
 await teacher.locator('#class-create').fill('8 «Б» <script>');
 await teacher.locator('[data-class-form="create"] [type="submit"]').click();
 const dialog = teacher.locator('.class-dialog');
 await dialog.locator('[name="note"]').fill('Сделайте до урока');
 await dialog.locator('[type="submit"]').click();
 await teacher.locator('.class-assignment').waitFor();
 const code = await teacher.locator('.class-code strong').innerText();

 // Picking another experiment from the catalog inside the dialog, with a deadline.
 await teacher.locator('[data-class-action="assign"]').click();
 await dialog.locator('[data-pick="subject"]').selectOption('biology');
 await dialog.locator('[data-pick="grade"]').selectOption('8');
 assert.ok(await dialog.locator('.class-picker label').count() > 3);
 await dialog.locator('.class-picker input').first().check();
 const tomorrow = await teacher.evaluate(() => { const d = new Date(Date.now() + 86400000); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); });
 await dialog.locator('[name="due"]').fill(tomorrow);
 await teacher.screenshot({path: out + '/teacher-assign.png'});
 await dialog.locator('[type="submit"]').click();
 await teacher.waitForFunction(() => document.querySelectorAll('.class-assignment').length === 2);

 // A student joins from the invite link and sees both tasks.
 await student.goto(base + '/account.html?tab=classes&join=' + code);
 await student.locator('[data-class-action="join"]').click();
 await student.locator('.class-group .account-lab-row').nth(1).waitFor();
 assert.equal(await student.locator('#account-class-badge').innerText(), '2');
 assert.ok(!student.url().includes('join='));
 await noOverflow(student);
 await student.screenshot({path: out + '/student-tasks.png', fullPage: true});

 // Completing the assigned lab in the real lab page reaches the teacher.
 await student.locator('.class-group .account-lab-row', {hasText: ohm.title.ru}).click();
 // A forged flag from the browser console does not count.
 await student.waitForFunction(() => window.AshyqAuth?.currentUser);
 await student.evaluate(() => AshyqAuth.ready);
 assert.equal(await student.evaluate(async id => (await AshyqAuth.saveRecord('lab:' + id, {completed: true})).verified, ohm.id), false);
 await student.locator('#hypothesis').fill('Ток растёт вместе с напряжением');
 await student.locator('#execution-mode').selectOption('manual');
 await student.locator('#step').click();
 for (const voltage of [3, 6, 9]) {
  const input = student.locator('[data-number="u"]');
  await input.fill(String(voltage));
  await input.dispatchEvent('change');
  await student.locator('#record').click();
 }
 for (const [index, answer] of correctComprehension(ohm).entries()) {
  const field = student.locator('#quiz-' + index);
  if (await field.evaluate(element => element.tagName === 'SELECT')) await field.selectOption(String(answer));
  else await field.fill(String(answer));
 }
 await student.locator('#comprehension [type="submit"]').click();
 await student.locator('#conclusion').fill('При постоянном сопротивлении ток пропорционален напряжению');
 // Readings altered on the way are refused, and the page takes its finished mark back.
 const tamper = async route => {
  const body = route.request().postDataJSON();
  for (const sample of body.value?.samples || []) sample.values = sample.values.map(value => value + 1);
  await route.continue({postData: JSON.stringify(body)});
 };
 await student.route('**/api/records', tamper);
 await student.locator('#finish').click();
 await student.locator('#notice', {hasText: 'Сервер не подтвердил работу'}).waitFor();
 assert.equal(await student.locator('#work-status').innerText(), '');
 await student.unroute('**/api/records', tamper);
 const saved = student.waitForResponse(response => response.url().endsWith('/api/records') && response.request().postData().includes('"completed":true') && response.request().postData().includes('samples'));
 await student.locator('#finish').click();
 assert.equal((await (await saved).json()).verified, true);
 await student.goto(base + '/account.html?tab=classes');
 await student.locator('.class-status[data-status="done"]').waitFor();
 assert.equal(await student.locator('#account-class-badge').innerText(), '1');

 await teacher.reload();
 const row = teacher.locator('.class-assignment', {hasText: ohm.title.ru});
 await row.locator('summary').click();
 await row.locator('.class-status[data-status="done"]').waitFor();
 assert.equal(await row.locator('.class-count b').innerText(), '1 / 1');
 await teacher.screenshot({path: out + '/teacher-class.png', fullPage: true});
 await teacher.setViewportSize({width: 390, height: 844});
 await noOverflow(teacher);
 await teacher.screenshot({path: out + '/teacher-mobile.png', fullPage: true});

 // Language switch, sidebar link back to the list, and a guest opening the invite.
 await teacher.setViewportSize({width: 1280, height: 900});
 await teacher.locator('[data-uh-lang="kk"]:visible').first().click();
 await teacher.getByRole('heading', {name: 'Оқушылар'}).waitFor();
 await teacher.locator('[data-tab="classes"]').click();
 await teacher.locator('.class-start').waitFor();
 assert.ok(!teacher.url().includes('class='));
 for (const [tab, selector] of [['progress', '.account-lab-summary'], ['profile', '#account-profile-form'], ['library', '#work-results'], ['classes', '.class-start']]) {
  await teacher.locator('.account-sidebar [data-tab="' + tab + '"]').click();
  await teacher.locator(selector).waitFor();
 }
 await teacher.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
 await teacher.locator('.account-lab-row[data-class-link]').click();
 await teacher.locator('.class-assignment summary').first().click();
 await teacher.screenshot({path: out + '/teacher-dark.png', fullPage: true});
 const guestContext = await browser.newContext();
 await guestContext.route(/^https?:\/\//, route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
 const guest = await guestContext.newPage();
 await guest.addInitScript(() => localStorage.setItem('vsh-lang', 'ru'));
 await guest.goto(base + '/account.html?tab=classes&join=' + code);
 await guest.getByRole('heading', {name: 'Вас пригласили в класс'}).waitFor();

 assert.deepEqual(errors, []);
 console.log('PASS: teacher assigns from a lab and from the picker, student joins, completes, teacher sees the result');
} finally {
 await browser.close();
 for (const user of users) await query('DELETE FROM ashyq_users WHERE id=$1 AND email=$2', [user.id, user.email]);
}
