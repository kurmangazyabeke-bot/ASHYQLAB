import { THREE, clamp, mix } from './kit.js';
import { acidReading, displacementMark, electronShells, elementSymbol, equilibriumState, molarGasPressure, rateState, reactionAmounts } from '../chemistry.js';
import { format } from '../scene.js';
import { mixingTime, serialDilutionActive, weighingActive } from '../chemistry-protocol.js';
import { equipment } from './equipment.js';
import { aliquotTransfer, molecularTransfer, sceneTransition } from './chemistry-motion.js';

const tau = 2*Math.PI;
const mark = (k,label,x,y,z=.9,size=.16) => k.text(label,[x,y,z],size*1.18);
const meter = (k,label,x,y,z=.95) => k.text(label,[x,y,z],.14,'#75e5e7');
const change = (label,value) => label.userData.setText?.(value);

function balance(k,x,z){
  k.box([1.45,.24,1.22],[x,.21,z],'navy');
  const pan=k.cyl(.61,.1,[x,.39,z],'metal');
  k.box([.98,.13,.018],[x,.22,z+.62],'dark');
  return {pan,display:meter(k,'0 g',x,.22,z+.65)};
}

export function chemistryDensity(k){
  k.plate();
  const scale=balance(k,-1.4,0),cylinder=k.vessel([1.25,.15,0],.68,2.8,.5);
  const sample=k.pick(k.box([.62,.48,.62],[-1.4,.72,0],'metal',k.root,'density-sample'),'m','m');
  k.pick(cylinder.group,'v','ΔV');
  const meniscus=k.ring(.68,.012,[1.25,.2,0],'navy');
  const readout=mark(k,'V₁',1.25,3.35);
  const initial=mark(k,'V₀ = 100 mL',-.05,1.9);
  return(p,v,t)=>{
    const transfer=clamp((t-.2)/1.4);
    const volume=displacementMark(p.v,t);
    sample.scale.setScalar(Math.cbrt(p.v/100));
    sample.position.set(mix(-1.4,1.25,transfer),mix(.63+.24*sample.scale.y,.47+.24*sample.scale.y,transfer)+Math.sin(transfer*Math.PI)*2.25,0);
    sample.material=v[0]<1.5?k.mats.white:v[0]<4?k.mats.metal:k.mats.dark;
    cylinder.set(volume/650);
    meniscus.position.y=.185+2.8*volume/650;
    initial.position.y=.185+2.8*100/650;
    change(scale.display,transfer===0?format(p.m)+' g':'0 g');
    change(readout,'V₁ = '+format(volume)+' mL');
  };
}

