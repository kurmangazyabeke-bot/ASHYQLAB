import { mixingTime } from './chemistry-protocol.js';

export const gasConstant = 8.314;
export const molarGasPressure = 100;
export const molarVolume = temperature => gasConstant * temperature / molarGasPressure;
export const copperMass = charge => 63.546 * charge / (2 * 96485);
export const isElectrolysis = lab => lab.model==='electrolysis'||lab.model==='copperCell';

const symbols = ['','H','He','Li','Be','B','C','N','O','F','Ne','Na','Mg','Al','Si','P','S','Cl','Ar','K','Ca'];
export const elementSymbol = protons => symbols[protons] || '';
export function electronShells(protons){
  return [2,8,8,2].map((capacity,i)=>Math.max(0,Math.min(capacity,protons-[0,2,10,18][i])));
}

export function reactionAmounts(p,time=Infinity){
  const maximum=Math.min(p.h,2*p.o);
  const progress=Math.max(0,Math.min(1,time/reactionDuration(p)));
  const water=maximum*progress;
  return {water,hydrogenLeft:p.h-water,oxygenLeft:p.o-water/2};
}
export const reactionDuration = p => Math.min(p.h,2*p.o)*.6;
export const particleStepSeconds = .6;
export const particleGroups = p => Math.min(Math.floor(p.h/2),p.o);
export function particleAmounts(p,time=Infinity){
  const groups=Math.min(particleGroups(p),Math.floor(time/particleStepSeconds+1e-9));
  return [groups*2,p.h-groups*2,p.o-groups];
}

export function equilibriumState({k,c},time=Infinity){
  const forwardConstant=.55*k/(1+k),reverseConstant=.55/(1+k);
  const product=c*k/(1+k)*(-Math.expm1(-.55*time));
  const reactant=c-product;
  return {product,reactant,productShare:product/c*100,forwardRate:reactant*forwardConstant,reverseRate:product*reverseConstant};
}

export const rateConstant = temperature => .05*Math.exp(-40000/gasConstant*(1/temperature-1/300));
export const rateState = ({t,c},time) => {
  const k=rateConstant(t),fraction=Math.exp(-k*time);
  return {k,initialRate:k*c,remaining:c*fraction,remainingShare:100*fraction};
};

export function acidReading(initialExponent,dilution){
  const c=10**initialExponent/dilution;
  const h=(c+Math.sqrt(c*c+4e-14))/2;
  return [-Math.log10(h),h];
}

export const displacementMark = (volume,time) => 100+volume*Math.max(0,Math.min(1,(time-1.6)/.7));

export function chemistryPlotModes(lab){
  if(lab.id==='chemistry-11-2')return ['logFraction','arrhenius'];
  if(lab.id==='chemistry-10-5')return ['normalized','absolute'];
  if(lab.id==='chemistry-10-6')return ['boyle'];
  if(lab.id==='chemistry-11-4'||lab.id==='chemistry-10-4')return ['share'];
  return [];
}

export function chemistryDuration(lab,p){
  if(lab.model==='particleReaction')return Math.max(particleStepSeconds,particleGroups(p)*particleStepSeconds);
  if(lab.model==='stoichiometry')return reactionDuration(p);
  if(isElectrolysis(lab))return p.t;
  if(lab.model==='equilibrium')return 15;
  if(lab.model==='rate')return lab.id==='chemistry-10-5'?10:15;
  if(lab.subject==='chemistry'&&['concentration','density','ph'].includes(lab.model))return mixingTime;
  return null;
}

export function chemistryObservables(lab,p,time){
  if(lab.subject!=='chemistry')return {};
  switch(lab.model){
    case 'atom': {
      const [shellK,shellL,shellM,shellN]=electronShells(p.z);
      return {protons:p.z,neutrons:p.n,shellK,shellL,shellM,shellN};
    }
    case 'particleReaction': {
      const [waterParticles,hydrogenParticles,oxygenParticles]=particleAmounts(p,time);
      return {waterParticles,hydrogenParticles,oxygenParticles};
    }
    case 'stoichiometry': {
      const {water,hydrogenLeft,oxygenLeft}=reactionAmounts(p,time);
      return {water,hydrogenLeft,oxygenLeft};
    }
    case 'concentration': return {soluteMass:p.m,waterMass:p.w,solutionMass:p.m+p.w};
    case 'density': return {initialMark:100,finalMark:displacementMark(p.v,time),density:p.m/p.v};
    case 'ph': return {acidInitial:10**p.e,dilution:p.d};
    case 'rate': {
      const {k,remainingShare}=rateState(p,time);
      return {rateConstant:k,remainingShare,logFraction:-k*time,invTemperature:1/p.t,logRate:Math.log(k)};
    }
    case 'equilibrium': {
      const {productShare,forwardRate,reverseRate}=equilibriumState(p,time);
      return {productShare,forwardRate,reverseRate};
    }
    case 'copperCell':
    case 'electrolysis': {
      const elapsed=Math.min(time,p.t),charge=p.i*elapsed;
      return {electrolysisTime:elapsed,charge,copper:copperMass(charge)};
    }
    case 'gas': return {pressureVolume:p.n*gasConstant*p.t};
    case 'molarGas': return {pressureVolume:p.n*gasConstant*p.t,fixedPressure:molarGasPressure};
    default: return {};
  }
}

