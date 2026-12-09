import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { labs, subjects, localizedLegacy } from '../src/features/laboratories/catalog.js';
import { models, calculate, parametersFor } from '../src/features/laboratories/models.js';
import { words } from '../src/features/laboratories/i18n.js';
import { searchLabs } from '../src/features/laboratories/search.js';
import { builders,buildAssembly,assemblyBounds } from '../src/features/laboratories/three/assembly.js';
import { createRun,advanceRun } from '../src/features/laboratories/run-engine.js';
import { electronShells, equilibriumState, particleAmounts } from '../src/features/laboratories/chemistry.js';
import { measurement, restoreMeasurements } from '../src/features/laboratories/measurement-data.js';

const close=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<tolerance,`${actual} ≠ ${expected}`);

test('Run completes every numerical investigation with valid, distinct measured conditions',()=>{
  for(const lab of labs.filter(l=>l.model!=='language')){
    const run=createRun(lab,parametersFor(lab)),events=[];let step;
    for(let i=0;i<200&&!step?.done;i++){
      step=advanceRun(run,Math.max(.1,run.duration/150));events.push(...step.events);
      assert.ok(calculate(lab,step.parameters,step.time).every(Number.isFinite),lab.id);
      for(const c of models[lab.model].controls)assert.ok(step.parameters[c.key]>=c.min&&step.parameters[c.key]<=c.max,lab.id);
    }
    assert.ok(step.done,lab.id);assert.equal(step.progress,1);assert.equal(events.length,run.dynamic?4:lab.presets.length);
    assert.equal(new Set(events.map(e=>JSON.stringify([e.parameters,run.dynamic?e.time:0]))).size,events.length,lab.id);
    if(!run.dynamic)assert.deepEqual(events.map(e=>e.parameters),lab.presets.map(p=>p.parameters),lab.id);
    const finished=advanceRun(run,100);assert.equal(finished.events.length,0);
  }
});

test('Every curriculum activity builds an actual 3D assembly with finite geometry',()=>{
  assert.deepEqual(Object.keys(builders).sort(),Object.keys(models).sort());
  for(const lab of labs){
    const assembly=buildAssembly(lab,{labels:false}),p=lab.model==='language'?{}:parametersFor(lab);
    assembly.update(p,lab.model==='language'?[]:calculate(lab,p,12),12,{answer:[]});
    const bounds=assemblyBounds(assembly);assert.ok(!bounds.isEmpty(),lab.id);
    assert.ok([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite),lab.id);
    if(lab.model!=='language'){
      const keys=new Set();assembly.root.traverse(o=>{if(o.userData.interaction?.key)keys.add(o.userData.interaction.key);});
      for(const control of models[lab.model].controls)assert.ok(keys.has(control.key),`${lab.id}: missing physical control ${control.key}`);
    }
    assembly.dispose();
  }
});

test('3D mechanisms remain finite at every corner of their allowed parameter ranges',()=>{
  for(const [model,definition]of Object.entries(models)){
    const lab=labs.find(l=>l.model===model),assembly=buildAssembly(lab,{labels:false});
    for(let mask=0;mask<2**definition.controls.length;mask++){
      const p=Object.fromEntries(definition.controls.map((c,i)=>[c.key,mask>>i&1?c.max:c.min]));
      assembly.update(p,calculate(lab,p,60),60,{});const box=assemblyBounds(assembly);
      assert.ok([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite),`${model}/${mask}`);
    }
    assembly.dispose();
  }
});

test('3D cuboid volume scales cubically rather than changing only its decoration',()=>{
  const lab=labs.find(l=>l.model==='cuboid'),a=buildAssembly(lab,{labels:false});
  const volume=p=>{a.update(p,calculate(lab,p),0,{});let result; a.root.traverse(o=>{if(o.userData.interaction?.key==='h'&&o.geometry?.type==='BoxGeometry')result=o.scale.x*o.scale.y*o.scale.z;});return result;};
  close(volume({a:4,b:6,h:8})/volume({a:2,b:3,h:4}),8);a.dispose();
});

