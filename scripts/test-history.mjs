import { createRequire } from 'node:module';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),base=process.env.LAB_BASE_URL||'http://localhost:3000',out='test-results/history';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']}),context=await browser.newContext({viewport:{width:1440,height:1100},acceptDownloads:true}),page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));await context.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
try{
 await page.goto(base+'/history.html?year=1991');await page.locator('#history-map[data-ready=true]').waitFor();await page.locator('[data-lang=ru]').click();await page.screenshot({path:out+'/desktop.png',fullPage:true});
 assert.equal(await page.locator('#map-events [data-event=independence]').count(),1);assert.equal(await page.locator('#map-events [data-event=astana]').count(),0);
 await page.locator('#year-number').fill('1465');await page.locator('#year-number').press('Tab');assert.equal(await page.locator('#history-map').getAttribute('data-era'),'khanate');assert.equal(await page.locator('#map-events [data-event=founding]').count(),1);assert.equal(await page.locator('#map-events [data-event=independence]').count(),0);
 await page.locator('#map-events [data-event=founding]').click();assert.ok((await page.locator('#event-detail').textContent()).includes('Керей'));assert.ok((await page.locator('.source-button').getAttribute('href')).includes('e-history.kz'));
 await page.locator('#compare').click();await page.locator('#compare-year').fill('1219');await page.locator('#compare-year').press('Tab');assert.equal(await page.locator('#compare-note').isVisible(),true);
 const before=await page.locator('#history-zones').innerHTML();await page.locator('#year-number').fill('1997');await page.locator('#year-number').press('Tab');assert.notEqual(await page.locator('#history-zones').innerHTML(),before);
 await page.locator('#event-scope').selectOption('all');await page.locator('#event-category').selectOption('science');assert.equal(await page.locator('#event-list [data-open]').count(),2);
 await page.locator('#event-search').fill('Гагарин');assert.equal(await page.locator('#event-list [data-open]').count(),1);await page.locator('#event-search').fill('');await page.locator('#event-category').selectOption('all');
 const transform=await page.locator('#map-world').getAttribute('transform');await page.locator('#zoom-in').click();assert.notEqual(await page.locator('#map-world').getAttribute('transform'),transform);await page.locator('#reset-view').click();
 const downloaded=page.waitForEvent('download');await page.locator('#save-map').click();const file=await downloaded;await file.saveAs(out+'/map.png');assert.ok(fs.statSync(out+'/map.png').size>30000);
 await page.locator('#year-number').fill('-500');await page.locator('#year-number').press('Tab');assert.equal(await page.locator('#history-map').getAttribute('data-era'),'ancient');await page.locator('#event-scope').selectOption('year');assert.ok(await page.locator('[data-event=saka]').count());
 await page.locator('#year-number').fill('1991');await page.locator('#year-number').press('Tab');await page.locator('#event-scope').selectOption('era');await page.locator('#next-event').click();assert.equal(await page.locator('#year-number').inputValue(),'1992');
 await page.reload();await page.locator('#history-map[data-ready=true]').waitFor();assert.equal(await page.locator('#year-number').inputValue(),'1992');
 await page.locator('#play-history').click();await page.waitForFunction(()=>document.querySelector('#year-number').value==='1993');await page.locator('#play-history').click();
 for(const lang of ['kk','en','ru']){await page.locator('[data-lang='+lang+']').click();assert.ok((await page.locator('.atlas-heading h1').textContent()).length);}
 for(const width of [320,390,768]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width);await page.screenshot({path:out+'/mobile-'+width+'.png',fullPage:true});}
 assert.equal(await page.locator('#theme-toggle').count(),0);await page.screenshot({path:out+'/light.png',fullPage:true});
 await page.goto(base+'/subjects.html');await page.locator('[data-subject=history]').waitFor();assert.equal(await page.locator('[data-subject=kazakh],[data-subject=english],[data-subject=russian]').count(),0);assert.equal(await page.locator('.subject-tile').count(),7);await page.locator('[data-subject=history] h3 a,[data-subject=history] .subject-card-header a').first().click();await page.waitForURL('**/history.html');
 await page.goto(base+'/index.html');assert.equal(await page.locator('[data-subject=kazakh],[data-subject=english],[data-subject=russian]').count(),0);await page.locator('#searchInput').fill('история');await page.locator('#searchResults a[href="history.html"]').waitFor();
 await page.goto(base+'/laboratories.html');await page.locator('.history-portal').waitFor();assert.equal(await page.locator('#subject-filter option').count(),8);assert.equal(await page.locator('a[href*="subject=english"],a[href*="subject=kazakh"],a[href*="subject=russian"]').count(),0);
 await page.goto(base+'/grammar.html');await page.waitForURL('**/subjects.html');assert.deepEqual(errors,[]);console.log('PASS: historical map, periods, sources, filters, zoom, comparison, export, persistence, playback, languages, mobile, dark theme and subject removal');
}finally{await browser.close();}
