import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { labs } from '../src/features/laboratories/catalog.js';
import {labs as catalog} from '../src/features/laboratories/catalog.js';
import {correctComprehension} from '../src/features/laboratories/comprehension.js';
const answerQuiz=async(page,id)=>{for(const [i,answer] of correctComprehension(catalog.find(l=>l.id===id)).entries()){const field=page.locator('#quiz-'+i);if(await field.evaluate(e=>e.tagName==='SELECT'))await field.selectOption(String(answer));else await field.fill(String(answer));}await page.locator('#comprehension button[type=submit]').click();assert.equal(await page.locator('#comprehension .bad').count(),0);};
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']}),context=await browser.newContext({viewport:{width:1440,height:1050},acceptDownloads:true}),page=await context.newPage();
const base=process.env.LAB_BASE_URL||'http://localhost:3000',out='test-results/laboratories/practical',errors=[];fs.mkdirSync(out,{recursive:true});
page.on('pageerror',e=>errors.push(e.message));await context.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
const go=async model=>{const l=labs.find(l=>l.model===model);await page.goto(base+'/laboratories.html?lab='+l.id,{waitUntil:'domcontentloaded'});await page.locator('#scene[data-ready=true]').waitFor();await page.locator('#execution-mode').selectOption('manual');return l;};
const num=async(k,v)=>{await page.locator('#number-'+k).fill(String(v));await page.locator('#number-'+k).press('Tab');};
const action=async a=>page.locator('[data-practical-action='+a+']').click();
const answer=async a=>{await page.locator('#practical-answer').fill(String(a));await action('check');assert.ok((await page.locator('#practical-feedback').getAttribute('class')).includes('good'));};
const record=async()=>{const before=await page.locator('#samples tbody tr').count();await page.locator('#record').click();assert.equal(await page.locator('#samples tbody tr').count(),before+1);};
try{
 await go('spring');await page.locator('[data-uh-lang=en]:visible').click();await page.locator('#scene[data-ready=true]').waitFor();assert.equal(await page.locator('#number-k').isVisible(),false);assert.equal(await page.locator('#number-k').isDisabled(),true);
 await num('f',0);await action('zero');await num('f',5);await action('read');assert.ok((await page.locator('#practical-reading').textContent()).includes('20 cm'));await answer(50);await record();
 await num('f',6);await page.locator('#record').click();assert.equal(await page.locator('#samples tbody tr').count(),1);assert.equal(await page.locator('#reading-0').textContent(),'—');
 await page.reload();await page.locator('#scene[data-ready=true]').waitFor();assert.equal(await page.locator('#execution-mode').inputValue(),'manual');assert.equal(await page.locator('#samples tbody tr').count(),1);
 await go('lever');await num('m',200);await num('l',20);await num('r',10);await page.locator('#practical-counterMass').fill('200');await action('check');assert.ok((await page.locator('#practical-feedback').getAttribute('class')).includes('bad'));await page.locator('#practical-counterMass').fill('400');await action('check');assert.ok((await page.locator('#practical-feedback').getAttribute('class')).includes('good'));await record();
 await go('pendulum');await num('l',1);await page.locator('#practical-cycles').fill('2');assert.equal(await page.locator('#number-g').isVisible(),false);await action('read');assert.ok((await page.locator('#practical-feedback').getAttribute('class')).includes('bad'));
 await page.locator('#playback-speed').selectOption('4');await page.locator('#run').click();await page.waitForFunction(()=>document.querySelector('#experiment-progress').value===1);await action('read');assert.ok((await page.locator('#practical-reading').textContent()).includes('4.01'));await answer(9.82);await record();
 await page.locator('.stage3d').screenshot({path:out+'/pendulum.png'});
 await go('microscope');await num('m',100);assert.equal(await page.locator('#number-s').isVisible(),false);await action('read');await answer(40);await record();
 for(const m of [200,300]){await num('m',m);await action('read');await answer(40);await record();}
 await page.locator('#hypothesis').fill('Image size is proportional to magnification.');await page.locator('#conclusion').fill('Three magnifications give the same cell size.');await answerQuiz(page,labs.find(l=>l.model==='microscope').id);await page.locator('#finish').click();assert.ok((await page.locator('#work-status').textContent()).length);
 await page.reload();await page.locator('#scene[data-ready=true]').waitFor();assert.ok((await page.locator('#work-status').textContent()).length);
 await page.locator('#reset').click();assert.equal(await page.locator('#work-status').textContent(),'');
 await go('titration');await num('v',0);await action('zero');await page.locator('[data-practical-dose="1"]').click();await page.locator('[data-practical-dose=".1"]').click();assert.equal(await page.locator('#number-v').inputValue(),'1.1');await action('read');assert.ok((await page.locator('#practical-feedback').getAttribute('class')).includes('bad'));
 await num('v',25);await action('read');await answer(.1);await record();
 const download=page.waitForEvent('download');await page.locator('#csv').click();const file=await download;await file.saveAs(out+'/titration.csv');assert.ok(fs.readFileSync(out+'/titration.csv','utf8').includes('instrument-v1'));
 await page.reload();await page.locator('#scene[data-ready=true]').waitFor();assert.ok((await page.locator('#practical-feedback').getAttribute('class')).includes('good'));
 for(const lang of ['ru','kk','en']){await page.locator('[data-uh-lang='+lang+']:visible').click();await page.locator('#scene[data-ready=true]').waitFor();assert.ok((await page.locator('#practical-panel h3').textContent()).length);assert.equal(await page.locator('#number-a').isVisible(),false);}
 const closeup=page.locator('[data-view=inspect]');await closeup.click();assert.equal(await closeup.getAttribute('aria-pressed'),'true');
 await page.locator('[data-view=reset]').click();assert.equal(await closeup.getAttribute('aria-pressed'),'false');
 await page.setViewportSize({width:390,height:844});await page.locator('#practical-panel').screenshot({path:out+'/titration-mobile.png'});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.goto(base+'/laboratories.html?lab=chemistry-9-5');
 await page.locator('#scene[data-ready=true]').waitFor();
 await page.locator('#execution-mode').selectOption('manual');
 for(const [factor,ph] of [[1,'2'],[10,'3'],[100,'4']]){
   assert.equal(await page.locator('.dilution-flasks [aria-current=step]').getAttribute('data-flask'),String(factor));
   await page.locator('#dilution-read').click();
   assert.equal(await page.locator('#reading-0').textContent(),ph);
   await record();
   if(factor<100)await page.locator('#dilution-transfer').click();
 }
 assert.equal(await page.locator('#dilution-transfer').isDisabled(),true);
 await page.locator('#dilution-first').click();
 assert.equal(await page.locator('#number-d').inputValue(),'1');
 assert.equal(await page.locator('#samples tbody tr').count(),3);
 assert.deepEqual(errors,[]);console.log('PASS: instrument workflows, burette inspection, serial dilution, persistence, export, languages and mobile layout');
}finally{await browser.close();}