export const chemistryBuilders = {
  concentration(k,{lab}){
    k.plate();
    const solute=balance(k,-1.85,.25),water=balance(k,1.65,.25);
    const pan=k.group('solute-pan');
    pan.position.set(-1.85,.52,.25);
    k.pick(k.cyl(.41,.11,[0,0,0],'white',pan),'m','m(solute)');
    const reservoir=k.vessel([1.65,.46,.25],.53,1.36,.65,'blue');
    const mixVessel=k.vessel([0,.15,-.6],.77,2.25,.5,'cyan');
    k.pick(reservoir.group,'w','m(water)');
    k.rod([0,.55,-.6],[0,2.65,-.6],.026,'metal');
    const blade=k.box([.68,.063,.12],[0,.55,-.6],'metal');
    const grains=Array.from({length:18},(_,i)=>k.ball(.038,[-1.85,.61,.25],i%3?'white':'gold'));
    const result=mark(k,'m(solution)',0,2.78),label=mark(k,'w',0,3.19);
    k.box([2,.08,.22],[0,.19,1.62],'blue');
    const segment=k.box([2,.09,.23],[0,.19,1.62],'gold');
    const parts=lab.id==='chemistry-8-4'?lab.presets.map(({parameters},i)=>{
      const x=(i-1)*1.4;
      const sample=k.vessel([x,.2,-1.62],.3+(i+1)*.035,.67+(i+1)*.15,.6,'cyan');
      return {sample,text:mark(k,'',x,1.47,-1.5,.12),parameters};
    }):[];
    const dilution=lab.id==='chemistry-7-4';
    const target=lab.id==='chemistry-9-4'?mark(k,'10% · 20% · 25%',0,3.57):null;
    return(p,v,t,state)=>{
      const mixing=clamp(t/1.3);
      const movement=dilution?clamp(t/.8):mixing;
      const mass=p.m+p.w;
      const manual=weighingActive(lab,state),pending=manual&&t<mixingTime;
      mixVessel.set(mass/645*(manual?mixing:1));
      reservoir.set(manual?(.15+p.w/600)*(1-mixing):.15+p.w/600);
      reservoir.group.rotation.z=motionTilt(t,.75,.24);
      pan.rotation.z=dilution?0:-motionTilt(t,.8,.18);
      blade.rotation.y=t*4;
      grains.forEach((dot,i)=>{
        dot.visible=!dilution&&i/18<p.m/100+.17&&mixing<1&&(!manual||state.weighing?.solute!=null);
        dot.position.set(mix(-1.85,0,movement)+Math.sin(i*2.4)*.19,.65+Math.sin(movement*Math.PI)*.92,-.14+Math.cos(i*2.4)*.19);
      });
      const massReading=value=>value==null?'— g':format(value)+' g';
      change(solute.display,massReading(manual?state.weighing?.solute:p.m));
      change(water.display,massReading(manual?state.weighing?.water:p.w));
      change(result,pending?'— g':format(mass)+' g');
      change(label,pending?'w = —':'w = '+format(v[0])+'%');
      if(target){
        const goal=state?.mixtureTarget??10;
        change(target,'Δw → '+goal+'%  ·  '+format(v[0]-goal)+' pp');
      }
      segment.scale.x=v[0]/100;
      segment.position.x=-1+segment.scale.x;
      segment.visible=!pending;
      for(const {sample,text,parameters} of parts){
        const conditions=parameters.m===p.m?p:parameters;
        sample.set((conditions.m+conditions.w)/360);
        const percent=100*conditions.m/(conditions.m+conditions.w);
        change(text,(conditions.m+conditions.w)+' g · '+format(percent)+'%');
        sample.liquid.material.color.set(Math.abs(percent-10)<.001?'#29c5d0':'#d08b29');
      }
    };
  },
  atom(k,context){
    const {lab}=context;
    k.plate([0,0,0],[4.5,.16,3.6]);
    k.cyl(.55,.1,[0,.13,-.35],'darkWood');k.tube([[0,.15,-.35],[0,1,-.45],[0,1.6,-.4],[0,1.9,-.05]],.03,'steel');
    const nucleus=k.group('nucleus');nucleus.position.y=1.93;
    const nucleons=Array.from({length:44},(_,i)=>{
      const radius=.065*Math.cbrt(i),a=i*2.4;
      return k.ball(.113,[Math.sin(a)*radius*2,Math.cos(a)*radius*2,Math.sin(i*1.7)*radius*1.69],'rose',nucleus,'nucleon');
    });
    const core=nucleons.map(particle=>particle.position.clone());
    const transfer=sceneTransition(k,context,430,({first,last,adding,gold},progress)=>{
      const eased=progress*progress*(3-2*progress);
      const travel=adding?eased:1-eased;
      for(let i=first;i<last;i++){
        const particle=nucleons[i],center=core[i];
        particle.visible=adding||progress<1;
        particle.material=progress<1||gold&&i>=16?k.mats.gold:k.mats.blue;
        particle.position.set(mix(1.52+(i%3)*.09,center.x,travel),mix(-.56+(i%5)*.12,center.y,travel)+Math.sin(travel*Math.PI)*.32,mix(.38,center.z,travel));
      }
    });
    let previous;
    k.pick(nucleus,'z','Z');
    const beams=[.60,.91,1.23,1.55].map((radius,i)=>({radius,ring:k.ring(radius,.011,[0,1.93,0],i===3?'gold':'metal',k.root,'z')}));
    const electrons=Array.from({length:20},()=>k.ball(.054,[0,1.93,0],'cyan',k.root,'electron'));
    const plate=k.box([1.15,.64,.18],[-1.56,.71,.42],'navy');
    const ledger=[meter(k,'p⁺',-1.56,.91,.53),meter(k,'n⁰',-1.56,.71,.53),meter(k,'e⁻',-1.56,.51,.53)];
    const isotope=mark(k,'',0,3.77);
    const shells=mark(k,'',0,.39,1.32);
    const periodic=lab.id==='chemistry-8-6',carbon=lab.id==='chemistry-7-5';
    const tiles=periodic||carbon?(carbon?['¹²C','¹³C','¹⁴C']:['O','F','Ne']).map((symbol,i)=>{
      const x=(i-1)*.73,at=[x,.3,1.36];
      const tile=k.box([.65,.08,.46],at,'white',k.root,'atomic-card');
      k.pick(tile,carbon?'n':'z',symbol,{value:(carbon?6:8)+i});
      mark(k,symbol,x,.5,1.36,.15);
      return tile;
    }):[];
    k.pick(plate,'n','N');
    return(p,v,t)=>{
      if(previous?.z===p.z&&previous.n!==p.n){
        transfer({first:p.z+Math.min(previous.n,p.n),last:p.z+Math.max(previous.n,p.n),adding:p.n>previous.n,gold:lab.id==='chemistry-8-1'&&p.z===8});
      }else if(previous&&previous.z!==p.z)transfer(null);
      previous={z:p.z,n:p.n};
      nucleons.forEach((ball,index)=>{
        ball.visible=index<p.z+p.n;
        ball.position.copy(core[index]);
        const added=lab.id==='chemistry-8-1'&&p.z===8&&index>=16;
        ball.material=index<p.z?k.mats.rose:added?k.mats.gold:k.mats.blue;
      });
      const counts=electronShells(p.z);
      let index=0;
      beams.forEach(({radius,ring},s)=>{
        ring.visible=counts[s]>0;ring.rotation.x=s*.27-.16;
        ring.rotation.y=.27-s*.16;
        for(let j=0;j<counts[s];j++){
          const angle=t*.24/Math.sqrt(s+1)+j*tau/counts[s]+s*.54;
          const electron=electrons[index++];
          electron.position.set(Math.cos(angle)*radius,1.93+Math.sin(angle)*radius,0);
          electron.position.sub(nucleus.position).applyEuler(ring.rotation).add(nucleus.position);
          electron.visible=true;
        }
      });
      for(;index<electrons.length;index++)electrons[index].visible=false;
      change(ledger[0],'p⁺  '+p.z);change(ledger[1],'n⁰  '+p.n);change(ledger[2],'e⁻  '+p.z);
      change(isotope,elementSymbol(p.z)+'  ·  Z = '+p.z+'  ·  A = '+v[0]);
      change(shells,counts.slice(0,counts.findLastIndex(Boolean)+1).map((count,i)=>'KLMN'[i]+' '+count).join('   '));
      tiles.forEach((tile,i)=>tile.material=(carbon?p.z===6&&p.n===6+i:p.z===8+i)?k.mats.cyan:k.mats.white);
      shells.position.z=tiles.length?.7:1.32;
    };
  },
  particleReaction(k,context){return chemistryBuilders.stoichiometry(k,context);},
  stoichiometry(k,context){
    const {lab}=context;
    const particles=lab.model==='particleReaction';
    const unit=particles?'':' mol';
    k.plate();
    const chambers=[[-1.9,'H₂','h','blue'],[0,'H₂O',null,'green'],[1.9,'O₂','o','rose']].map(([x,label,key,color])=>{
      k.box([1.52,.11,1.54],[x,.22,0],color);
      k.box([1.52,1.56,.11],[x,1.06,-.74],'glass');
      const tray=k.box([1.52,.08,1.52],[x,.31,0],'navy');
      if(key)k.pick(tray,key,label);
      const markers=Array.from({length:20},(_,i)=>{
        const g=molecularSymbol(k,label);g.scale.setScalar(1.25);g.position.set(x+(i%4-1.5)*.34,.49+Math.floor(i/4)*.28,Math.cos(i*4)*.15);return g;
      });
      return {markers,output:mark(k,label,x,2.31),label};
    });
    for(const side of [-1,1])k.arrow([side*1.3,.16,1.05],[side*.62,.16,1.05],side<0?'blue':'rose');
    // Gases collected over water: the level shows how much of each reagent is left.
    const jars=particles?[]:[[-1.9,'#cfe3ff'],[1.9,'#ffd2d2']].map(([x,color])=>{const jar=k.vessel([x,.08,-1.25],.36,1.75,.5,'cyan');jar.liquid.material.color.set(color);return jar;});
    mark(k,'2H₂ + O₂ → 2H₂O',0,3.28);
    const inventory=mark(k,'',0,3.64,0,.13);
    const plateau=lab.id==='chemistry-8-5'?mark(k,'',0,.48,1.48):null;
    const transfer=particles?molecularTransfer(k,context):null;
    let previous;
    return(p,v,t)=>{
      const result=particles?null:reactionAmounts(p,t);
      const amounts=particles?[v[1],v[0],v[2]]:[result.hydrogenLeft,result.water,result.oxygenLeft];
      if(transfer){
        const sameTrial=previous?.h===p.h&&previous.o===p.o&&t>=previous.time;
        if(sameTrial&&v[0]===previous.product+2)transfer(chambers[1].markers.slice(previous.product,v[0]));
        else if(!sameTrial||v[0]!==previous.product)transfer(null);
        previous={h:p.h,o:p.o,product:v[0],time:t};
      }
      jars.forEach((jar,i)=>jar.set(amounts[i*2]/(i?5:10)*.9));
      amounts.forEach((amount,i)=>{
        const {markers,output,label}=chambers[i];
        markers.forEach((object,n)=>object.visible=n<Math.round(amount*(particles?1:2)));
        change(output,label+' · '+format(amount)+unit);
      });
      change(inventory,particles?'H: '+2*p.h+'   ·   O: '+2*p.o:'H₂:O₂   '+format(p.h)+' : '+format(p.o));
      if(plateau)change(plateau,'max H₂O  '+format(Math.min(p.h,2*p.o))+' mol');
    };
  },
  ph(k,context){
    const {lab}=context;
    const serial=lab.id==='chemistry-9-5';
    k.plate();
    const beakers=(serial?[1,10,100]:[null]).map((factor,i)=>{
      const x=serial?(i-1)*1.68:0;
      const cup=k.vessel([x,.17,0],serial?.59:.81,serial?1.65:2.05,.45,'blue');
      k.pick(cup.group,'d','d');
      return {x,factor,cup,label:mark(k,'',x,.51,1.35)};
    });
    const probe=k.rod([0,1.1,0],[0,2.78,0],.058,'navy');
    if(!serial){k.stand(-1.35,2.55,0,k.root,1.3);}
    k.instrument([serial?2.08:1.8,.2,-.9],'pH','e','log₁₀ C₀');
    const meterLabel=mark(k,'pH',0,3.28);
    const drops=Array.from({length:5},()=>k.ball(.037,[.3,1.8,0],'cyan'));
    const transfer=serial?aliquotTransfer(k,context):null;
    let previousFactor;
    return(p,v,t,state)=>{
      const available=serial?(beakers.find(beaker=>beaker.factor===p.d)||beakers[1]):beakers[0];
      const x=available.x,dip=.37*(1-Math.exp(-t*5));
      if(transfer&&serialDilutionActive(lab,state)&&p.d===previousFactor*10){
        const from=beakers.find(beaker=>beaker.factor===previousFactor);
        if(from)transfer({from:from.x,to:x,cup:available.cup,level:.32+.19*Math.log10(p.d),probe});
      }else if(p.d!==previousFactor)transfer?.(null);
      previousFactor=p.d;
      probe.userData.endpoints([x-.17,1.3-dip,.01],[x-.17,2.63-dip,.01]);
      for(const {cup,factor,label} of beakers){
        const d=cup===available.cup?p.d:factor;
        const prepared=!serialDilutionActive(lab,state)||d<=p.d;
        cup.set(.32+.19*Math.log10(d));
        cup.liquid.visible=prepared;
        cup.liquid.material.opacity=cup===available.cup?.7:.43;
        change(label,'×'+d+(prepared?' · pH '+format(acidReading(p.e,d)[0]):''));
      }
      drops.forEach((drop,i)=>{
        drop.visible=p.d>1&&t>0&&t<1.6;
        drop.position.set(x+.33,1.25+(i*.22+t*1.4)%1.15,.01);
      });
      change(meterLabel,'pH '+format(v[0])+'   ·   [H⁺] '+v[1].toExponential(2));
    };
  },
  rate(k,{lab}){
    k.plate();
    k.instrument([-1.93,.18,0],'T','t','T (K)');
    const vessel=k.vessel([0,.15,0],.92,2.18,.58,'blue');
    const lid=k.cyl(.97,.13,[0,2.32,0],'metal');
    k.pick(lid,'c','C₀');
    const jacket=k.spring([0,.45,0],[0,2.05,0],.99,6);
    k.pick(jacket,'t','T (K)');
    k.box([2.2,.1,2.1],[0,.13,0],'white');const pump=k.cyl(.05,.7,[0,.3,0],'white');pump.rotation.z=Math.PI/2;const probe=equipment(k).thermometer([.45,.75,0],2.3);
    const dial=mark(k,'T',-1.93,1.18),reading=mark(k,'C(t)',0,3.25);
    const indicator=mark(k,'',0,3.67);
    const dots=Array.from({length:36},()=>k.ball(.058,[0,.5,0],'cyan'));
    const particles=lab.id==='chemistry-10-5';
    return(p,v,t)=>{
      const {k:coefficient,remainingShare}=rateState(p,t);
      pump.rotation.y=t*(p.t-260)*.072;probe.set((p.t-270)/100);
      jacket.material=p.t<300?k.mats.blue:p.t>320?k.mats.rose:k.mats.gold;
      vessel.liquid.material.color.setHSL(.04+.51*remainingShare/100,.55,.58);
      dots.forEach((dot,i)=>{
        const phase=i*2.4+t*(p.t-265)*.023;
        dot.visible=!particles||i<Math.max(1,Math.round(36*p.c/2));
        dot.material=(particles?i/Math.max(1,Math.round(36*p.c/2)):i/36)<remainingShare/100?k.mats.cyan:k.mats.rose;
        dot.position.set(Math.sin(phase)*.69,.41+(Math.cos(phase*.65)+1)*.48,Math.cos(phase)*.69);
      });
      change(dial,p.t+' K');
      change(reading,'C(t) = '+format(v[1])+' mol/L');
      change(indicator,lab.id==='chemistry-11-2'?'ln(C/C₀) = '+format(-coefficient*t):'C(t)/C₀ = '+format(remainingShare)+'%');
    };
  },
  equilibrium(k,{lab}){
    k.plate();
    const a=k.vessel([-1.37,.2,0],.76,2.05,.5,'blue'),b=k.vessel([1.37,.2,0],.76,2.05,.5,'rose');
    k.pick(a.group,'c','[A]+[B]');k.pick(b.group,'k','K');
    const paths=[
      k.tube([[-1.37,1.62,0],[-.8,2.69,0],[.8,2.69,0],[1.37,1.62,0]],.06,'blue'),
      k.tube([[1.37,.64,.4],[.77,.47,.8],[-.77,.47,.8],[-1.37,.64,.4]],.06,'rose')
    ];
    k.arrow([-.39,2.73,0],[.39,2.73,0],'cyan');
    k.arrow([.39,.49,.88],[-.39,.49,.88],'rose');
    const stream=paths.map((_,route)=>Array.from({length:8},()=>k.ball(.056,[0,0,0],route?'rose':'cyan')));
    // Sealed ampoule: colourless A turns into brown B, as with nitrogen oxides.
    k.cyl(.3,.08,[0,.12,-.35],'darkWood');const gasTint=k.material('#a4552a',{transparent:true,opacity:.1,roughness:.4,metalness:0,depthWrite:false}).clone();k.own(gasTint);const gasBody=k.cyl(.21,1.25,[0,.82,-.35],gasTint);gasBody.castShadow=false;const ampoule=k.lathe([[0,.16],[.24,.2],[.24,1.45],[.06,1.62],[.05,1.85],[0,1.88]],'glass',[0,0,-.35]);ampoule.renderOrder=2;
    const labels=[mark(k,'[A]',-1.37,2.46),mark(k,'[B]',1.37,2.46)];
    const share=mark(k,'',0,3.58);
    const forward=mark(k,'',0,2.99,.34,.12),reverse=mark(k,'',0,.72,1.23,.12);
    k.box([2.4,.06,.25],[0,.15,1.4],'blue');
    const fraction=k.box([2.4,.065,.26],[0,.15,1.4],'rose');
    if(lab.id==='chemistry-10-4')for(const goal of [1/3,1/2,4/5]){
      const x=-1.2+2.4*goal;k.box([.025,.065,.36],[x,.23,1.4],'navy');mark(k,Math.round(goal*100)+'%',x,.41,1.54,.095);
    }
    return(p,v,t)=>{
      const {productShare,forwardRate,reverseRate}=equilibriumState(p,t);
      a.set(.05+v[1]/3*.82);b.set(.05+v[0]/3*.82);
      [forwardRate,reverseRate].forEach((speed,route)=>stream[route].forEach((dot,i)=>{
        dot.visible=speed>0&&i<Math.max(1,Math.ceil(speed/1.5*8));
        paths[route].userData.curve.getPoint((i/8+t*(.12+speed*.28))%1,dot.position);
      }));
      gasTint.opacity=.06+.84*productShare/100;
      fraction.scale.x=productShare/100;
      fraction.position.x=-1.2+fraction.scale.x*1.2;
      change(labels[0],'[A] = '+format(v[1]));
      change(labels[1],'[B] = '+format(v[0]));
      change(share,'B · '+format(productShare)+'%    K = '+format(p.k));
      change(forward,'A → B   '+format(forwardRate));change(reverse,'B → A   '+format(reverseRate));
    };
  },
  titration(k){
    k.plate();
    k.stand(-1.5,3.92);
    k.rod([-1.5,3.44,0],[0,3.44,0]);
    k.cyl(.115,2.1,[0,2.76,0],'glass');
    const reagent=k.cyl(.089,1.9,[0,2.8,0],'cyan');
    reagent.name='burette-reagent';
    const pointer=k.arrow([-.44,3.75,.07],[-.19,3.75,.07],'rose');
    k.root.userData.inspectionTarget=()=>new THREE.Vector3(.05,3.75+pointer.position.y,0);
    for(let ml=0;ml<=50;ml++){
      const y=3.75-ml*.038;
      k.rod([.13,y,.07],[ml%10===0?.29:ml%5===0?.24:.19,y,.07],.007,'#22384d');
      if(ml%10===0)mark(k,ml,.38,y,.09,.09).userData.inspectionLabel=true;
    }
    const valve=k.knob([.16,1.74,.06],'v','V(NaOH)',k.group('burette-valve'));
    k.rod([0,1.36,0],[0,1.81,0],.026);
    const cup=flask(k,[0,.08,0]);
    const drop=k.ball(.052,[0,1.29,0],'cyan');
    k.rod([.26,.51,0],[1.42,1.6,0],.025,'navy');
    const ph=mark(k,'pH',1.37,1.85,.86,.19),volume=mark(k,'V',-1.16,2.66,.65);
    mark(k,'H⁺ + OH⁻ → H₂O',1.15,3.62);
    let lastVolume,dropStart=-Infinity;
    drop.visible=false;
    k.root.userData.animateFrame=now=>{
      const elapsed=now-dropStart;
      drop.visible=elapsed<440&&!(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches);
      if(drop.visible)drop.position.y=1.31-(elapsed/440)**2*.64;
      return drop.visible;
    };
    return(p,v)=>{
      if(lastVolume!==undefined&&p.v>lastVolume)dropStart=performance.now();
      lastVolume=p.v;
      const fraction=1-p.v/50;
      reagent.visible=fraction>0;
      reagent.scale.y=Math.max(.001,fraction);
      reagent.position.y=1.85+.95*fraction;
      pointer.position.y=-p.v*.038;
      cup.set((25+p.v)/85);
      cup.liquid.material.color.setHSL(v[0]>7?.9:.55,.55,.71);
      valve.rotation.z=p.v/50*Math.PI;
      change(ph,'pH '+format(v[0]));change(volume,format(p.v)+' mL');
    };
  },
  copperCell(k,context){return chemistryBuilders.electrolysis(k,context);},
  electrolysis(k,{lab}){
    k.plate();
    const bath=k.vessel([0,.2,0],1.17,1.93,.71,'blue');
    k.instrument([-2.03,.18,0],'DC','i','I');
    const anode=k.box([.145,1.86,.63],[-.56,1.49,0],'gold');
    const cathode=k.box([.145,1.86,.63],[.56,1.49,0],'metal');
    k.pick(cathode,'t','t');
    const wires=[k.tube([[-2,1.0,.14],[-1.6,2.75,0],[-.56,2.75,0],[-.56,2.38,0]],.028,'rose'),
      k.tube([[-1.88,.55,-.27],[1.54,2.76,-.25],[.56,2.76,0],[.56,2.38,0]],.028,'navy')];
    const poles=[mark(k,'+',-.56,2.98,0),mark(k,'−',.56,2.98,0)];
    if(lab.model==='copperCell')k.pick(k.knob([-1.42,.3,1.27],'side','− ⇄ +'),'side','− ⇄ +',{toggle:true});
    const copper=k.material('#c57a54',{metalness:.64,roughness:.32});
    const coating=k.box([.2,1.15,.67],[.56,1.16,0],copper,k.root,'cathode-copper');
    const ions=Array.from({length:12},()=>k.ball(.045,[0,1,0],'cyan'));
    const amp=meter(k,'I',-2.03,.87,.39),result=mark(k,'Q',0,3.61);
    const coupon=lab.id==='chemistry-11-3'?(()=>{
      const scale=balance(k,-.05,1.19);
      k.box([.55,.04,.42],[-.05,.51,1.19],'metal');
      const sample=k.box([.52,.027,.39],[-.05,.545,1.19],copper);
      return {scale,sample};
    })():null;
    return(p,v,t)=>{
      const direction=p.side===0?-1:1;
      const cathodeX=direction*.56;
      coating.visible=v[0]>0;
      coating.scale.x=.36+clamp(v[0]/2.97)*2.6;
      coating.position.x=cathodeX-direction*(.075+.1*coating.scale.x);
      ions.forEach((ion,i)=>{
        ion.visible=p.i>0&&t<=p.t;
        const step=(i/ions.length+t*p.i*.009)%1;
        ion.position.set(direction*mix(-.38,.45,step),.57+(i%4)*.21,Math.sin(i*2.4)*.51);
      });
      anode.material=direction===1?copper:k.mats.metal;
      cathode.material=direction===1?k.mats.metal:copper;
      const wear=1-clamp(v[0]/3)*.22;
      anode.scale.x=direction===1?wear:1;
      cathode.scale.x=direction===1?1:wear;
      wires.forEach((wire,i)=>wire.material=p.i===0?k.mats.metal:(direction===1)===(i===0)?k.mats.rose:k.mats.navy);
      poles.forEach((pole,i)=>change(pole,p.i===0?'0':(direction===1)===(i===0)?'+':'−'));
      bath.liquid.material.opacity=.62;
      change(amp,format(p.i)+' A');
      change(result,'Q = '+format(v[1])+' C   ·   Cu = '+format(v[0])+' g');
      if(coupon){
        coupon.sample.visible=coating.visible;
        coupon.sample.scale.y=.6+clamp(v[0]/2.97)*2.6;
        change(coupon.scale.display,format(v[0])+' g Cu');
      }
    };
  },
  molarGas(k){
    k.plate();
    const chamber=k.vessel([0,.16,0],.86,3.1,.001);
    chamber.liquid.visible=false;
    const piston=k.cyl(.81,.13,[0,1.4,0],'metal');
    const rod=k.rod([0,1.4,0],[0,3.6,0],.06,'navy');
    k.cyl(.91,.11,[0,3.26,0],'navy');
    k.instrument([-1.94,.2,.2],molarGasPressure+' kPa','t','T');
    k.instrument([1.92,.2,.2],'n (mol)','n','n');
    const meterLabel=mark(k,'V/n',0,3.82);
    const particles=Array.from({length:40},()=>k.ball(.043,[0,.3,0],'cyan'));
    return(p,v,t)=>{
      const height=.44+v[0]/84*2.52;
      piston.position.y=height+.19;
      rod.userData.endpoints([0,height+.19,0],[0,3.7,0]);
      particles.forEach((ball,i)=>{
        ball.visible=i<(p.n/.05);
        ball.position.set(Math.sin(i*3.3+t*.011*p.t)*.67,.21+(Math.sin(i*1.66+t*.009*p.t)+1)*.45*height,Math.cos(i*3.3+t*.011*p.t)*.67);
      });
      change(meterLabel,'V = '+format(v[0])+' L   ·   V/n = '+format(v[1])+' L/mol');
    };
  }
};

