import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LAB_BASE_URL||'http://127.0.0.1:3000';
const output=path.resolve('test-results/laboratories');fs.mkdirSync(output,{recursive:true});
// Explicit software WebGL lets this interaction test run on machines without a GPU.
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
const watchViewer=locator=>locator.evaluate(canvas=>{
  canvas.dataset.detached='false';
  new MutationObserver(records=>{for(const record of records)for(const node of record.removedNodes)if(node===canvas||node.contains?.(canvas))canvas.dataset.detached='true';}).observe(document.body,{childList:true,subtree:true});
});
let debugPage;
try{
  const context=await browser.newContext({viewport:{width:Number(process.env.LAB_VIEWPORT_WIDTH)||1440,height:1000},reducedMotion:'reduce'});
  await context.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  let page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Page error:',e.message);});
  debugPage=page;
  page.setDefaultTimeout(15000);
  page.on('requestfailed',request=>{if(request.isNavigationRequest())console.log('Navigation failed:',request.url(),request.failure()?.errorText);});
  if(process.env.LAB_SEARCH_ONLY!=='1'){
  await page.goto(base+'/subjects.html',{waitUntil:'networkidle'});
  const host=page.locator('[data-microscope]'),canvas=page.locator('.microscope-canvas');
  await page.locator('[data-microscope][data-ready=true]').waitFor();
  assert.equal(await host.getAttribute('data-engine'),'webgl');
  assert.equal(await canvas.evaluate(c=>c.getContext('webgl2') instanceof WebGL2RenderingContext),true);
  const before=await canvas.screenshot();await canvas.focus();await page.keyboard.press('ArrowRight');
  assert.notDeepEqual(await canvas.screenshot(),before,'Rotating the real geometry must change rendered pixels');
  await page.locator('[data-microscope-action=in]').click();assert.equal(await canvas.getAttribute('data-zoom'),'1.10');
  await page.locator('[data-microscope-action=reset]').click();assert.equal(await canvas.getAttribute('data-zoom'),'1.00');assert.equal(await canvas.getAttribute('data-rotation'),'-0.380');
  const bounds=await canvas.boundingBox();await page.mouse.move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.5);await page.mouse.down();await page.mouse.move(bounds.x+bounds.width*.7,bounds.y+bounds.height*.5,{steps:8});await page.mouse.up();assert.notEqual(await canvas.getAttribute('data-rotation'),'-0.380');
  console.log('WebGL geometry, pointer, keyboard and zoom passed.');
  const angle=await canvas.getAttribute('data-rotation');await page.locator('[data-microscope-action=fullscreen]').click();await page.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:10000});assert.equal(await canvas.getAttribute('data-rotation'),angle);await page.locator('[data-microscope-action=fullscreen]').click();await page.waitForFunction(()=>!document.fullscreenElement,null,{timeout:10000});assert.equal(await canvas.getAttribute('data-rotation'),angle);
  console.log('Full-screen entry and exit preserve the model view.');
  await watchViewer(canvas);
  for(const lang of ['ru','en','kk']){await page.locator(`[data-lang=${lang}]`).click();await page.locator('[data-microscope][data-ready=true]').waitFor();assert.equal(await page.locator('.class-btn').count(),38);assert.equal(await page.locator('.subject-cover-photo').count(),7);}
  assert.equal(await canvas.getAttribute('data-rotation'),angle,'Language switches preserve the chosen 3D view');
  assert.equal(await canvas.getAttribute('data-detached'),'false','Translation must never detach the active WebGL canvas');
  assert.equal(await page.locator('#theme-toggle').count(),0);
  for(const width of [320,390,768,1024,1440]){
    await page.setViewportSize({width,height:900});
    for(const url of ['subjects.html','laboratories.html?subject=physics&grade=8','history.html','photo-credits.html']){
      await page.goto(base+'/'+url,{waitUntil:'domcontentloaded'});await page.locator('#main h1').first().waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${width}px: ${url}`);
    }
  }
  await page.goto(base+'/index.html',{waitUntil:'networkidle'});await page.locator('.home-labs-preview [data-ready=true]').waitFor();
  console.log('Subject languages, themes and 20 page layouts passed.');
  assert.equal(await page.locator('.home-labs-preview .laboratory-art').count(),0);
  assert.equal(await page.locator('.home-labs-cta').getAttribute('href'),'subjects.html');
  const homeViewer=await page.locator('.microscope-canvas').elementHandle();
  await watchViewer(page.locator('.microscope-canvas'));
  await page.locator('#sitePreloader').waitFor({state:'detached'});
  await page.locator('.home-labs-preview').screenshot({path:path.join(output,'platform-home-3d.png')});
  for(const width of [320,390,768,1024,1280,1440,1920]){
    await page.setViewportSize({width,height:1000});
    await page.waitForFunction(mobile => {
      const search=document.querySelector('.search-wrapper');
      const hero=document.querySelector('.dashboard-header');
      const tools=document.querySelector('.showcase-grid');
      const preview=document.querySelector('.home-labs-preview');
      return mobile
        ? search.nextElementSibling===hero && hero.nextElementSibling===tools && tools.nextElementSibling===preview
        : hero.nextElementSibling===preview && preview.nextElementSibling===tools && tools.nextElementSibling===search;
    },width<=768);
    for(const lang of ['ru','en','kk']){
      if(width<=768){
        await page.locator('#navHamburgerBtn').click();
        await page.locator(`#mobileDrawer [data-lang=${lang}]`).click();
        await page.keyboard.press('Escape');
      }else await page.locator(`.top-nav [data-lang=${lang}]`).click();
      assert.equal(await page.locator('.top-nav [data-i18n=navLaboratories]').textContent(),{ru:'Лаборатории',en:'Laboratories',kk:'Зертханалар'}[lang]);
      assert.equal(await page.evaluate(()=>{const nav=document.querySelector('.top-nav').getBoundingClientRect(),actions=document.querySelector('.nav-actions').getBoundingClientRect();return actions.right>nav.right+1||actions.left<nav.left;}),false,`Home navigation: ${width}/${lang}`);
      assert.equal(await page.evaluate(()=>{const a=document.querySelector('.nav-brand').getBoundingClientRect(),b=document.querySelector('.nav-actions').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}),false,`Brand overlaps actions: ${width}/${lang}`);
      assert.equal(await page.evaluate(()=>{const menu=document.querySelector('.nav-links-center');if(getComputedStyle(menu).display==='none')return false;const end=Math.max(...[...menu.children].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.getBoundingClientRect().right));return end>document.querySelector('.nav-actions').getBoundingClientRect().left;}),false,`Menu overlaps actions: ${width}/${lang}`);
    }
  }
  console.log('All 21 home navigation layouts passed.');
  assert.equal(await homeViewer.evaluate(e=>e.isConnected),true,'Home language changes reuse the live WebGL canvas');
  assert.equal(await homeViewer.getAttribute('data-detached'),'false','Home translation must keep the WebGL subtree connected');
  }else await page.goto(base+'/index.html',{waitUntil:'networkidle'});
  await page.locator('.home-labs-preview').waitFor();await page.locator('#sitePreloader').waitFor({state:'detached'});
  await page.locator('#searchInput').fill('физика 8 класс');assert.equal(await page.locator('[data-curriculum-result]').count(),7);assert.ok((await page.locator('.search-catalog-footer').textContent()).includes('9'));
  await page.locator('.search-catalog-footer').click({noWaitAfter:true});await page.waitForURL(url=>url.pathname.endsWith('/laboratories.html')&&url.searchParams.get('q')==='физика 8 класс',{waitUntil:'commit',timeout:15000});await page.locator('.lab-card').first().waitFor();assert.equal(await page.locator('.lab-card').count(),9);assert.equal(await page.locator('#search').inputValue(),'физика 8 класс');
  await page.goto(base+'/index.html',{waitUntil:'networkidle'});await page.locator('#searchInput').fill('Ома');await page.locator('#searchInput').press('ArrowDown');assert.ok(await page.locator('#searchInput').getAttribute('aria-activedescendant'));await page.locator('#searchInput').press('Enter',{noWaitAfter:true});await page.waitForURL('**/laboratories.html?subject=physics&grade=8&lab=physics-8-1',{waitUntil:'domcontentloaded',timeout:30000});await page.locator('#scene').waitFor();
  await page.goto(base+'/index.html',{waitUntil:'networkidle'});await page.locator('#searchInput').fill('калькулятор');assert.ok(await page.locator('#searchResults a[href="calculator.html"]').count());await page.locator('#searchInput').press('Escape');assert.equal(await page.locator('#searchInput').getAttribute('aria-expanded'),'false');await page.locator('#searchClear').click();assert.equal(await page.locator('#searchInput').inputValue(),'');
  await page.setViewportSize({width:390,height:844});await page.locator('#navHamburgerBtn').click();assert.equal(await page.locator('#mobileDrawer').getAttribute('aria-hidden'),'false');assert.ok(await page.locator('#mobileDrawer a[href="laboratories.html"]').isVisible());assert.equal(await page.locator('#mobileDrawer a[href="physics-codex.html"]').count(),0);await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  const fallback=await browser.newContext();await fallback.route('**/microscope3d.js',r=>r.abort());
  const offline=await fallback.newPage();await offline.goto(base+'/subjects.html');await offline.locator('[data-ready=fallback]').waitFor();
  assert.equal(await offline.locator('.class-btn').count(),38,'Unavailable 3D must not block subjects');
  await fallback.close();await context.close();
  console.log(process.env.LAB_SEARCH_ONLY==='1'?'Curriculum search, keyboard navigation, legacy tools, mobile menu and fallback passed.':'WebGL, full screen, keyboard, pointer, zoom, 20 page layouts, 21 home navigation layouts, curriculum search, legacy tools, mobile menu and fallback passed.');
}catch(error){
  console.error('Design check failed:',error.message);
  if(debugPage&&!debugPage.isClosed()){
    console.log('Failure URL:',debugPage.url());
    await debugPage.screenshot({path:path.join(output,'platform-failure.png'),timeout:5000}).catch(e=>console.log('Failure capture:',e.message.split('\n')[0]));
  }
  throw error;
}finally{await browser.close();}