test('3D similarity and pendulum mechanisms preserve their mathematical length ratios',()=>{
  const lab=labs.find(l=>l.model==='scale'),a=buildAssembly(lab,{labels:false});
  const p={a:3,k:4};a.update(p,calculate(lab,p),0,{});const frames=a.root.children.filter(o=>o.name==='similarity-frame');close(frames[1].scale.x/frames[0].scale.x,4);a.dispose();
  const pendulum=labs.find(l=>l.model==='pendulum'),b=buildAssembly(pendulum,{labels:false});
  const length=l=>{const p={l,g:9.8};b.update(p,calculate(pendulum,p),0,{});let value;b.root.traverse(o=>{if(o.userData.interaction?.key==='l')value=Math.abs(o.position.y);});return value;};
  close(length(1)/length(.5),2);b.dispose();
  const lever=labs.find(l=>l.model==='lever'),balance=buildAssembly(lever,{labels:false,reference:true}),arms={m:200,l:30,r:10};
  balance.update(arms,calculate(lever,arms),0,{});const beam=balance.root.children.find(o=>o.name==='torque-beam');
  close(Math.abs(beam.children.find(o=>o.name==='left-weight').position.x)/beam.children.find(o=>o.name==='counterweight').position.x,3);balance.dispose();
});

test('A comparison reference cannot accidentally operate the live apparatus',()=>{
  const lab=labs.find(l=>l.model==='ohm'),assembly=buildAssembly(lab,{labels:false,reference:true});let controls=0;
  assembly.root.traverse(o=>{if(o.userData.interaction)controls++;});assert.equal(controls,0);assembly.dispose();
});

test('Biological 3D quantities convert percentages into volumes and population fractions',()=>{
  const check=(model,parameters,time,verify)=>{
    const lab=labs.find(l=>l.model===model),assembly=buildAssembly(lab,{labels:false,reference:true});
    const values=calculate(lab,parameters,time);assembly.update(parameters,values,time,{});verify(assembly,values);assembly.dispose();
  };
  for(const e of [1,2,3])check('osmosis',{i:2,e},60,(assembly,values)=>{
    const cell=assembly.root.children.find(o=>o.name==='cell-specimen');
    close(cell.scale.x**3,values[0]/100);
  });
  for(const [a,b]of [[0,0],[.5,.5],[1,1]])check('genetics',{a,b},0,(assembly,values)=>{
    const bars=assembly.root.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===.42);
    const height=bar=>bar.scale.y*.3;
    close(height(bars[0]),Math.max(.005,values[0]/100*1.5));
    close(height(bars[1])+height(bars[2]),2*Math.max(.005,values[1]/200*1.5));
    close(height(bars[3]),Math.max(.005,values[2]/100*1.5));
  });
  for(const time of [0,30,60])check('ecology',{r:.2,k:500},time,(assembly,values)=>{
    const visible=assembly.root.children.filter(o=>o.name==='organism'&&o.visible).length;
    assert.ok(Math.abs(visible-60*values[1]/100)<1);
  });
});

test('The microscope enlarges the whole plant cell by the calculated optical image size',()=>{
  const lab=labs.find(l=>l.model==='microscope'),assembly=buildAssembly(lab,{labels:false,reference:true});
  const size=m=>{const p={s:40,m};assembly.update(p,calculate(lab,p),0,{});let value;assembly.root.traverse(o=>{if(o.name==='magnified-plant-cell')value=o.scale.x;});return value;};
  close(size(200)/size(100),2);close(size(100)*1.7/.3,4);assembly.dispose();
});

test('Distinct investigations use independently checked circuits, gradients and geometry',()=>{
  for(const a of [0,1])for(const b of [0,1]){
    const [sum,carry,value]=models.halfadder.compute({a,b});
    assert.equal(sum+2*carry,a+b);assert.equal(value,a+b);
    for(const c of [0,1])assert.equal(models.booleanExpression.compute({a,b,c})[2],Number(Boolean(a&&b)||!c));
  }
  const step=models.gradientStep.compute({w:0,b:0,eta:.05});
  close(step[2],1.75);close(step[3],.6);assert.ok(step[1]<step[0]);
  const overshoot=models.gradientStep.compute({w:0,b:0,eta:.15});assert.ok(overshoot[1]>overshoot[0]);
  assert.deepEqual(models.gradientStep.compute({w:2,b:1,eta:.2}),[0,0,2,1]);
  const unchanged=models.gradientStep.compute({w:1,b:0,eta:0});close(unchanged[0],unchanged[1]);
  close(models.parabolaWidth.compute({a:.5,y:4,h:0})[0],2*Math.sqrt(8));
  close(models.parabolaWidth.compute({a:2,y:4,h:0})[0],Math.sqrt(8));
  for(const time of [0,15,60])for(const e of [1,2,3]){
    const [a,b,deviation]=models.osmoticPair.compute({i:2,e},time);close(a+b,200);close(deviation,0);
  }
});

