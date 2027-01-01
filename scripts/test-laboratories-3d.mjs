import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import {labs} from '../src/features/laboratories/catalog.js';
import {calculate} from '../src/features/laboratories/models.js';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.LAB_BASE_URL||'http://127.0.0.1:3000',out=path.resolve('test-results/laboratories/3d');fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1050},acceptDownloads:true,reducedMotion:'reduce'});
await context.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
page.on('console',message=>{if(['error','warning'].includes(message.type())&&/INVALID_|texSubImage|WebGLProgram|shader error/i.test(message.text()))errors.push(message.text());});
const go=async id=>{const lab=labs.find(l=>l.id===id);await page.goto(base+`/laboratories.html?subject=${lab.subject}&grade=${lab.grade}&lab=${id}`,{waitUntil:'domcontentloaded'});await page.locator('#scene[data-ready=true]').waitFor();assert.equal(await page.locator('#scene').getAttribute('data-engine'),'webgl');};
try{
  // Every production assembly must actually render, not just create a valid JS object.
  await go('physics-7-2');
  const result=process.env.LAB_INTERACTION_ONLY==='1'?labs.length:await page.evaluate(async()=>{
    const {labs}=await import('/src/features/laboratories/catalog.js');
    const {createPreviewRenderer}=await import('/src/features/laboratories/three/viewer.js');
    const canvas=document.createElement('canvas'),preview=createPreviewRenderer();let rendered=0;
    try{for(const lab of labs){preview.render(canvas,lab,'ru');if(canvas.dataset.engine!=='webgl-render')throw Error(lab.id);rendered++;}}finally{preview.dispose();}
    return rendered;
  });assert.equal(result,labs.length);if(process.env.LAB_INTERACTION_ONLY!=='1')console.log(`All ${labs.length} assemblies rendered through real WebGL.`);
  for(const [id,name]of [['physics-7-2','lever'],['physics-8-7','resistors'],['physics-8-9','lens'],['chemistry-9-2','titration'],['biology-7-1','microscope'],['biology-8-1','heart'],['biology-9-1','osmosis'],['math-11-1','integral'],['informatics-9-7','sorting']]){
    await go(id);await page.locator('.stage3d').screenshot({path:path.join(out,name+'.png')});
  }
  for(const id of ['informatics-9-3','informatics-10-4','biology-10-6','math-8-4','informatics-9-6']){
    await go(id);const lab=labs.find(l=>l.id===id);
    for(let i=0;i<lab.presets.length;i++){
      await page.locator(`[data-scenario="${i}"]`).click();
      const expected=calculate(lab,lab.presets[i].parameters,lab.model==='osmoticPair'?15:0);
      for(let output=0;output<expected.length;output++){
        const actual=Number((await page.locator(`#reading-${output}`).textContent()).replace(/\s/g,'').replace(',','.'));
        assert.ok(Math.abs(actual-expected[output])<.011,`${id}/${i}/${output}: ${actual} vs ${expected[output]}`);
      }
    }
    await page.locator('.stage3d').screenshot({path:path.join(out,lab.model+'.png')});
    if(lab.model==='halfadder'){
      const input=JSON.parse(await page.locator('#scene').getAttribute('data-pick-points')).find(p=>p.key==='a'),box=await page.locator('#scene').boundingBox();
      assert.ok(input);await page.mouse.click(box.x+box.width*input.x,box.y+box.height*input.y);
      assert.equal(await page.locator('#number-a').inputValue(),'0','The mounted 3D switch must change the real half-adder input');
      assert.equal(await page.locator('#reading-0').textContent(),'1');assert.equal(await page.locator('#reading-1').textContent(),'0');
    }
    for(const control of await page.locator('.control-number').all()){
      const min=await control.getAttribute('min'),max=await control.getAttribute('max');
      await control.fill(min);await control.press('Tab');await control.fill(max);await control.press('Tab');
    }
    await page.locator('[data-scenario="0"]').click();
  }
  console.log('Five distinct investigations passed real WebGL, scenario readings and parameter limits.');
  await go('physics-7-2');const canvas=page.locator('#scene');
  const before=await canvas.screenshot();await canvas.focus();await page.keyboard.press('ArrowRight');assert.notDeepEqual(await canvas.screenshot(),before);assert.notEqual(await canvas.getAttribute('data-yaw'),'0.450');
  await page.locator('[data-view=in]').click();await page.waitForFunction(()=>document.querySelector('#scene').dataset.zoom==='1.15');await page.locator('[data-view=reset]').click();await page.waitForFunction(()=>document.querySelector('#scene').dataset.zoom==='1.00');
  const point=JSON.parse(await canvas.getAttribute('data-pick-points')).find(p=>p.key==='l');assert.ok(point,'The weight must be raycastable');
  const rect=await canvas.boundingBox(),old=await page.locator('#number-l').inputValue();await page.mouse.move(rect.x+rect.width*point.x,rect.y+rect.height*point.y);await page.mouse.down();await page.mouse.move(rect.x+rect.width*point.x+55,rect.y+rect.height*point.y-20,{steps:8});await page.mouse.up();assert.notEqual(await page.locator('#number-l').inputValue(),old,'Dragging a 3D weight must change the actual torque model');
  await page.locator('[data-view=explode]').click();assert.equal(await page.locator('[data-view=explode]').getAttribute('aria-pressed'),'true');
  const view=await canvas.getAttribute('data-yaw');await page.locator('[data-uh-lang=en]:visible').click();await page.locator('#scene[data-ready=true]').waitFor();assert.equal(await page.locator('#scene').getAttribute('data-yaw'),view,'Translation must preserve the camera view');assert.equal(await page.locator('[data-view=explode]').getAttribute('aria-pressed'),'true');
  const download=page.waitForEvent('download');await page.locator('#snapshot').click();const image=await download;await image.saveAs(path.join(out,'snapshot.png'));assert.ok(fs.statSync(path.join(out,'snapshot.png')).size>10000);
  await go('chemistry-8-1');
  assert.ok(await page.evaluate(()=>{
    const scene=document.querySelector('.stage3d').getBoundingClientRect();
    const console=document.querySelector('#stage-console').getBoundingClientRect();
    return Math.abs(scene.right-console.left)<2&&Math.abs(scene.top-console.top)<2;
  }),'The parameter console sits beside the scene without covering the canvas');
  await page.locator('#fullscreen').click();
  await page.waitForFunction(()=>document.fullscreenElement?.classList.contains('stage-panel'));
  await page.locator('#execution-mode').selectOption('manual');
  await page.locator('#step').click();
  await page.locator('#record').click();
  assert.equal(await page.locator('#samples tbody tr').count(),1);
  await page.locator('#fullscreen').click();
  await page.waitForFunction(()=>!document.fullscreenElement);
  await page.setViewportSize({width:390,height:844});
  await page.locator('#stage-console-jump').click();
  await page.waitForFunction(()=>document.activeElement?.id==='stage-console-title');
  for(const width of[320,390,768]){await page.setViewportSize({width,height:900});await go('physics-8-7');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
  assert.deepEqual(errors,[]);console.log('Orbit, zoom, apparatus dragging, exploded view, snapshots, full-screen controls and mobile layouts passed.');
}catch(error){console.error('3D failure:',page.url());await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});throw error;}finally{await browser.close();}
