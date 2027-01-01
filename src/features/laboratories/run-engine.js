import { models } from './models.js';
import { processDuration,timedApparatus,observationEnd } from './execution.js';
import { chemistryDuration } from './chemistry.js';

export const dynamicModels=new Set(['newton','osmosis','osmoticPair','photosynthesis','enzyme','ecology','rate','diffusion','capacitor','decay','particleReaction','stoichiometry','equilibrium','electrolysis','copperCell']);
export function createRun(lab,parameters,time=0,mode='demonstration'){
  const chemistry=chemistryDuration(lab,parameters)!==null;
  const observation=dynamicModels.has(lab.model)||mode==='manual',process=mode==='manual'&&(timedApparatus.has(lab.model)||chemistry),end=process?processDuration(lab,parameters):observationEnd(lab,parameters);
  const start=time>=end?0:time;
  const trialDurations=mode==='demonstration'&&(chemistry||!observation&&timedApparatus.has(lab.model))?lab.presets.map(p=>processDuration(lab,p.parameters)):null;
  return {lab,mode,initial:{...parameters},elapsed:0,emitted:0,dynamic:observation&&!trialDurations,start,trialDurations,duration:trialDurations?trialDurations.reduce((a,b)=>a+b,0):observation?(process?end-start:Math.min(dynamicModels.has(lab.model)?15:3,end-start)):lab.presets.length*3};
}
export function advanceRun(run,delta){
  run.elapsed=Math.min(run.duration,run.elapsed+Math.max(0,delta));
  const events=[],done=run.elapsed>=run.duration;
  if(run.trialDurations){
    const ends=run.trialDurations.map((_,i)=>run.trialDurations.slice(0,i+1).reduce((a,b)=>a+b,0));
    while(run.emitted<ends.length&&run.elapsed+1e-8>=ends[run.emitted]){const i=run.emitted++;events.push({parameters:{...run.lab.presets[i].parameters},time:run.trialDurations[i]});}
    const index=Math.max(0,ends.findIndex(end=>run.elapsed<=end+1e-8)),time=Math.min(run.trialDurations[index],Math.max(0,run.elapsed-(index?ends[index-1]:0)));
    return {parameters:{...run.lab.presets[index].parameters},time,events,done,progress:run.elapsed/run.duration,trial:index+1,total:ends.length};
  }
  if(run.dynamic){
    const time=run.start+run.elapsed;
    while(run.emitted<4&&run.elapsed>=(run.emitted+1)*run.duration/4){run.emitted++;events.push({parameters:{...run.initial},time:run.start+run.emitted*run.duration/4});}
    return {parameters:{...run.initial},time,events,done,progress:run.elapsed/run.duration,trial:Math.min(4,run.emitted+1),total:4};
  }
  const presets=run.lab.presets,index=Math.min(presets.length-1,Math.floor(run.elapsed/3)),from=index?presets[index-1].parameters:run.initial,to=presets[index].parameters;
  const phase=Math.min(1,(run.elapsed-index*3)/2),ease=phase*phase*(3-2*phase);
  const parameters=Object.fromEntries(models[run.lab.model].controls.map(c=>{
    const raw=from[c.key]+(to[c.key]-from[c.key])*ease;
    return [c.key,Number(Math.max(c.min,Math.min(c.max,c.min+Math.round((raw-c.min)/c.step)*c.step)).toFixed(5))];
  }));
  while(run.emitted<presets.length&&run.elapsed>=run.emitted*3+2){events.push({parameters:{...presets[run.emitted].parameters},time:run.emitted*3+2});run.emitted++;}
  return {parameters,time:run.elapsed,events,done,progress:run.elapsed/run.duration,trial:index+1,total:presets.length};
}