test('Every activity has its own set of investigation conditions',()=>{
  const studies=new Map();
  for(const lab of labs){
    const fingerprint=JSON.stringify(lab.model==='language'?[lab.subject,lab.challenge]:[lab.model,lab.presets.map(p=>[p.parameters,p.time??0])]);
    assert.ok(!studies.has(fingerprint),`${studies.get(fingerprint)} and ${lab.id} repeat the same study`);
    studies.set(fingerprint,lab.id);
  }
  assert.equal(studies.size,237);
});

test('The shared translator delegates once to the original page translator',()=>{
  const source=fs.readFileSync(new URL('../translator.js',import.meta.url),'utf8');
  for(const hasLocal of [true,false]){
    const translated=[],saved={};
    const local=lang=>translated.push(lang);
    const context={window:hasLocal?{setLang:local}:{},location:{hostname:''},localStorage:{setItem:(key,value)=>saved[key]=value},document:{getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[],documentElement:{setAttribute:()=>{}},addEventListener:()=>{},cookie:''}};
    vm.runInNewContext(source,context);
    context.window.setLang('ru');context.window.setLang('en');context.window.setLang('kk');
    assert.deepEqual(translated,hasLocal?['ru','en','kk']:[]);
    assert.equal(saved['vsh-lang'],'kk');
    assert.notEqual(context.window.__localSetLang,context.window.setLang,'The wrapper must never call itself');
  }
});

test('Shared search finds topics and exact grades across all three languages',()=>{
  const physics=labs.filter(l=>l.subject==='physics'&&l.grade===8).map(l=>l.id).sort();
  for(const query of ['физика 8 класс','ФИЗИКА 8класс','physics grade8','8 сынып физика'])assert.deepEqual(searchLabs(query).map(l=>l.id).sort(),physics,query);
  assert.ok(searchLabs('Закон Ома').some(l=>l.id==='physics-8-1'));
  assert.equal(searchLabs('Ома')[0].id,'physics-8-1','A full word must rank above the same letters inside an unrelated word');
  assert.equal(searchLabs('несуществующий_эксперимент_xyz').length,0);
  assert.equal(searchLabs('').length,237);
  assert.equal(searchLabs('физика 12 класс').length,0);
  assert.ok(searchLabs('pH 7').some(l=>l.grade!==7),'An experimental value must not silently become a grade filter');
  assert.equal(new Set(searchLabs('математика').map(l=>l.id)).size,searchLabs('математика').length);
});

test('Every subject/grade combination has at least six localized investigations',()=>{
  assert.equal(Object.keys(subjects).length,7);assert.equal(labs.length,237);
  assert.equal(new Set(labs.map(lab=>lab.id)).size,labs.length);
  let combinations=0;
  for(const [subject,info] of Object.entries(subjects))for(const grade of info.grades){
    combinations++;const activities=labs.filter(lab=>lab.subject===subject&&lab.grade===grade);
    assert.ok(activities.length>=6,`${subject}/${grade}`);
    for(const lab of activities)for(const lang of ['kk','ru','en'])assert.ok(lab.title[lang]?.length>3,`${lab.id}/${lang}`);
  }
  assert.equal(combinations,38);
  const html=fs.readFileSync(new URL('../subjects.html',import.meta.url),'utf8');
  assert.ok(html.includes('src/features/laboratories/subjects.js'));
  assert.equal((html.match(/href="#" class="class-btn"/g)||[]).length,0);
});

test('All numerical models remain finite over every corner of their permitted range',()=>{
  const used=new Set();
  for(const lab of labs.filter(lab=>lab.model!=='language')){
    const definition=models[lab.model];assert.ok(definition,lab.id);used.add(lab.model);
    const defaults=parametersFor(lab);
    assert.ok(lab.investigation.kk&&lab.investigation.ru&&lab.investigation.en,lab.id+' question');
    assert.ok(lab.presets.length>=3,lab.id+' scenarios');
    assert.equal(new Set(lab.presets.map(preset=>JSON.stringify([preset.parameters,preset.time??0]))).size,lab.presets.length,lab.id+' duplicate scenario');
    for(const preset of lab.presets){for(const control of definition.controls){assert.ok(preset.parameters[control.key]>=control.min&&preset.parameters[control.key]<=control.max,`${lab.id}/scenario/${control.key}`);}calculate(lab,preset.parameters,15);}
    for(const control of definition.controls){assert.ok(defaults[control.key]>=control.min&&defaults[control.key]<=control.max,`${lab.id}/${control.key}`);}
    for(let mask=0;mask<2**definition.controls.length;mask++){
      const parameters=Object.fromEntries(definition.controls.map((control,i)=>[control.key,mask&(1<<i)?control.max:control.min]));
      for(const time of [0,1,15,60]){
        const values=calculate(lab,parameters,time);assert.equal(values.length,definition.outputs.length);assert.ok(values.every(Number.isFinite),lab.id);
      }
    }
  }
  assert.equal(used.size,Object.keys(models).length,'An unused model or an unimplemented activity was introduced');
});

