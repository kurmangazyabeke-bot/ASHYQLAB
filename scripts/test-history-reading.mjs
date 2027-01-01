import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LAB_BASE_URL||'http://localhost:3000',out='test-results/history/reading';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true}),context=await browser.newContext({viewport:{width:1440,height:1050},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
const ready=()=>page.locator('#history-map[data-ready=true]').waitFor();
const revealed=()=>page.waitForFunction(()=>document.activeElement?.id==='reading-title'&&Math.abs(document.querySelector('#history-reading').getBoundingClientRect().top)<150);
try {
 await page.goto(base+'/history.html?year=1961&event=gagarin&view=places&place=astana&route=cities&layers=1110');await ready();await page.locator('[data-lang=ru]').dispatchEvent('click');
 await page.locator('#map-events [data-event=gagarin] .marker-core').click();await revealed();
 assert.equal(await page.locator('#event-detail h2').textContent(),'Первый полёт человека в космос');assert.ok((await page.locator('.reader-prose').textContent()).includes('Востоке-1'));assert.ok((await page.locator('.reader-fact-strip').textContent()).includes('12 апреля 1961'));
 const layout=await page.evaluate(()=>{const map=document.querySelector('#map-stage').getBoundingClientRect(),reader=document.querySelector('#history-reading').getBoundingClientRect(),timeline=document.querySelector('.atlas-timeline').getBoundingClientRect(),library=document.querySelector('.event-library').getBoundingClientRect(),main=document.querySelector('.atlas-main').getBoundingClientRect();return {below:reader.top>=map.bottom&&reader.top>=timeline.bottom,width:reader.width/main.width,library:library.top>=reader.bottom};});assert.ok(layout.below&&layout.width>.98&&layout.library);
 await page.locator('#history-reading').screenshot({path:out+'/gagarin-desktop.png'});await page.locator('.atlas-timeline').screenshot({path:out+'/timeline.png'});
 await page.locator('[data-read-event=sputnik]').click();await revealed();assert.equal(await page.locator('#year-number').inputValue(),'1957');assert.equal(await page.locator('#map-events [data-event=gagarin]').count(),0);assert.ok((await page.locator('#event-detail h2').textContent()).includes('спутник'));
 await page.locator('#back-to-map').click();await page.waitForFunction(()=>document.activeElement?.id==='history-map');
 await page.locator('#era-track [data-era=khanate]').click();await revealed();assert.equal(await page.locator('#event-detail').getAttribute('data-kind'),'era');assert.equal(await page.locator('#event-detail h2').textContent(),'Казахское ханство');
 assert.ok(page.url().includes('read=era'));await page.reload();await ready();assert.equal(await page.locator('#event-detail').getAttribute('data-kind'),'era');
 await page.locator('[data-read-event=kasym]').click();await revealed();assert.equal(await page.locator('#year-number').inputValue(),'1513');assert.equal(await page.locator('#event-detail h2').textContent(),'Касым хан и Сайрам');
 await page.goto(base+'/history.html?year=1991&layers=1110');await ready();await page.locator('[data-timeline-event=independence]').focus();await page.keyboard.press('Enter');await revealed();assert.equal(await page.locator('#event-detail h2').textContent(),'Независимость Казахстана');assert.equal(await page.locator('[data-timeline-event=independence]').getAttribute('aria-pressed'),'true');
 for(const lang of ['kk','en','ru']){await page.locator('[data-lang='+lang+']').dispatchEvent('click');assert.ok((await page.locator('.reader-prose').textContent()).length>100);assert.ok((await page.locator('#back-to-map').textContent()).length>5);}
 for(const width of [320,390,768]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width);await page.locator('[data-timeline-event=independence]').click();await revealed();if(width===390)await page.locator('#history-reading').screenshot({path:out+'/mobile.png'});}
 await page.setViewportSize({width:390,height:900});
 await page.goto(base+'/history.html?year=2006&scope=year');await ready();
 const contextCard=page.locator('#year-context');
 await contextCard.waitFor({state:'visible'});
 assert.match(await page.locator('#year-context-title').textContent(),/2006/);
 assert.equal(await page.locator('#map-events [data-event=saryarka]').count(),0);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow in year context');
 await contextCard.screenshot({path:out+'/year-context-mobile.png'});
 await contextCard.locator('[data-read-event=saryarka]').click();await revealed();
 assert.equal(await page.locator('#year-number').inputValue(),'2008');
 assert.equal(await page.locator('#map-events [data-event=saryarka]').count(),1);
 assert.equal(await contextCard.isVisible(),false);
 assert.equal(await page.locator('#theme-toggle').count(),0);await page.locator('#history-reading').screenshot({path:out+'/light.png'});assert.deepEqual(errors,[]);
 console.log('PASS: map and timeline facts open full-width details; era records, linked dates, year context, translations and mobile layout');
}catch(error){await page.screenshot({path:out+'/failure.png',fullPage:true});throw error;}finally{await browser.close();}
