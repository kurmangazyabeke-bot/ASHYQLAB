import test from 'node:test';
import assert from 'node:assert/strict';
import { labs } from '../src/features/laboratories/catalog.js';
import { models,calculate,parametersFor } from '../src/features/laboratories/models.js';
import { guidedIds } from '../src/features/laboratories/guided-presets.js';
import { checkComprehension,comprehensionQuestions,correctComprehension } from '../src/features/laboratories/comprehension.js';
import { observationEnd,processDuration } from '../src/features/laboratories/execution.js';
import { createRun,advanceRun } from '../src/features/laboratories/run-engine.js';
import { formatNumber,formulaText,sceneLabel,unitText } from '../src/features/laboratories/i18n.js';
import { buildAssembly } from '../src/features/laboratories/three/assembly.js';
const lab=id=>labs.find(l=>l.id===id),close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
const trials=(id,output=0)=>lab(id).presets.map(p=>calculate(lab(id),p.parameters,p.time??0)[output]);

test('Every ready-made trial is valid, distinct and named by its condition',()=>{
  for(const l of labs){
    const controls=models[l.model].controls;
    for(const p of l.presets)for(const c of controls){const v=p.parameters[c.key];assert.ok(v>=c.min&&v<=c.max,`${l.id} ${c.key}=${v}`);close((v-c.min)/c.step,Math.round((v-c.min)/c.step),1e-6);}
    for(const lang of ['kk','ru','en']){const names=l.presets.map(p=>p.name[lang]);assert.equal(new Set(names).size,names.length,l.id);for(const name of names)assert.doesNotMatch(name,/Опыт \d|Тәжірибе \d|Trial \d|undefined/,l.id);}
  }
  for(const id of guidedIds)assert.ok(lab(id),id);
});
test('Trials demonstrate the relationship that the lab asks about',()=>{
  const force=trials('physics-10-2');close(force[0]/force[1],4);close(force[1]/force[2],4);
  const energy=trials('physics-11-3');assert.equal(energy[0],0);assert.ok(energy[1]>0&&energy[2]>energy[1]);
  const period=trials('physics-9-2');close(period[2]/period[0],2);
  for(const v of trials('physics-11-2'))close(v,5);
  for(const v of trials('biology-8-2'))close(v,6);
  const alveolar=trials('biology-8-2',1);assert.ok(alveolar[0]>alveolar[1]&&alveolar[1]>alveolar[2]);
  const activity=trials('biology-10-2');assert.equal(Math.max(...activity),activity[1]);
  for(const v of trials('math-4-2',1))close(v,24);
  const [left,vertex,right]=trials('math-9-2');close(left,right);close(vertex,0);
  close(trials('math-10-3')[2],0);for(const v of trials('geometry-9-1'))close(v,5);
  for(const v of trials('informatics-9-2'))close(v,16);
});
test('Every lab ends with three answerable questions in each language',()=>{
  for(const l of labs){
    const answers=correctComprehension(l);assert.equal(answers.length,3,l.id);
    assert.ok(checkComprehension(l,answers.map(String)).every(Boolean),l.id);
    assert.ok(checkComprehension(l,['','','']).every(v=>v===false),l.id);
    for(const lang of ['kk','ru','en'])for(const [i,q] of comprehensionQuestions(l,lang).entries()){assert.doesNotMatch(q.label+q.hint,/undefined|NaN/,l.id);if(q.options)assert.ok(q.options[answers[i]],l.id);}
  }
  const coulomb=lab('physics-10-2'),right=correctComprehension(coulomb);
  assert.equal(checkComprehension(coulomb,['','0,0281',''])[1],true,'Decimal comma and reasonable rounding are accepted');
  assert.equal(checkComprehension(coulomb,[String((right[0]+1)%3)])[0],false);
});
test('The trolley and falling bodies are never observed past the end of their track',()=>{
  for(const l of labs.filter(l=>l.model==='newton'))for(const p of [...l.presets.map(x=>x.parameters),{f:20,m:.5}]){
    const end=observationEnd(l,p);assert.ok(calculate(l,p,end)[2]<=5+1e-9,l.id);
    const run=createRun(l,p,0,'manual');close(run.duration,end);
  }
  for(const l of labs.filter(l=>l.model==='newton'))for(const p of l.presets)assert.ok(calculate(l,p.parameters,p.time??l.observationTime)[2]<=5,l.id);
  close(processDuration(lab('physics-9-7'),{h:5,m:1}),Math.sqrt(10/9.81));
});
test('Numbers and units follow the page language',()=>{
  assert.equal(formatNumber(71900.414,'ru').replace(/\s/g,' '),'71 900,414');assert.equal(formatNumber(71900.414,'en'),'71,900.414');
  assert.equal(formatNumber(.00001,'ru'),'1,00·10⁻⁵');assert.equal(unitText('N·m','ru'),'Н·м');assert.equal(unitText('°C','ru'),'°C');assert.equal(unitText('mol/(L·s)','kk'),'моль/(л·с)');
  assert.equal(formulaText('S = A XOR B; value = 2C + S; g = 9.81 m/s²','ru'),'S = A XOR B; value = 2C + S; g = 9,81 м/с²');
  assert.equal(sceneLabel('p = 249.4 kPa','ru'),'p = 249,4 кПа');assert.equal(sceneLabel('secant → tangent','ru'),'секущая → касательная');
});
test('New physics, chemistry and biology models match independent results',()=>{
  const m=id=>models[id].compute;
  assert.deepEqual(m('friction')({f:5,m:2,mu:.3}).map(v=>Number(v.toFixed(3))),[5,5.886,0]);close(m('friction')({f:10,m:2,mu:.3})[2],2.057);
  close(m('fluidPressure')({rho:1000,h:10})[0],98.1);close(m('freeFall')({h:5,m:1})[0],m('freeFall')({h:5,m:5})[0]);
  close(m('projectile')({v:10,a:30})[0],m('projectile')({v:10,a:60})[0]);assert.equal(m('projectile')({v:10,a:90})[0],0);
  for(const e of [0,1])for(const m2 of [.5,1,4]){const r=m('collision')({m1:1,m2,v:3,e});close(r[2],3);if(e)close(r[3],0);else assert.ok(r[3]>0);}
  for(const h of [0,2,4])close(m('energyTrack')({h,h0:4,m:1}).slice(0,2).reduce((a,b)=>a+b),39.24);
  assert.deepEqual([0,1,2,3,4].map(a=>m('metalActivity')({a,s:3})[0]),[1,1,1,0,0]);
  assert.deepEqual(m('qualitative')({s:0,r:0}),[1,0]);assert.deepEqual(m('qualitative')({s:2,r:2}),[0,1]);assert.deepEqual(m('qualitative')({s:0,r:1}),[0,0]);
  assert.deepEqual([0,1,2,3,4].map(p=>m('mitosis')({p,n:46})),[[46,46,1],[46,92,1],[46,92,1],[92,92,1],[46,46,2]]);
  assert.deepEqual(m('dna')({a:30,n:100}),[20,60,240]);
  assert.deepEqual(m('dihybrid')({f:1,m:1}),[56.25,18.75,18.75,6.25]);assert.deepEqual(m('dihybrid')({f:1,m:4}),[25,25,25,25]);
});
test('The Punnett board shows the calculated phenotypes',()=>{
  const l=lab('biology-9-8'),a=buildAssembly(l,{labels:false,reference:true});
  for(let f=0;f<5;f++)for(let m=0;m<5;m++){
    const p={f,m},v=calculate(l,p);a.update(p,v,0,{});const counts=[0,0,0,0];a.root.traverse(o=>{if(o.userData.phenotype!==undefined)counts[o.userData.phenotype]++;});
    assert.deepEqual(counts.map(n=>n*6.25),v,`${f}×${m}`);
  }
  a.dispose();assert.deepEqual(parametersFor(l),{f:1,m:1});
});