test('Physical models follow reference values and scaling laws',()=>{
  close(models.density.compute({m:270,v:100})[0],2.7);
  close(models.ohm.compute({u:6,r:30})[0],.2);
  close(models.ohm.compute({u:12,r:30})[0],2*models.ohm.compute({u:6,r:30})[0]);
  close(models.lever.compute({m:200,l:20,r:10})[0],400);
  close(models.spring.compute({f:5,k:50})[0],10);
  close(models.heat.compute({m:.5,d:20})[0],42);
  close(models.newton.compute({f:4,m:2},3)[2],9);
  close(models.pendulum.compute({l:1,g:9.8})[0],2*Math.PI/Math.sqrt(9.8));
  close(models.pendulum.compute({l:.8,g:9.8})[0],2*models.pendulum.compute({l:.2,g:9.8})[0]);
  close(models.optics.compute({a:0,n:1.5})[0],0);
  close(models.coulomb.compute({q:2,r:1})[0],models.coulomb.compute({q:2,r:.5})[0]/4);
  close(models.induction.compute({n:100,b:.1,t:1})[0],.1);
  close(models.photoelectric.compute({f:3,w:5})[0],0);
  close(models.buoyancy.compute({rho:1000,v:100,m:100})[2],0);
  close(models.circuits.compute({u:6,r1:20,r2:30,mode:0})[0],50);
  close(models.circuits.compute({u:6,r1:20,r2:30,mode:1})[0],12);
  close(models.heatmix.compute({m1:.5,t1:70,m2:.5,t2:20})[0],45);
  close(models.lens.compute({f:10,d:40})[0],40/3);
  close(models.capacitor.compute({u:12,c:100,r:10},1)[0],12*(1-Math.exp(-1)));
  close(models.decay.compute({n:1000,half:10},20)[0],250);
});

test('Paired scenarios really hold their stated derived quantity fixed',()=>{
  const find=id=>labs.find(l=>l.id===id);
  for(const id of ['geometry-7-5','geometry-8-6','geometry-10-4','math-3-4','math-4-4','math-5-6','physics-9-6','biology-11-6','informatics-9-4','informatics-11-6']){
    const lab=find(id);const results=lab.presets.map(p=>calculate(lab,p.parameters,15));
    const outputIndex=['geometry-8-6','math-5-6'].includes(id)?1:0;
    if(id==='informatics-9-4'){assert.deepEqual(results.map(r=>r[0]),[16,64,256]);continue;}
    if(id==='geometry-10-4'||id==='math-3-4'||id==='math-4-4'||id==='physics-9-6'||id==='biology-11-6'||id==='informatics-11-6'||id==='geometry-7-5'||id==='geometry-8-6'||id==='math-5-6'){
      for(const result of results)close(result[outputIndex],results[0][outputIndex]);
    }
  }
});

test('Chemistry includes equivalence, excess reagent, dilution and limiting reactants',()=>{
  close(models.titration.compute({v:0,a:.1})[0],1,1e-6);
  close(models.titration.compute({v:12.5,a:.1})[0],1.4771212547,1e-6);
  close(models.titration.compute({v:25,a:.1})[0],7);
  close(models.titration.compute({v:37.5,a:.1})[0],12.301029996,1e-6);
  close(models.concentration.compute({m:10,w:90})[0],10);
  assert.ok(models.ph.compute({e:-2,d:100})[0]>models.ph.compute({e:-2,d:1})[0]);
  assert.deepEqual(models.stoichiometry.compute({h:6,o:1}),[2,4]);
  close(models.equilibrium.compute({k:2,c:1}).reduce((sum,v)=>sum+v,0),1);
  assert.ok(models.rate.compute({t:330,c:1},1)[0]>models.rate.compute({t:300,c:1},1)[0]);
});

