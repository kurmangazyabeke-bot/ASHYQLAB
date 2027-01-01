import { calculate } from './models.js';
import { chemistryDuration, chemistryObservables, isElectrolysis, particleStepSeconds } from './chemistry.js';

export function binaryTrace(n,target){
  const trace=[];let lo=0,hi=n-1;
  while(lo<=hi){const mid=Math.floor((lo+hi)/2);trace.push({lo,hi,mid,found:mid===target});if(mid===target)break;if(mid<target)lo=mid+1;else hi=mid-1;}
  return trace;
}
export function loopFrame(p,time){
  const total=p.n*p.m,completed=Math.min(total,Math.max(0,Math.floor(time/.08+1e-8)));
  return {total,completed,row:Math.min(p.n-1,Math.floor(completed/p.m)),column:completed===total?p.m-1:completed%p.m,done:completed===total};
}
export function searchFrame(p,time){
  const target=Math.round((p.n-1)*p.p/100),trace=binaryTrace(p.n,target),steps=Math.max(0,Math.floor(time/.12+1e-8));
  return {target,trace,linearCount:Math.min(target+1,steps),binaryCount:Math.min(trace.length,steps),binary:trace[Math.max(0,Math.min(trace.length-1,steps-1))],linearIndex:Math.min(target,Math.max(0,steps-1)),done:steps>=Math.max(target+1,trace.length)};
}
export function processDuration(lab,p){
  const chemical=chemistryDuration(lab,p);
  if(chemical!==null)return chemical;
  if(lab.id==='informatics-6-5')return robotProgram(p).length*.12;
  if(lab.model==='algorithm')return p.n*p.m*.08;
  if(lab.model==='search'){const f=searchFrame(p,0);return Math.max(f.target+1,f.trace.length)*.12;}
  if(lab.model==='network')return calculate(lab,p,0)[0];
  if(lab.model==='newton')return Math.sqrt(10*p.m/p.f); // 5 m measured track; stop at arrival, before impact.
  if(lab.model==='freeFall')return calculate(lab,p,0)[0];
  if(lab.model==='projectile')return calculate(lab,p,0)[2];
  if(lab.model==='collision')return 4;
  if(lab.model==='metalActivity')return 3;
  if(lab.model==='sorting')return Math.max(.08,calculate(lab,p,0)[0]*.08);
  return 15;
}
/** The trolley cannot be observed past the end of its 5 m track. */
export const observationEnd=(lab,p)=>lab.model==='newton'||shortRuns.has(lab.model)?Math.min(timeLimit(lab),processDuration(lab,p)):timeLimit(lab);
export const stepDuration=lab=>isElectrolysis(lab)?60:lab.model==='particleReaction'?particleStepSeconds:lab.id==='informatics-6-5'||lab.model==='search'?.12:['algorithm','sorting'].includes(lab.model)?.08:.1;
const robotCache=new Map();
export function robotProgram(p){
  const key=p.n+':'+p.m;if(robotCache.has(key))return robotCache.get(key);
  let state={x:0,z:0,angle:0,body:0};const program=[];
  const push=(kind,patch)=>{const next={...state,...patch};program.push({kind,from:state,to:next});state=next;};
  for(let row=0;row<p.n;row++){
    const direction=row%2?-1:1;
    for(let col=0;col<p.m;col++)push('body',{x:state.x+direction,body:state.body+1});
    if(row<p.n-1){push('turn',{angle:-Math.PI/2});push('row',{z:state.z+1});push('turn',{angle:direction===1?-Math.PI:0});}
  }
  robotCache.set(key,program);return program;
}
export function robotFrame(p,time){
  const program=robotProgram(p),position=Math.max(0,time/.12),index=Math.min(program.length,Math.floor(position+1e-8)),done=index===program.length;
  if(done)return {...program.at(-1).to,done,commands:index,total:program.length};
  const command=program[index],phase=Math.min(1,position-index);
  return {x:command.from.x+(command.to.x-command.from.x)*phase,z:command.from.z+(command.to.z-command.from.z)*phase,angle:command.from.angle+(command.to.angle-command.from.angle)*phase,body:command.from.body,commands:index,total:program.length,done,kind:command.kind};
}
export const timedApparatus=new Set(['freeFall','projectile','collision','metalActivity','algorithm','search','network','sorting','newton','pendulum','waves','circulation','respiration','atom','photoelectric','induction','gas','molarGas','probability','stoichiometry','equilibrium','electrolysis']);
const shortRuns=new Set(['freeFall','projectile','collision','metalActivity']);
export const timeLimit=lab=>isElectrolysis(lab)?1800:lab.model==='network'?800:lab.model==='pendulum'?120:lab.model==='newton'?15:shortRuns.has(lab.model)?5:60;
export function sortingFrame(p,time){
  const values=Array.from({length:p.n},(_,i)=>p.order?i+1:p.n-i),limit=Math.max(0,Math.floor(time/.08+1e-8));let comparisons=0,swaps=0;
  for(let pass=0;pass<p.n-1;pass++){
    let changed=false;
    for(let j=0;j<p.n-1-pass;j++){
      if(comparisons>=limit)return {values,comparisons,swaps,index:j,done:false};
      comparisons++;if(values[j]>values[j+1]){[values[j],values[j+1]]=[values[j+1],values[j]];swaps++;changed=true;}
    }
    if(!changed)break;
  }
  return {values,comparisons,swaps,index:-1,done:true};
}
export function observablesFor(lab,p,time){
  if(lab.subject==='chemistry')return chemistryObservables(lab,p,time);
  if(lab.id==='informatics-6-5'){const f=robotFrame(p,time);return {body:f.body,commands:f.commands,total:f.total,column:f.x,row:f.z,done:f.done};}
  if(lab.model==='algorithm'){const f=loopFrame(p,time);return {completed:f.completed,total:f.total,row:f.row+1,column:f.column+1,done:f.done};}
  if(lab.model==='search'){const f=searchFrame(p,time);return {target:f.target,linearCount:f.linearCount,binaryCount:f.binaryCount,lo:f.binary.lo,hi:f.binary.hi,mid:f.binary.mid};}
  if(lab.model==='network'){const progress=Math.max(0,Math.min(1,time/(8*p.s/p.r)));return {receivedMB:p.s*progress,totalMB:p.s,progress,done:progress===1};}
  if(lab.model==='sorting'){const f=sortingFrame(p,time);return {comparisons:f.comparisons,swaps:f.swaps,done:f.done};}
  return {};
}
