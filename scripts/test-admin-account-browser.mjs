import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LAB_BASE_URL || 'http://localhost:3000';
const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;
if (!email || !password) throw new Error('Set TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD.');
const browser = await chromium.launch({headless: true});
const context = await browser.newContext({viewport: {width: 1440, height: 1000}});
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  assert.equal((await context.request.post(base + '/api/admin', {data: {action: 'summary'}})).status(), 403);
  const rejected = await context.request.post(base + '/api/auth', {data: {action: 'login', email, password: 'incorrect-password'}});
  assert.equal(rejected.status(), 401);
  await page.goto(base + '/docs.html', {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.AshyqAuth);
  await page.evaluate(() => AshyqAuth.ready);
  assert.equal(await page.locator('#input-teacher-name').getAttribute('placeholder'), 'Әмір Ізбасар');
  await page.locator('#cloud-open-account').click();
  await page.locator('#cloud-auth-form [name="email"]').fill(email);
  await page.locator('#cloud-auth-form [name="password"]').fill(password);
  await page.locator('#cloud-auth-form [type="submit"]').click();
  await page.waitForURL('**/admin.html');
  await page.waitForFunction(() => window.AshyqAuth?.currentUser?.isAdmin === true);
  const user = await page.evaluate(() => AshyqAuth.currentUser);
  assert.equal(user.email, email.toLowerCase());
  assert.equal(user.name, 'Әмір Ізбасар');
  const session = await context.request.post(base + '/api/auth', {data: {action: 'session'}});
  assert.equal((await session.json()).user.isAdmin, true);
  for (const action of ['summary', 'list', 'analytics', 'audit', 'maintenance']) {
    const response = await context.request.post(base + '/api/admin', {data: {action}});
    assert.equal(response.status(), 200, action);
  }
  await page.goto(base + '/admin.html', {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.AshyqAuth?.currentUser?.isAdmin === true);
  await page.locator('#admin-totals > div').first().waitFor();
  fs.mkdirSync('test-results/accounts', {recursive: true});
  await page.screenshot({path: 'test-results/accounts/izbasar-admin.png', fullPage: true});
  await page.reload({waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.AshyqAuth?.currentUser?.isAdmin === true);
  assert.deepEqual(errors, []);
  const logout = await context.request.post(base + '/api/auth', {data: {action: 'logout'}});
  assert.equal(logout.status(), 200);
  assert.equal((await context.request.post(base + '/api/admin', {data: {action: 'summary'}})).status(), 403);
  console.log('PASS: teacher example, administrator UI login, own identity, analytics, maintenance, reload persistence and logout');
} finally { await browser.close(); }
