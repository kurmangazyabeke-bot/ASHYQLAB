import { clamp, mix } from './kit.js';

export function sceneTransition(k,context,duration,render){
  let transition=null;
  if(context.preview||context.reference||typeof window==='undefined')return ()=>{};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  k.root.userData.animateFrame=now=>{
    if(!transition)return false;
    const progress=motion.matches?1:clamp((now-transition.started)/duration);
    render(transition.data,progress);
    if(progress===1)transition=null;
    return transition!==null;
  };
  return data=>{
    if(transition)render(transition.data,1);
    transition=data===null||motion.matches?null:{data,started:performance.now()};
  };
}

export function molecularTransfer(k,context){
  // Start with H₂, H₂ and O₂ and keep the same six atoms when the bonds change.
  const atoms=Array.from({length:6},(_,i)=>k.ball(i<4?.067:.091,[0,.8,.35],i<4?'white':'rose',k.root,'transferring-atom'));
  const bonds=Array.from({length:4},()=>k.rod([0,.8,0],[0,.86,0],.02,'white'));
  const start=[
    [-1.95,.65,.32],[-1.77,.65,.32],[-1.95,.89,.32],[-1.77,.89,.32],[1.78,.74,.32],[1.98,.74,.32]
  ];
  const separated=[
    [-.68,1.22,.31],[-.48,1.56,.31],[.5,1.53,.33],[.69,1.2,.33],[-.19,1.13,.34],[.19,1.13,.34]
  ];
  const end=[
    [-.51,.99,.37],[-.23,.99,.37],[.23,.99,.37],[.51,.99,.37],[-.37,.83,.37],[.37,.83,.37]
  ];
  const positions=atoms.map(atom=>atom.position);
  atoms.forEach(atom=>atom.visible=false);
  bonds.forEach(bond=>bond.visible=false);
  const original=[[0,1],[2,3],[4,5]];
  const water=[[0,4],[1,4],[2,5],[3,5]];
  return sceneTransition(k,context,520,(arrivals,progress)=>{
    const active=progress<1,inbound=progress<.56;
    for(const molecule of arrivals)molecule.visible=!active;
    const phase=inbound?progress/.56:(progress-.56)/.44;
    const from=inbound?start:separated,to=inbound?separated:end;
    const travel=phase*phase*(3-2*phase);
    atoms.forEach((atom,i)=>{
      atom.visible=active;
      atom.position.set(mix(from[i][0],to[i][0],travel),mix(from[i][1],to[i][1],travel),mix(from[i][2],to[i][2],travel));
    });
    const links=progress<.32?original:progress>.78?water:[];
    bonds.forEach((bond,i)=>{
      bond.visible=active&&i<links.length;
      if(bond.visible){
        const [a,b]=links[i];
        bond.userData.endpoints(positions[a].toArray(),positions[b].toArray());
      }
    });
  });
}

export function aliquotTransfer(k,context){
  const glass=k.material('#bfeef4',{metalness:.14,roughness:.15,transparent:true,opacity:.74});
  const pipette=k.group('transfer-pipette');
  k.cyl(.074,.79,[0,.42,0],glass,pipette,.048);
  k.cyl(.123,.22,[0,.9,0],'navy',pipette,.09);
  const drop=k.ball(.06,[0,0,0],'cyan',k.root,'aliquot-drop');
  const ripple=k.ring(.22,.017,[0,0,0],'cyan');
  pipette.visible=drop.visible=ripple.visible=false;
  const start=sceneTransition(k,context,850,(transfer,progress)=>{
    const {from,to,cup,level,probe}=transfer;
    const travel=clamp(progress/.68);
    const flow=clamp((progress-.69)/.31);
    const x=mix(from, to,travel*travel*(3-2*travel));
    pipette.visible=progress<1;
    pipette.position.set(x,1.51+Math.sin(Math.PI*travel)*.46,-.03);
    pipette.rotation.z=.45*Math.sin(Math.PI*travel);
    cup.set(mix(.08,level,flow));
    drop.visible=progress>=.69&&progress<.93;
    const surface=.205+1.65*level;
    drop.position.set(to,mix(1.52,surface,flow),-.03);
    ripple.visible=progress>=.85&&progress<1;
    ripple.position.set(to,surface,0);
    ripple.scale.setScalar(mix(.55,1.48,flow));
    const sensor=clamp((progress-.26)/.74),probeX=mix(from,to,sensor)-.17,lift=Math.sin(Math.PI*sensor)*.48;
    probe.userData.endpoints([probeX,1.3+lift,.01],[probeX,2.63+lift,.01]);
  });
  return start;
}
