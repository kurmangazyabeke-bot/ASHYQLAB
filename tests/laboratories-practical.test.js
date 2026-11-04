import test from 'node:test';
import assert from 'node:assert/strict';
import { labs } from '../src/features/laboratories/catalog.js';
import { calculate } from '../src/features/laboratories/models.js';
import { practicalState,capturePractical,checkPractical,practicalMeasurement,practicalReadings,pendulumDuration } from '../src/features/laboratories/practical.js';
import { assessmentConditions,measurement,restoreMeasurements } from '../src/features/laboratories/measurement-data.js';
import { buildAssembly } from '../src/features/laboratories/three/assembly.js';
const lab=model=>labs.find(l=>l.model===model);
const state=()=>({executionMode:'manual',practical:practicalState()});
test('Spring requires tare, two readings and a correct calculation; changed conditions invalidate it',()=>{
 const l=lab('spring'),s=state(),p={f:0,k:50};
 assert.equal(capturePractical(l,p,0,s.practical),'zeroFirst');
 assert.equal(capturePractical(l,p,0,s.practical,'zero'),'zeroed');p.f=5;
 assert.deepEqual(practicalReadings(l,p,calculate(l,p),s),[null,null]);
 assert.equal(capturePractical(l,p,0,s.practical),'captured');
 assert.equal(s.practical.capture.finalLength,20);s.practical.answer='10';assert.equal(checkPractical(l,p,s.practical).passed,false);
 s.practical.answer='50';s.practical.verified=true;assert.deepEqual(practicalMeasurement(l,p,0,s).values,[10,.25]);
 p.f=6;assert.equal(practicalMeasurement(l,p,0,s),null);
});
test('Pendulum waits for N full cycles and derives g from rounded elapsed time',()=>{
 const l=lab('pendulum'),s=state(),p={l:1,g:9.8};s.practical.cycles=2;
 const duration=pendulumDuration(p,s.practical);assert.equal(capturePractical(l,p,duration-.01,s.practical),'waitCycles');
 assert.equal(capturePractical(l,p,duration,s.practical),'captured');assert.equal(s.practical.capture.elapsed,4.01);
 s.practical.answer='9,82';assert.equal(checkPractical(l,p,s.practical).passed,true);
 s.practical.cycles=3;assert.equal(checkPractical(l,p,s.practical).passed,false);
});
test('Microscope uses image scale and magnification rather than giving the true size',()=>{
 const l=lab('microscope'),s=state(),p={s:40,m:100};capturePractical(l,p,0,s.practical);
 assert.equal(s.practical.capture.imageLength,4);s.practical.answer='40';assert.equal(checkPractical(l,p,s.practical).passed,true);
});
test('Titration rejects unzeroed and off-endpoint readings',()=>{
 const l=lab('titration'),s=state(),p={a:.1,v:0};assert.equal(capturePractical(l,p,0,s.practical),'zeroFirst');
 capturePractical(l,p,0,s.practical,'zero');p.v=24.9;assert.equal(capturePractical(l,p,0,s.practical),'endpoint');
 p.v=25;assert.equal(capturePractical(l,p,0,s.practical),'captured');s.practical.answer='.1';assert.equal(checkPractical(l,p,s.practical).passed,true);
});
test('The lever tilts with selected load and levels at equal moments',()=>{
 const l=lab('lever'),s=state(),p={m:200,l:20,r:10},a=buildAssembly(l);
 try{a.update(p,calculate(l,p),0,s);const beam=a.root.getObjectByName('torque-beam');assert.ok(beam.rotation.z>0);assert.equal(checkPractical(l,p,s.practical).passed,false);
 s.practical.counterMass=400;a.update(p,calculate(l,p),0,s);assert.equal(beam.rotation.z,0);assert.equal(checkPractical(l,p,s.practical).passed,true);
 }finally{a.dispose();}
});
test('Only checked instrument observations qualify and survive reload without recomputation',()=>{
 const l=lab('microscope'),s=state();s.samples=[];
 for(const m of [100,200,300]){const p={s:40,m};capturePractical(l,p,0,s.practical);s.practical.answer='40';s.practical.verified=true;
 s.samples.push({...measurement(l,p,0),...practicalMeasurement(l,p,0,s)});}
 assert.equal(assessmentConditions(l,s),3);const restored=restoreMeasurements(l,s.samples);assert.deepEqual(restored.samples,s.samples);
 assert.equal(assessmentConditions(l,{samples:s.samples.map(({protocol,...sample})=>sample)}),0);
});
