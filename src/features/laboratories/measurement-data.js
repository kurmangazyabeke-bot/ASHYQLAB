import { practicalModels } from './practical.js';
import { models,calculate } from './models.js';
import { lessonSetups } from './lesson-setups.js';
import { observationEnd,observablesFor } from './execution.js';
import { dynamicModels } from './run-engine.js';
import { isWeighingLab } from './chemistry-protocol.js';

export const modelVersion=lab=>lessonSetups[lab.id].modelVersion;
export function measurement(lab,parameters,time,source='manual'){
  return {parameters:{...parameters},time,values:calculate(lab,parameters,time),observables:observablesFor(lab,parameters,time),source,model:lab.model,modelVersion:modelVersion(lab)};
}
export function restoreMeasurements(lab,raw=[]){
  const samples=[],archived=[];const definition=models[lab.model];
  for(const sample of Array.isArray(raw)?raw.slice(-100):[]){
    if(!sample||typeof sample!=='object'){continue;}
    const valid=Number.isFinite(sample.time)&&sample.time>=0&&sample.time<=observationEnd(lab,sample.parameters)+1e-6&&definition.controls.every(c=>Number.isFinite(sample.parameters?.[c.key])&&sample.parameters[c.key]>=c.min&&sample.parameters[c.key]<=c.max)&&Array.isArray(sample.values)&&sample.values.length===definition.outputs.length&&sample.values.every(Number.isFinite);
    if(!valid||sample.model&&sample.model!==lab.model||sample.modelVersion&&sample.modelVersion!=='legacy'&&sample.modelVersion!==modelVersion(lab)){archived.push(sample);continue;}
    // Saved values are observations. Loading never silently recomputes them.
    samples.push({...sample,source:sample.source||'legacy',model:sample.model||lab.model,modelVersion:sample.modelVersion||'legacy'});
  }
  return {samples,archived};
}
export const assessedSamples=state=>state.samples.filter(s=>['manual','sensor'].includes(s.source));
export const assessmentConditions=(lab,state)=>new Set(assessedSamples(state).filter(s=>{
  if(isWeighingLab(lab))return s.protocol==='weighing-v1'&&s.verified===true;
  return !practicalModels.has(lab.model)||s.protocol==='instrument-v1'&&s.verified===true;
}).map(s=>JSON.stringify([s.parameters,dynamicModels.has(lab.model)?s.time:0]))).size;
export const sourceName=(source,lang='ru')=>({manual:{kk:'Қолмен',ru:'Ручное измерение',en:'Manual measurement'},sensor:{kk:'Датчик',ru:'Датчик',en:'Sensor'},demonstration:{kk:'Демонстрация',ru:'Демонстрация',en:'Demonstration'},calculated:{kk:'Есептік қатар',ru:'Расчётная серия',en:'Calculated series'},legacy:{kk:'Бұрынғы нұсқа',ru:'Прежняя версия',en:'Legacy version'}}[source]||{kk:source,ru:source,en:source})[lang];
