import { kit,THREE,clamp } from './kit.js';
import { BENCH } from './room.js';
import { physicsBuilders } from './physics.js';
import { lifeBuilders } from './life.js';
import { mathematicsBuilders } from './mathematics.js';
import { digitalBuilders } from './digital.js';
import { moreBuilders } from './more.js';
import { distinctBuilders } from './distinct.js';
import { buildLanguage } from './language.js';
import { blueprintFor,mechanismNames } from './blueprints.js';
import { models,parametersFor,calculate } from '../models.js';
import { formatNumber,text,unitText } from '../i18n.js';
import { practicalReadings } from '../practical.js';
import { chemistryObservables } from '../chemistry.js';
import { chemistryBuilders,chemistryDensity } from './chemistry.js';
export const builders={...physicsBuilders,...lifeBuilders,...mathematicsBuilders,...digitalBuilders,...distinctBuilders,...moreBuilders,...chemistryBuilders};
export function buildAssembly(lab,options={}){
  const bp=blueprintFor(lab),k=kit(undefined,{...options,literal:lab.model==='language'}),definition=models[lab.model];
  k.root.name=lab.id;k.root.userData.blueprint=bp;
  const norm=(p,key)=>{const control=definition.controls.find(c=>c.key===key);return control?clamp((p[key]-control.min)/(control.max-control.min)):0;};
  const context={lab,bp,norm,lang:options.lang||'kk',preview:options.preview,reference:options.reference};
  if(lab.model!=='language'&&!builders[lab.model])throw new Error('Missing 3D mechanism: '+lab.model);
  const builder=lab.id==='chemistry-7-6'?chemistryDensity:builders[lab.model];
  const update=lab.model==='language'?buildLanguage(k,context):builder(k,context);
  const extra=[];
  if(lab.model!=='language'){
    // A real instrument housing with live model values, visible from any angle.
    if(!options.reference){
      // A bench meter shows the live model values. Mechanisms with their own gauges opt out.
      if(!k.root.userData.ownReadout){
        const outputs=definition.outputs.slice(0,3),meter=k.instrument(k.root.userData.readoutAt||[2.35,BENCH,['pixels','search'].includes(lab.model)?1.3:-1.25],'—',null,'',k.root,{size:[1.25,.26+outputs.length*.17,.42],ports:false});
        meter.name='measurement-console';meter.rotation.y=-.28;
        let placed=Boolean(k.root.userData.readoutAt);
        extra.push((p,values,t,state)=>{
          // Stand the meter beside the apparatus, never behind it.
          if(!placed){placed=true;k.root.updateWorldMatrix(true,true);const bounds=new THREE.Box3();k.root.traverse(o=>{if(!o.isMesh||o.material.transparent&&!o.visible)return;let up=o;while(up&&up!==meter)up=up.parent;if(!up)bounds.expandByObject(o);});bounds.applyMatrix4(k.root.matrixWorld.clone().invert());if(!bounds.isEmpty())meter.position.set(clamp(bounds.max.x+.72,1.9,3.5),BENCH,-.55);}
          const shown=practicalReadings(lab,p,values,state);meter.userData.setText(outputs.map((output,i)=>(!Number.isFinite(shown[i])?'—':formatNumber(Math.abs(shown[i])<.001?shown[i]:Number(shown[i].toFixed(2)),options.lang))+' '+unitText(output.unit,options.lang)).join('\n'));});
      }
    }
    // Every parameter has a real, raycastable control, including secondary ones.
    const represented=new Set();for(const object of k.picks)object.traverse(o=>{if(o.userData.interaction?.key)represented.add(o.userData.interaction.key);});
    const missing=definition.controls.filter(c=>!represented.has(c.key));
    missing.forEach((control,i)=>{k.knob([(i-(missing.length-1)/2)*.75,.36,1.75],control.key,text(control.label,context.lang)).userData.caption?.(text(control.label,context.lang).replace(/ (?=\S{4,}$)/,'\n'));});
    if(!options.reference){
      if(bp.mode==='comparison'||bp.mode==='range'){
        const isotope=lab.id==='chemistry-8-1';
        const chemistryPair=isotope||['chemistry-10-1','chemistry-11-3','chemistry-11-6'].includes(lab.id);
        const reference=buildAssembly(lab,{...options,reference:true,labels:chemistryPair&&!options.preview});
        k.labels.push(...reference.labels);
        const right=isotope?4.75:chemistryPair?6.3:4.1;
        reference.root.scale.setScalar(chemistryPair?1:.65);reference.root.position.set(right,BENCH*(1-reference.root.scale.y),0);k.root.add(reference.root);
        const params={...parametersFor(lab),...(lab.presets?.[bp.ordinal>6?2:0]?.parameters||{})};
        if(bp.mode==='range'){const control=definition.controls.find(c=>c.key===bp.primary);params[control.key]=control.max;}
        extra.push((p,v,t,state)=>{
          const selected=lab.id==='chemistry-11-3'?lab.presets[state?.electrolysisReference]?.parameters:null;
          const conditions=selected||params;
          reference.update(conditions,calculate(lab,conditions,t),t);
        });extra.dispose=()=>reference.dispose();
        const live=chemistryPair?text({kk:'Тәжірибе',ru:'Опыт',en:'Live'},context.lang):'LIVE';
        const comparison=chemistryPair?text({kk:'Бақылау',ru:'Образец',en:'Reference'},context.lang):'REFERENCE';
        k.text('A · '+live,[0,4.45,0],.2);
        k.text('B · '+(isotope?'¹⁶O':comparison),[right,chemistryPair?4.45:3.3,0],.18);
      }else if(bp.mode==='sensor'||bp.mode==='calibration'){
        const x=2.65;k.rod([x,.2,.4],[x,3.2,.4],.04,'metal');
        for(let i=0;i<14;i++)k.rod([x-.08,.3+i*.2,.4],[x+.08,.3+i*.2,.4],.01,'navy');
        const carriage=k.pick(k.box([.45,.17,.6],[x,1.2,.4],'rose'),bp.primary,'Measurement carriage');
        k.text(text(bp.mode==='sensor'?{kk:'ДАТЧИК',ru:'ДАТЧИК',en:'SENSOR'}:{kk:'КАЛИБРЛЕУ',ru:'КАЛИБРОВКА',en:'CALIBRATION'},context.lang),[x,3.7,.4],.14);
        extra.push(p=>carriage.position.y=.35+norm(p,bp.primary)*2.65);
      }else if(bp.mode==='signal'){
        const recorder=k.group('signal-recorder');recorder.position.set(3.5,.3,0);k.box([2.1,.1,2.1],[0,0,0],'navy',recorder);
        const probes=Array.from({length:20},(_,i)=>k.rod([-.8+i*.08,.1,0],[-.8+i*.08,1,0],.018,'cyan',recorder));
        extra.push(p=>{const field=definition.controls.find(c=>c.key===bp.primary),values=probes.map((_,i)=>calculate(lab,{...p,[field.key]:field.min+(field.max-field.min)*i/19},12)[0]),max=Math.max(1,...values.map(Math.abs));probes.forEach((m,i)=>m.userData.endpoints([-.8+i*.08,.1,0],[-.8+i*.08,.2+Math.abs(values[i])/max*1.6,0]));});
      }else if(bp.mode==='cutaway'){
        for(const material of k.mats.glass?[k.mats.glass]:[])material.opacity=.08;
        k.root.userData.cutaway=true;
      }
    }
  }
  if(options.reference){k.root.traverse(object=>{delete object.userData.interaction;});k.picks.length=0;}
  // Formulas live in the lesson text. Only captions that report something stay in the scene.
  let trimmed=false;
  const trim=()=>{trimmed=true;k.labels.splice(0,k.labels.length,...k.labels.filter(label=>{const formula=!label.userData.touched&&(label.name.length>4&&/[=∝⇌∫√]/.test(label.name)||/^\S{1,3}( [×+/·−-] \S{1,3})+$/.test(label.name));if(formula){label.visible=false;label.removeFromParent();}return !formula;}));};
  let disposed=false;
  return {...k,bp,name:lab.model==='language'?lab.challenge.type:mechanismNames[lab.model],
    update(p,v,t,state){if(disposed)return;update(p,v,t,state);if(lab.subject==='chemistry')k.root.userData.observation=chemistryObservables(lab,p,t);k.updates.forEach(fn=>fn(p,v,t,state));extra.forEach(fn=>fn(p,v,t,state));if(!trimmed)trim();},
    dispose(){if(disposed)return;disposed=true;extra.dispose?.();k.dispose();}
  };
}
export function assemblyBounds(assembly){assembly.root.updateMatrixWorld(true);return new THREE.Box3().setFromObject(assembly.root);}
