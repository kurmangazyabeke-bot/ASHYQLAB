import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { labs, subjects } from '../src/features/laboratories/catalog.js';
import { models } from '../src/features/laboratories/models.js';

// Uses an installed Playwright or the desktop app's bundled runtime, without adding a production dependency.
import {labs as catalog} from '../src/features/laboratories/catalog.js';
import {correctComprehension} from '../src/features/laboratories/comprehension.js';
const answerQuiz=async(page,id)=>{for(const [i,answer] of correctComprehension(catalog.find(l=>l.id===id)).entries()){const field=page.locator('#quiz-'+i);if(await field.evaluate(e=>e.tagName==='SELECT'))await field.selectOption(String(answer));else await field.fill(String(answer));}await page.locator('#comprehension button[type=submit]').click();assert.equal(await page.locator('#comprehension .bad').count(),0);};
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LAB_BASE_URL||'http://127.0.0.1:3000';
const output=path.resolve('test-results/laboratories');fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({headless:true,...(fs.existsSync(chromium.executablePath())?{}:{channel:'chrome'})});
const context=await browser.newContext({viewport:{width:1440,height:1050},acceptDownloads:true});
// These new pages are deliberately independent of external libraries and translation services.
await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
const page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
const go=lab=>page.goto(`${base}/laboratories.html?subject=${lab.subject}&grade=${lab.grade}&lab=${lab.id}`,{waitUntil:'domcontentloaded'});
const change=async(key,value)=>page.locator(`#control-${key}`).evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));},String(value));
const screenshot=name=>page.screenshot({path:path.join(output,name+'.png'),fullPage:!name.startsWith('catalog')});
try{
  await page.goto(`${base}/laboratories.html`,{waitUntil:'networkidle'});
  assert.equal(await page.locator('.lab-card').count(),24);
  await screenshot('catalog-desktop');
  for(const lang of ['ru','en','kk']){
    await page.locator(`[data-uh-lang=${lang}]:visible`).click();assert.equal(await page.locator('html').getAttribute('lang'),lang);assert.equal(await page.locator('.lab-card').count(),24);
  }
  if(process.env.LAB_SKIP_CATALOG_AUDIT!=='1'){
  while(await page.locator('#load-more').isVisible())await page.locator('#load-more').click();assert.equal(await page.locator('.lab-card').count(),labs.length);
  // Every subject/grade catalog is a usable destination, including all original BIO-LAB links.
  for(const [subject,info] of Object.entries(subjects))for(const grade of info.grades){
    await page.goto(`${base}/laboratories.html?subject=${subject}&grade=${grade}`,{waitUntil:'domcontentloaded'});
    await page.locator('.lab-card').first().waitFor();assert.equal(await page.locator('.lab-card').count(),labs.filter(l=>l.subject===subject&&l.grade===grade).length,`${subject}/${grade}`);
  }
  console.log('38 subject/grade catalogs passed.');
  }
  await page.goto(`${base}/laboratories.html?subject=biology&grade=7`,{waitUntil:'networkidle'});assert.equal(await page.locator('.legacy-links a').count(),6);
  await page.locator('#search').fill('несуществующая тема');assert.equal(await page.locator('.lab-card').count(),0);
  await page.locator('#clear-filters').click();await page.locator('.lab-card').first().waitFor();assert.equal(await page.locator('.lab-card').count(),24);

  const checkedModels=new Set();
  if(process.env.LAB_QUICK!=='1'){
  for(const [index,lab] of labs.entries()){
    await go(lab);
    if(lab.model==='language'){
      await page.locator('#check').waitFor();const q=lab.challenge;
      await page.locator('#check').click();assert.equal(await page.locator('#feedback').getAttribute('class'),'feedback bad');
      const ids=q.type==='sequence'?q.answer.map((_,i)=>i):q.options.map((word,i)=>q.answer.includes(word)?i:-1).filter(i=>i>=0);
      for(const id of ids)await page.locator(`[data-tile="${id}"]`).click();
      await page.locator('#check').click();assert.equal(await page.locator('#feedback').getAttribute('class'),'feedback good',lab.id);
    }else{
      await page.locator('#scene').waitFor();assert.ok((await page.locator('#reading-0').textContent()).length,lab.id);
      // Rendering at both extremes catches canvas issues in addition to numerical unit tests.
      if(!checkedModels.has(lab.model)){
        for(const extreme of ['min','max'])for(const control of models[lab.model].controls)await change(control.key,control[extreme]);
        checkedModels.add(lab.model);
      }
    }
    if(index%35===0)console.log(`Rendered and exercised ${index+1}/${labs.length} activities.`);
  }
  assert.equal(checkedModels.size,Object.keys(models).length);
  console.log(`All ${labs.length} activities and ${Object.keys(models).length} numerical models passed.`);
  }else console.log('Quick regression: full activity sweep already verified separately.');

  const ohm=labs.find(lab=>lab.id==='physics-8-1');await go(ohm);
  await page.locator('#reset').click();
  await page.locator('#record').click();assert.equal(await page.locator('#samples tbody tr').count(),0);
  await page.locator('#step').click();
  for(const u of [3,6,9]){await change('u',u);await page.locator('#record').click();}
  assert.equal(await page.locator('#samples tbody tr').count(),3);
  await page.locator('#record').click();assert.equal(await page.locator('#samples tbody tr').count(),3,'Duplicate samples must be rejected');
  await page.locator('#finish').click();assert.equal(await page.locator('#work-status').textContent(),'');
  await page.locator('#hypothesis').fill('Если увеличить напряжение, сила тока возрастёт.');await page.locator('#conclusion').fill('Измерения подтверждают I = U/R при постоянном сопротивлении.');await answerQuiz(page,'physics-8-1');await page.locator('#finish').click();
  assert.ok((await page.locator('#work-status').textContent()).length);
  await screenshot('ohm-desktop');
  await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('#samples tbody tr').count(),3);assert.ok((await page.locator('#work-status').textContent()).length);
  const csvPromise=page.waitForEvent('download');await page.locator('#csv').click();const csv=await csvPromise;await csv.saveAs(path.join(output,csv.suggestedFilename()));
  const csvContent=fs.readFileSync(path.join(output,csv.suggestedFilename()),'utf8');assert.ok(csvContent.includes('0.1'));assert.equal(csvContent.trim().split('\r\n').length,4);
  const reportPromise=page.waitForEvent('download');await page.locator('#download').click();const report=await reportPromise;await report.saveAs(path.join(output,report.suggestedFilename()));assert.ok(fs.readFileSync(path.join(output,report.suggestedFilename()),'utf8').includes('I = U/R'));
  assert.ok(report.suggestedFilename().endsWith('.html'));
  const reportPage=await context.newPage();await reportPage.goto('file:///'+path.join(output,report.suggestedFilename()).replaceAll('\\','/'));assert.equal(await reportPage.locator('table tbody tr').count(),3);assert.equal(await reportPage.locator('.figures img').count(),2);await reportPage.screenshot({path:path.join(output,'report-preview.png'),fullPage:true});await reportPage.close();
  await page.locator('[data-uh-lang=ru]:visible').click();assert.ok((await page.locator('#run').textContent()).includes('Запустить'));assert.equal(await page.locator('#samples tbody tr').count(),3);
  assert.equal(await page.locator('#theme-toggle').count(),0);await screenshot('ohm-light');
  await page.locator('#reset').click();assert.equal(await page.locator('#control-u').inputValue(),'6');assert.equal(await page.locator('#samples tbody tr').count(),3);
  await page.locator('[data-remove="0"]').click();assert.equal(await page.locator('#samples tbody tr').count(),2);assert.equal(await page.locator('#work-status').textContent(),'');
  // Time-dependent experiments can compare identical parameters at different times.
  await go(labs.find(lab=>lab.id==='physics-9-1'));await page.locator('#reset').click();
  for(const time of [1,2,3]){await page.locator('#time-control').evaluate((input,time)=>{input.value=time;input.dispatchEvent(new Event('input',{bubbles:true}));},String(time));await page.locator('#record').click();}
  assert.equal(await page.locator('#samples tbody tr').count(),3);await page.locator('#x-axis').selectOption('time');await page.locator('#y-axis').selectOption('2');assert.ok((await page.locator('#plot-y-label').textContent()).length);
  await page.reload({waitUntil:'domcontentloaded'});assert.equal(await page.locator('#x-axis').inputValue(),'time');assert.equal(await page.locator('#y-axis').inputValue(),'2');
  // The upgraded console supports actual scenario changes, direct numbers, data series and snapshots.
  await go(labs.find(lab=>lab.id==='physics-8-7'));await page.locator('#reset').click();
  for(const scenario of [0,1,2]){await page.locator(`[data-scenario="${scenario}"]`).click();await page.locator('#record').click();}
  assert.equal(await page.locator('#samples tbody tr').count(),3);
  await page.locator('[data-comparison=decrease]').click();assert.equal(await page.locator('#comparison-feedback').getAttribute('class'),'feedback good');
  await page.locator('#number-r1').fill('25');await page.locator('#number-r1').press('Tab');assert.equal(await page.locator('#control-r1').inputValue(),'25');
  await page.locator('[data-adjust=r1][data-direction="1"]').click();assert.equal(await page.locator('#control-r1').inputValue(),'30');
  await page.locator('#sweep').click();assert.ok(await page.locator('#samples tbody tr').count()>=5);
  await page.locator('#playback-speed').selectOption('2');await page.reload({waitUntil:'domcontentloaded'});assert.equal(await page.locator('#playback-speed').inputValue(),'2');
  const snapshotPromise=page.waitForEvent('download');await page.locator('#snapshot').click();const snapshot=await snapshotPromise;assert.ok(snapshot.suggestedFilename().endsWith('.png'));await snapshot.saveAs(path.join(output,snapshot.suggestedFilename()));
  assert.deepEqual([...fs.readFileSync(path.join(output,snapshot.suggestedFilename())).subarray(0,4)],[137,80,78,71]);
  await page.goto(`${base}/laboratories.html?subject=physics&grade=8`,{waitUntil:'domcontentloaded'});const favorite=page.locator('[data-favorite="physics-8-7"]');await favorite.click();assert.equal(await favorite.getAttribute('aria-pressed'),'true');await page.locator('#favorites-only').click();assert.equal(await page.locator('.lab-card').count(),1);await page.reload({waitUntil:'domcontentloaded'});assert.equal(await page.locator('[data-favorite="physics-8-7"]').getAttribute('aria-pressed'),'true');
  await page.locator('#sort-order').selectOption('duration');assert.ok((await page.locator('.lab-card').count())>=6);
  console.log('Scenarios, numeric controls, comparison, measurement series, snapshots, favorites and sorting passed.');

  await context.addInitScript(()=>localStorage.setItem('vsh-theme','dark'));
  for(const [id,name] of [['physics-7-2','lever'],['chemistry-9-2','titration'],['biology-9-2','genetics'],['math-11-1','integral']]){
    await go(labs.find(lab=>lab.id===id));assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');await screenshot(name+'-desktop');
  }
  await page.setViewportSize({width:390,height:844});
  for(const id of ['physics-8-1','chemistry-9-2']){
    await go(labs.find(lab=>lab.id===id));const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false,`Mobile overflow: ${id}`);await screenshot(id+'-mobile');
  }
  await page.goto(`${base}/laboratories.html`,{waitUntil:'networkidle'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await screenshot('catalog-mobile');
  for(const width of [320,768]){await page.setViewportSize({width,height:844});await page.goto(`${base}/laboratories.html?subject=physics&grade=8`,{waitUntil:'domcontentloaded'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`Catalog overflow at ${width}px`);}await page.setViewportSize({width:390,height:844});
  for(const query of ['?subject=unknown','?subject=physics&grade=1','?subject=math&grade=99','?lab=missing','?subject=physics&grade=7&lab=physics-8-1']){
    await page.goto(`${base}/laboratories.html${query}`,{waitUntil:'networkidle'});assert.equal(await page.locator('.lab-card').count(),0);assert.equal(await page.locator('#scene').count(),0);assert.ok(await page.locator('.empty').count());
  }
  assert.deepEqual(errors,[]);
  console.log('Persistence, completion gates, CSV, reports, languages, both themes, mobile layout and invalid routes passed.');

  // Check the actual entry point as a separate smoke check, because it has legacy scripts.
  await page.goto(`${base}/subjects.html`,{waitUntil:'networkidle'});assert.equal(await page.locator('a.class-btn[href^="laboratories.html"]').count(),38);assert.equal(await page.locator('.class-lab-count').count(),38);
  assert.equal(await page.locator('.subject-card').filter({has:page.locator('.class-btn')}).first().locator('.class-btn').first().isVisible(),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Subjects page mobile overflow');
  await screenshot('subjects-mobile');
  const classLink=page.locator('.class-btn').first();await classLink.focus();await page.keyboard.press('Enter');await page.waitForURL('**/laboratories.html?subject=biology&grade=7');assert.equal(await page.locator('.lab-card').count(),labs.filter(l=>l.subject==='biology'&&l.grade===7).length);
  console.log('Subjects page: all 38 links, counters and keyboard navigation passed.');
  // Separate tabs must not overwrite each other's experiment notes.
  const tab2=await context.newPage();await go(labs.find(lab=>lab.id==='physics-7-1'));
  await tab2.goto(`${base}/laboratories.html?subject=chemistry&grade=7&lab=chemistry-7-1`,{waitUntil:'domcontentloaded'});
  await page.locator('#hypothesis').fill('A note from the physics tab.');await page.waitForTimeout(350);
  await tab2.locator('#hypothesis').fill('A note from the chemistry tab.');await tab2.waitForTimeout(350);
  await page.reload({waitUntil:'domcontentloaded'});assert.equal(await page.locator('#hypothesis').inputValue(),'A note from the physics tab.');
  await tab2.reload({waitUntil:'domcontentloaded'});assert.equal(await tab2.locator('#hypothesis').inputValue(),'A note from the chemistry tab.');await tab2.close();
  const blocked=await browser.newContext();await blocked.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('Disabled','QuotaExceededError');};});
  const blockedPage=await blocked.newPage(),blockedErrors=[];blockedPage.on('pageerror',error=>blockedErrors.push(error.message));
  await blockedPage.goto(`${base}/laboratories.html?subject=physics&grade=8&lab=physics-8-1`,{waitUntil:'domcontentloaded'});await blockedPage.locator('#hypothesis').fill('Storage can be unavailable.');await blockedPage.waitForTimeout(400);assert.deepEqual(blockedErrors,[]);assert.ok((await blockedPage.locator('#notice').textContent()).length);await blocked.close();
  console.log('Multiple tabs and unavailable browser storage passed.');
  console.log(`Screenshots and exports: ${output}`);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