test('Chemistry scenarios isolate the assigned quantity and cross titration endpoints',()=>{
  const lab=id=>labs.find(item=>item.id==='chemistry-'+id);
  const values=id=>lab(id).presets.map(({parameters})=>calculate(lab(id),parameters,60));
  assert.deepEqual(values('8-1'),[[16,8],[17,8],[18,8]]);
  assert.deepEqual(electronShells(20),[2,8,8,2]);
  assert.deepEqual(values('8-4'),[[10,100],[10,200],[10,300]]);
  for(const id of ['9-2','11-1']){
    const results=values(id);
    assert.ok(results[0][0]<7);close(results[1][0],7);assert.ok(results[2][0]>7);
  }
  for(const [volume,molar] of values('10-3')){assert.ok(volume>0);close(molar,24.942);}
  const gas=values('11-6');
  for(const [pressure,energy] of gas){close(pressure,gas[0][0]);close(energy,gas[0][1]);}
});

test('Reactions conserve particles and equilibrium mass; copper readings follow elapsed charge',()=>{
  const conditions={h:5,o:3};
  for(const time of [0,.6,1.2,90]){
    const [water,h,o]=particleAmounts(conditions,time);
    assert.equal(2*(water+h),2*conditions.h);
    assert.equal(water+2*o,2*conditions.o);
  }
  assert.deepEqual(particleAmounts(conditions,.6),[2,3,2]);
  assert.deepEqual(particleAmounts(conditions,2),[4,1,1]);
  const eq=equilibriumState({k:3,c:2},60);
  close(eq.product+eq.reactant,2);
  close(eq.productShare,75);
  close(eq.forwardRate,eq.reverseRate);
  assert.ok(eq.reverseRate>0);
  const lab=labs.find(item=>item.id==='chemistry-11-3');
  const results=lab.presets.map(({parameters})=>measurement(lab,parameters,parameters.t,'demonstration'));
  results.forEach(sample=>{close(sample.values[0],.39517,.00001);close(sample.values[1],1200);assert.equal(sample.values[1],sample.observables.charge);});
  const half=measurement(lab,{i:2,t:600},300);
  close(half.values[1],600);
  close(half.values[0],results[0].values[0]/2);
  assert.equal(restoreMeasurements(lab,[{...half,modelVersion:1}]).archived.length,1);
});

test('Biology conserves genotype probabilities and treats isotonicity consistently',()=>{
  assert.deepEqual(models.genetics.compute({a:.5,b:.5}),[25,50,25]);
  assert.deepEqual(models.genetics.compute({a:.5,b:0}),[0,50,50]);
  for(const a of [0,.5,1])for(const b of [0,.5,1])close(models.genetics.compute({a,b}).reduce((sum,v)=>sum+v,0),100);
  close(models.osmosis.compute({i:2,e:2},60)[0],100);
  close(models.ecology.compute({r:.2,k:500},0)[0],50);
  close(models.enzyme.compute({t:37,p:7},0)[0],100);
});

test('Mathematical and algorithmic results are independently verifiable',()=>{
  close(models.pythagoras.compute({a:3,b:4})[0],5);
  close(models.scale.compute({a:3,k:2})[1],4);
  assert.ok(Math.abs(models.integral.compute({b:2,n:50})[0]-8/3)<Math.abs(models.integral.compute({b:2,n:2})[0]-8/3));
  close(models.derivative.compute({x:2,h:.01})[0],4.01);
  assert.deepEqual(models.binary.compute({n:42,b:1}),[1,3]);
  assert.deepEqual(models.logic.compute({a:1,b:1}),[1,1,0]);
  close(models.network.compute({s:20,r:10})[0],16);
  close(models.regression.compute({w:2,b:1})[0],0);
  assert.deepEqual(models.search.compute({n:32,p:0}),[1,5]);
  close(models.probability.compute({n:6,p:20})[0],100);
});

test('Removed language subjects and their lessons are absent from the active collection',()=>{
 assert.equal(labs.filter(lab=>lab.model==='language').length,0);
 for(const id of ['kazakh','english','russian'])assert.equal(subjects[id],undefined);
 assert.equal(subjects.history.external,'history.html');
});

test('Original BIO-LAB links still resolve and UI copy has all three languages',()=>{
  assert.equal(localizedLegacy(7).length,6);assert.equal(localizedLegacy(8).length,10);
  for(const grade of [7,8])for(const legacy of localizedLegacy(grade))assert.ok(fs.existsSync(new URL('../'+legacy.href,import.meta.url)));
  for(const [key,translations] of Object.entries(words))for(const lang of ['kk','ru','en'])assert.ok(translations[lang],`${key}/${lang}`);
});