/** Conical flask: the swirl does not spill, which is why titrations use it. */
function flask(k,at){
  const g=k.group('conical-flask');g.position.set(...at);const R=.78,top=1.0,neck=.2,radius=y=>R-(R-neck)*y/top;
  const shell=k.lathe([[0,0],[R-.06,0],[R,.05],[radius(.5),.5],[neck,top],[neck,top+.3],[neck+.05,top+.34]],'glass',[0,0,0],g,48);shell.renderOrder=2;
  const shape=h=>new THREE.CylinderGeometry(radius(h)-.03,R-.05,h,48),liquid=k.mesh(shape(.3),k.liquidOf('cyan',.62),[0,.18,0],g,'liquid');liquid.renderOrder=1;liquid.castShadow=false;let last=.3;
  return {group:g,liquid,shell,set(fraction){const h=Math.max(.02,Math.min(.8,fraction*.75));if(Math.abs(h-last)<.002)return;last=h;k.replaceGeometry(liquid,shape(h));liquid.position.y=.03+h/2;}};
}

function motionTilt(time,duration,angle){return Math.sin(Math.PI*clamp(time/duration))*angle;}

function molecularSymbol(k,kind){
  const symbol=k.group(kind);
  if(kind==='H₂O'){
    k.ball(.061,[0,0,0],'rose',symbol);
    for(const x of [-.09,.09]){
      const pos=[x,.068,0];
      k.ball(.042,pos,'white',symbol);
      k.rod([0,0,0],pos,.012,'white',symbol);
    }
  }else{
    const color=kind==='H₂'?'white':'rose';
    k.rod([-.064,0,0],[.064,0,0],.014,color,symbol);
    for(const x of [-.064,.064])k.ball(.052,[x,0,0],color,symbol);
  }
  return symbol;
}
