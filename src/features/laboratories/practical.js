import { calculate } from './models.js';
import { weighingActive, weighingInstruction } from './chemistry-protocol.js';
export const practicalModels=new Set(['lever','spring','pendulum','microscope','titration']);
export const practicalActive=(lab,state)=>practicalModels.has(lab.model)&&state?.executionMode==='manual';
export const hiddenParameter=lab=>({spring:'k',pendulum:'g',microscope:'s',titration:'a'}[lab.model]);
export const titrationStarts = lab => lab.model==='titration'?{v:0}:{};
export const titrationSamples = lab => [lab.initial.a,...[.08,.12,.18].filter(value=>value!==lab.initial.a)];
export const practicalCondition=p=>JSON.stringify(p);
const round=(value,step)=>Math.round(value/step)*step;
export function practicalState(raw={}){
  return {counterMass:Number.isFinite(raw.counterMass)?Math.max(0,Math.min(10000,raw.counterMass)):200,cycles:Number.isInteger(raw.cycles)?Math.max(1,Math.min(10,raw.cycles)):10,answer:typeof raw.answer==='string'?raw.answer.slice(0,40):'',zeroed:raw.zeroed===true,capture:raw.capture&&typeof raw.capture==='object'?{...raw.capture}:null,series:Array.isArray(raw.series)?raw.series.filter(point=>point&&Number.isFinite(point.v)&&point.v>=0&&point.v<=50&&Number.isFinite(point.ph)&&point.ph>=0&&point.ph<=14).slice(-101):[],verified:false};
}
export function updateTitrationSeries(lab,p,pr){
  if(!pr.zeroed)return;
  const point={v:p.v,ph:calculate(lab,p)[0]};
  const prior=pr.series.findIndex(item=>item.v===p.v);
  if(prior>=0)pr.series[prior]=point;
  else pr.series=[...pr.series,point].slice(-101);
}
export function pendulumDuration(p,pr){return pr.cycles*2*Math.PI*Math.sqrt(p.l/p.g);}
export function capturePractical(lab,p,time,pr,action='read'){
  if(action==='zero'){
    if(lab.model==='spring'&&p.f!==0)return 'unload';
    if(lab.model==='titration'&&p.v!==0)return 'empty';
    pr.zeroed=true;pr.capture=null;pr.verified=false;
    if(lab.model==='titration'){pr.series=[];updateTitrationSeries(lab,p,pr);}
    return 'zeroed';
  }
  let reading;
  if(lab.model==='spring'){
    if(!pr.zeroed)return 'zeroFirst';if(p.f<=0)return 'load';
    reading={initialLength:10,finalLength:round(10+100*p.f/p.k,.5),force:p.f};
  }else if(lab.model==='pendulum'){
    const duration=pendulumDuration(p,pr);if(time+1e-7<duration)return 'waitCycles';
    reading={cycles:pr.cycles,elapsed:round(duration,.01),length:p.l};
  }else if(lab.model==='microscope')reading={imageLength:round(p.s*p.m/1000,.1),magnification:p.m};
  else if(lab.model==='titration'){
    if(!pr.zeroed)return 'zeroFirst';const ph=calculate(lab,p,0)[0];if(p.v<=0||ph<6||ph>8)return 'endpoint';
    reading={initialVolume:0,finalVolume:round(p.v,.1),deliveredVolume:round(p.v,.1),titrantConcentration:.1,acidVolume:25,ph};
  }else return 'balance';
  pr.capture={...reading,condition:practicalCondition(p),kind:lab.model};pr.verified=false;return 'captured';
}
export function checkPractical(lab,p,pr){
  if(lab.model==='lever'){
    const left=p.m*p.l,right=pr.counterMass*p.r,tolerance=Math.max(left*.02,p.r*2.5),passed=pr.counterMass>0&&Math.abs(left-right)<=tolerance;
    return {passed,code:passed?'balanced':left>right?'rightLight':'rightHeavy',estimate:pr.counterMass,tolerance};
  }
  const c=pr.capture;if(!c||c.kind!==lab.model||c.condition!==practicalCondition(p))return {passed:false,code:'readFirst'};
  let estimate,tolerance;
  if(lab.model==='spring'){
    if(!pr.zeroed||!Number.isFinite(c.finalLength)||c.finalLength<=c.initialLength||c.initialLength!==10||c.force!==p.f)return {passed:false,code:'readFirst'};
    estimate=100*c.force/(c.finalLength-c.initialLength);tolerance=Math.max(1,estimate*.03);
  }else if(lab.model==='pendulum'){
    if(c.cycles!==pr.cycles||!Number.isFinite(c.elapsed)||c.elapsed<=0||c.length!==p.l)return {passed:false,code:'readFirst'};
    estimate=4*Math.PI**2*c.length/(c.elapsed/c.cycles)**2;tolerance=Math.max(.05,estimate*.02);
  }else if(lab.model==='microscope'){
    if(!Number.isFinite(c.imageLength)||c.imageLength<=0||c.magnification!==p.m)return {passed:false,code:'readFirst'};
    estimate=1000*c.imageLength/c.magnification;tolerance=Math.max(.5,estimate*.02);
  }else{
    if(!pr.zeroed||!Number.isFinite(c.finalVolume)||c.finalVolume<=0||c.ph<6||c.ph>8)return {passed:false,code:'readFirst'};
    estimate=.1*(c.finalVolume-c.initialVolume)/25;tolerance=.001;
  }
  const answer=String(pr.answer).trim(),value=Number(answer.replace(',','.'));
  if(!answer||!Number.isFinite(value)||value<=0)return {passed:false,code:'answer'};
  return {passed:Math.abs(value-estimate)<=tolerance,code:Math.abs(value-estimate)<=tolerance?'correct':'recalculate',estimate,tolerance};
}
export function practicalReadings(lab,p,values,state){
  if(weighingActive(lab,state)&&weighingInstruction(lab,state,{record:true}))return values.map(()=>null);
  if(!practicalActive(lab,state))return values;
  const pr=state.practical||practicalState(),c=pr.capture?.condition===practicalCondition(p)?pr.capture:null,verified=pr.verified&&checkPractical(lab,p,pr).passed;
  if(lab.model==='lever')return [pr.counterMass,values[1]];
  if(lab.model==='spring')return [c?c.finalLength-c.initialLength:null,verified&&c?.finalLength?0.5*p.f*(c.finalLength-c.initialLength)/100:null];
  if(lab.model==='pendulum')return [c?c.elapsed/c.cycles:null,c?c.cycles/c.elapsed:null];
  if(lab.model==='microscope')return [c?c.imageLength:null,verified?Number(pr.answer.replace(',','.')):null];
  return [values[0],verified&&c?c.finalVolume-c.initialVolume:null];
}
export function practicalMeasurement(lab,p,time,state){
  const result=checkPractical(lab,p,state.practical);if(!result.passed||!state.practical.verified)return null;
  const values=practicalReadings(lab,p,calculate(lab,p,time),state);
  return {values,observables:{...state.practical.capture,condition:undefined,estimate:result.estimate,tolerance:result.tolerance,counterMass:lab.model==='lever'?state.practical.counterMass:undefined},protocol:'instrument-v1',verified:true};
}
