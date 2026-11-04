import test from 'node:test';
import assert from 'node:assert/strict';
import { labs } from '../src/features/laboratories/catalog.js';
import { parametersFor,calculate } from '../src/features/laboratories/models.js';
import { lessonSetups } from '../src/features/laboratories/lesson-setups.js';
import { blueprintFor } from '../src/features/laboratories/three/blueprints.js';
import { buildAssembly } from '../src/features/laboratories/three/assembly.js';
import { createRun,advanceRun } from '../src/features/laboratories/run-engine.js';
import { loopFrame,searchFrame,robotFrame,robotProgram,processDuration } from '../src/features/laboratories/execution.js';
import { measurement,restoreMeasurements,assessedSamples } from '../src/features/laboratories/measurement-data.js';
import { languageAssessment } from '../src/features/laboratories/language-feedback.js';
const lab=model=>labs.find(l=>l.model===model),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
test('Removed language lessons cannot be returned by the active catalog',()=>{assert.equal(labs.some(l=>l.model==='language'),false);});
test('All 237 lessons have explicit stable apparatus and version assignments',()=>{
  assert.equal(Object.keys(lessonSetups).length,labs.length);
  for(const l of [...labs].reverse()){assert.equal(blueprintFor(l).model,l.model);assert.ok(lessonSetups[l.id].modelVersion);const changed=blueprintFor(l);changed.mode='invalid';assert.notEqual(blueprintFor(l).mode,'invalid');}
  assert.throws(()=>blueprintFor({id:'unregistered',model:'logic'}),/Explicit lesson/);
});
test('Manual runs hold chosen parameters for every numerical lesson and terminate',()=>{
  for(const l of labs.filter(l=>l.model!=='language')){
    const p=parametersFor(l),run=createRun(l,p,0,'manual');let result;
    for(let i=0;i<5;i++){result=advanceRun(run,run.duration/4);assert.deepEqual(result.parameters,p,l.id);assert.ok(calculate(l,result.parameters,result.time).every(Number.isFinite),l.id);}
    assert.ok(result.done,l.id);
  }
  const n=lab('network');close(createRun(n,{s:100,r:1},0,'manual').duration,800);
});
test('Nested loops execute the actual body count and never restart after completion',()=>{
  for(const n of[1,3,20])for(const m of[1,4,20]){
    const total=n*m;assert.equal(loopFrame({n,m},0).completed,0);assert.equal(loopFrame({n,m},.08).completed,1);assert.equal(loopFrame({n,m},total*.08).completed,total);assert.equal(loopFrame({n,m},1000).completed,total);
  }
});
test('Robot counts row-body commands separately from turns and row transfers',()=>{
  const p={n:3,m:4},program=robotProgram(p),final=robotFrame(p,program.length*.12);
  assert.equal(program.filter(s=>s.kind==='body').length,12);assert.equal(program.length,18);assert.equal(final.body,12);assert.equal(final.x,4);assert.equal(final.z,2);assert.ok(final.done);
  assert.equal(processDuration(labs.find(l=>l.id==='informatics-6-5'),p),18*.12);
});
test('Both search traces reproduce independent comparison counts and keep the final state',()=>{
  for(const n of[4,16,32,128])for(const p of[0,50,100]){
    const f=searchFrame({n,p},100),expected=calculate(lab('search'),{n,p});
    assert.equal(f.linearCount,expected[0]);assert.equal(f.binaryCount,expected[1]);assert.equal(f.binary.mid,f.target);assert.ok(f.done);
    assert.deepEqual(searchFrame({n,p},1000),f);
  }
});
test('Raster geometry contains W × 32 logical pixels with a correctly sized palette',()=>{
  const l=lab('pixels'),a=buildAssembly(l,{labels:false,reference:true}),pixels=a.root.getObjectByName('raster-pixels');
  for(const w of[8,32,128])for(const b of[1,4,8]){const p={w,b};a.update(p,calculate(l,p),0,{});assert.equal(pixels.count,w*32);assert.equal(pixels.userData.colors,2**b);const colors=new Set();for(let i=0;i<pixels.count;i++)colors.add(pixels.instanceColor.array.slice(i*3,i*3+3).join(','));assert.equal(colors.size,2**b);}
  a.dispose();
});
test('Trigonometric geometry matches coordinates, actual radius and all quadrants',()=>{
  const l=lab('trig'),a=buildAssembly(l,{labels:false,reference:true});
  for(const r of[1,3,5])for(const angle of[0,90,180,270,360]){const p={r,a:angle},v=calculate(l,p);a.update(p,v,0,{});const point=a.root.getObjectByName('trig-point'),scale=a.root.userData.unitScale;close(point.position.x/scale,v[1]);close((point.position.y-2)/scale,v[0]);close(a.root.getObjectByName('trig-circle').scale.x/scale,r);}
  a.dispose();
});
test('File transfer has an end state and follows real route geometry',()=>{
  const l=lab('network'),a=buildAssembly(l,{labels:false,reference:true}),p={s:20,r:10},v=calculate(l,p);
  for(const t of[0,8,16,100]){a.update(p,v,t,{});close(a.root.userData.delivery.progress,Math.min(1,t/16));close(a.root.userData.delivery.receivedMB,20*Math.min(1,t/16));}assert.ok(a.root.userData.delivery.done);a.dispose();
});
test('Sorting finishes at its declared execution time and does not loop',()=>{
  const l=lab('sorting'),a=buildAssembly(l,{labels:false,reference:true});
  for(const n of[4,8,24])for(const order of[0,1]){const p={n,order},v=calculate(l,p);a.update(p,v,processDuration(l,p),{});const result=a.root.getObjectByName('sorting-claw').userData.execution;assert.deepEqual(result.values,Array.from({length:n},(_,i)=>i+1));assert.ok(result.done);}
  a.dispose();
});
test('Saved observations are never silently recalculated; incompatible data is archived',()=>{
  const l=lab('ohm'),sample=measurement(l,{u:6,r:30},1,'manual');sample.values=[.199,1.194];
  const restored=restoreMeasurements(l,[sample]);assert.deepEqual(restored.samples[0].values,sample.values);
  const old={...sample,modelVersion:999};assert.equal(restoreMeasurements(l,[old]).archived.length,1);assert.deepEqual(restoreMeasurements(l,[old]).archived[0],old);
  const legacy={parameters:sample.parameters,time:0,values:sample.values};const migrated=restoreMeasurements(l,[legacy]).samples;assert.equal(migrated[0].modelVersion,'legacy');assert.equal(restoreMeasurements(l,migrated).samples.length,1);
  assert.equal(assessedSamples({samples:[...migrated,measurement(l,sample.parameters,0,'demonstration'),sample]}).length,1);
});
