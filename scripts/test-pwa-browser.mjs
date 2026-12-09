import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import sharp from 'sharp';
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.LAB_BASE_URL || 'http://localhost:3000';
const browser = await chromium.launch({headless: true, args: ['--enable-unsafe-swiftshader']});
const options = {viewport: {width:390,height:844}, isMobile:true, hasTouch:true,
  userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1'};
const context = await browser.newContext(options);
await context.addInitScript(() => { try { localStorage.setItem('vsh-lang','ru'); } catch {} });
const page = await context.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  const response = await context.request.get(base+'/manifest.webmanifest');
  assert.equal(response.status(),200);
  assert.match(response.headers()['content-type'],/manifest\+json|application\/json/);
  const manifest = await response.json();
  assert.equal(manifest.display,'standalone');
  assert.equal(manifest.scope,'/');
  assert.equal(manifest.id,'/');
  assert.equal(new URL(manifest.start_url,base).origin,new URL(base).origin);
  for (const icon of manifest.icons) {
    const image = await context.request.get(base+icon.src);
    assert.equal(image.status(),200);
    const metadata = await sharp(await image.body()).metadata();
    assert.equal(`${metadata.width}x${metadata.height}`,icon.sizes);
    assert.equal(metadata.hasAlpha,false,'solid home screen icon background');
  }
  for(const route of ['index','subjects','laboratories','history','docs','presentation','studio','account','admin']) {
    const html = await (await context.request.get(`${base}/${route}.html`)).text();
    assert.match(html,/rel="manifest" href="\/manifest.webmanifest"/);
    assert.match(html,/name="apple-mobile-web-app-capable" content="yes"/);
  }
  await page.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  const card = page.locator('#pwa-install-card');
  await card.waitFor({state:'visible'});
  await page.locator('.site-preloader').waitFor({state:'hidden'});
  await card.getByRole('button',{name:'Установить',exact:true}).click();
  const dialog = page.locator('.pwa-install-dialog');
  await dialog.waitFor({state:'visible'});
  assert.equal(await dialog.locator('li').count(),4);
  assert.match(await dialog.textContent(),/Safari/);
  assert.match(await dialog.textContent(),/Поделиться/);
  assert.match(await dialog.textContent(),/На экран/);
  assert.match(await dialog.textContent(),/веб-приложение/);
  assert.equal(await dialog.evaluate(node=>node.contains(document.activeElement)),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  fs.mkdirSync('test-results/pwa',{recursive:true});
  await page.screenshot({path:'test-results/pwa/iphone-install.png'});
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.equal(await card.locator('button').evaluate(button=>button===document.activeElement),true);
  await page.locator('#navHamburgerBtn').click();
  await page.locator('#mobileDrawer [data-install-app]').click();
  await dialog.waitFor({state:'visible'});
  assert.equal(await page.locator('#mobileDrawer').getAttribute('aria-hidden'),'true');
  await dialog.locator('.pwa-done').click();
  assert.equal(await page.locator('#navHamburgerBtn').evaluate(button=>button===document.activeElement),true);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:45000});
  assert.equal(await page.evaluate(async()=> (await fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"action":"session"}'})).status),200);
  await page.goto(base+'/docs.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const cached = await page.evaluate(async()=> {
    const values=[];
    for(const name of await caches.keys()) if(name.startsWith('ashyqlab-app-')) for(const req of await (await caches.open(name)).keys()) values.push(new URL(req.url).pathname);
    return values.sort();
  });
  assert.deepEqual(cached,['/assets/app/icon-192.png','/offline.html']);
  await context.setOffline(true);
  await page.goto(base+'/account.html?offline-test=1',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('h1').textContent(),'Подключитесь к интернету');
  assert.equal(await page.evaluate(()=>fetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"action":"session"}'}).then(()=>false,()=>true)),true);
  await page.screenshot({path:'test-results/pwa/offline.png'});
  await context.setOffline(false);
  await page.locator('#retry').click().catch(()=>{});
  await page.waitForFunction(()=>!!document.querySelector('[data-account-page]'));
  const installed = await browser.newContext(options);
  await installed.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  const app = await installed.newPage();
  await app.goto(base+'/index.html',{waitUntil:'domcontentloaded'});
  await app.waitForFunction(()=>document.documentElement.dataset.appMode==='standalone');
  assert.equal(await app.locator('#pwa-install-card').isVisible(),false);
  await installed.close();
  assert.deepEqual(errors,[]);
  console.log('PASS: manifest, 9 app pages, icons, iPhone installation guide, focus, mobile layout, service worker, offline recovery, API privacy and standalone mode');
} finally {await browser.close();}
