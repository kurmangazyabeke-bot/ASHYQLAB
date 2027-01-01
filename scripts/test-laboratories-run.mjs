import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1050}}),page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.LAB_BASE_URL||'http://localhost:3000';
await context.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
try{
  for(const id of ['physics-7-2','physics-8-1','math-8-4','informatics-10-4','biology-7-1','biology-9-1','physics-11-7']){
    // Last model is resolved from the catalog instead of assuming curriculum numbering.
    let url=base+'/laboratories.html?lab='+id;
    if(id==='physics-11-7'){
      const {labs}=await import('../src/features/laboratories/catalog.js');url=base+'/laboratories.html?lab='+labs.find(l=>l.model==='capacitor').id;
    }
    await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#scene[data-ready=true]').waitFor();
    await page.locator('#reset').click();await page.locator('#playback-speed').selectOption('4');await page.locator('#execution-mode').selectOption('demonstration');
    const before=await page.locator('#scene').screenshot();
    await page.locator('#run').click();
    await page.waitForFunction(()=>Number(document.querySelector('#experiment-progress').value)>0,{timeout:15000});
    if(id==='biology-9-1'){
      await page.locator('#number-i').fill('3');await page.locator('#number-i').press('Tab');
      assert.ok((await page.locator('#run-state').getAttribute('class')).includes('running'),'Dynamic controls must remain live while running');
    }
    await page.waitForFunction(()=>document.querySelectorAll('#samples tbody tr').length>=3,{timeout:60000});
    assert.notDeepEqual(await page.locator('#scene').screenshot(),before,id+' scene must change');
    await page.waitForFunction(()=>document.querySelector('#experiment-progress').value===1,{timeout:60000});
    assert.ok((await page.locator('#result-message').textContent()).includes('✓'));
    assert.equal(await page.locator('#run-state').getAttribute('class'),'run-indicator');
    if(id==='physics-7-2'){
      fs.mkdirSync('test-results/laboratories/run',{recursive:true});
      await page.locator('[data-uh-lang=ru]:visible').click();
      assert.equal(await page.locator('#experiment-progress').evaluate(e=>e.value),1);
      await page.waitForFunction(()=>!document.querySelector('#notice').classList.contains('visible'));
      await page.locator('.stage-panel').screenshot({path:'test-results/laboratories/run/working-experiment.png'});
      const samples=await page.locator('#samples tbody tr').count();await page.reload();assert.equal(await page.locator('#samples tbody tr').count(),samples);
      await page.locator('#run').click();await page.waitForFunction(()=>Number(document.querySelector('#experiment-progress').value)>.03);await page.locator('#run').click();
      const paused=await page.locator('#timer').textContent();await page.waitForTimeout(250);assert.equal(await page.locator('#timer').textContent(),paused);
      await page.locator('#run').click();await page.waitForFunction(old=>document.querySelector('#timer').textContent!==old,paused);
    }
    console.log(id+': start, visible change, automatic measurements and completion passed');
  }
  for(const width of [320,390]){await page.setViewportSize({width,height:900});await page.goto(base+'/laboratories.html?lab=physics-7-2');await page.locator('#scene[data-ready=true]').waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
