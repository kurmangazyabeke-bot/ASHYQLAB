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

  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, 'index.html');
  assert.equal(await bar.isVisible(), false, 'No bottom bar on a computer');
  console.log('Phone layouts, the bottom bar and compact cards passed.');
} finally {
  await browser.close();
}
