import { clamp } from './kit.js';
import { animalCell } from './specimens.js';
import { BENCH } from './room.js';
import { gridBoard } from './mathematics.js';
export function gate(k,pos,label,color='blue'){
  const g=k.group(label);g.position.set(...pos);
  k.rod([pos[0],.18,pos[2]-.18],[pos[0],pos[1]-.25,pos[2]-.18],.045,'metal');
  k.box([1.02,.57,.08],[0,0,-.24],'green',g);k.box([.78,.43,.45],[0,0,0],'navy',g);k.box([.65,.04,.015],[0,.14,.235],color,g);
  for(const side of [-1,1])for(let i=0;i<4;i++)k.box([.14,.026,.09],[side*.45,-.15+i*.1,-.03],'gold',g);
  k.text(label,[0,0,.26],.13,'#fff',g);return g;
}
export function inputSwitch(k,pos,key){
  const g=k.group('input-switch-'+key);g.position.set(...pos);k.rod([pos[0],.2,-.18],[pos[0],pos[1],-.18],.035,'metal');
  k.box([.46,.48,.3],[0,0,0],'navy',g);const lever=k.group('toggle-lever',g);lever.position.z=.18;k.rod([0,-.09,0],[0,.12,.08],.03,'metal',lever);k.ball(.065,[0,.14,.09],'white',lever);
  const led=k.ball(.035,[.16,.15,.17],'rose',g);k.text(key.toUpperCase(),[-.36,0,.1],.14,'#314768',g);
  k.pick(g,key,'Input '+key.toUpperCase(),{toggle:true});
  return value=>{lever.rotation.x=value?-.55:.55;led.material=value?k.mats.green:k.mats.rose;};
}
export const distinctBuilders={
  halfadder(k,c){
    k.plate();const inputs=['a','b'].map((key,i)=>inputSwitch(k,[-2,1+i*.95,0],key));
    gate(k,[.1,1.8,0],'XOR');gate(k,[.1,.8,0],'AND','purple');
    for(let input=0;input<2;input++)for(const y of[.8,1.8])k.tube([[-1.8,1+input*.95,0],[-.7,1+input*.95,.25-input*.5],[-.55,y,.25-input*.5],[-.35,y,0]],.022,input?'rose':'blue');
    const sum=k.ball(.15,[1.5,1.8,0],'navy'),carry=k.ball(.15,[1.5,.8,0],'navy');k.rod([.55,1.8,0],[1.35,1.8,0],.025);k.rod([.55,.8,0],[1.35,.8,0],.025);
    k.text('S',[1.6,2.12,.2],.2);k.text('C',[1.6,1.12,.2],.2);const display=k.text('0 0',[.3,3.05,0],.34);k.text('C S',[.3,3.6,0],.16);
    return(p,v)=>{inputs.forEach((update,i)=>update(p['ab'[i]]));sum.material=v[0]?k.mats.green:k.mats.navy;carry.material=v[1]?k.mats.gold:k.mats.navy;display.userData.setText?.(v[1]+' '+v[0]);};
  },
  booleanExpression(k,c){
    k.plate();const switches=['a','b','c'].map((key,i)=>inputSwitch(k,[-2,2.6-i*.9,0],key));
    gate(k,[-.4,2.1,0],'AND');gate(k,[-.4,.8,0],'NOT','purple');gate(k,[1.1,1.5,0],'OR','rose');
    for(const [from,to,color]of[[[-1.8,2.6,0],[-.82,2.1,-.12],'blue'],[[-1.8,1.7,0],[-.82,2.1,.12],'rose'],[[-1.8,.8,0],[-.82,.8,0],'gold'],[[.03,2.1,0],[.68,1.65,0],'blue'],[[.03,.8,0],[.68,1.35,0],'purple']])k.rod(from,to,.024,color);
    const lights=[[.1,2.1,.3],[.1,.8,.3],[2.3,1.5,0]].map(pos=>k.ball(.1,pos,'navy'));k.rod([1.52,1.5,0],[2.2,1.5,0],.025);k.text('F = (A ∧ B) ∨ ¬C',[0,3.55,0],.24);
    return(p,v)=>{switches.forEach((update,i)=>update(p['abc'[i]]));lights.forEach((light,i)=>light.material=v[i]?k.mats.green:k.mats.navy);};
  },
  osmoticPair(k,c){
    k.plate([0,0,0],[7,.16,3.8]);const cells=[],labels=[];
    for(let i=0;i<2;i++){
      const x=i?1.45:-1.45,chamber=k.vessel([x,.2,0],1.06,2.4,.75,i?'blue':'green');chamber.liquid.material.opacity=.1;
      const cell=k.pick(animalCell(k,[x,1.4,0],.8,i?'#a5baf0':'#9bd6bc').group,i?'e':'i',i?'Outside concentration':'Inside concentration');cells.push(cell);
      labels.push(k.text(i?'B · 100%':'A · 100%',[x,2.95,0],.2));
    }
    k.box([4.4,.06,.8],[0,BENCH+.04,1.65],'white');k.scale([0,BENCH+.075,1.93],[4,.18],{from:0,to:20,major:5,minor:5,unit:' cm',vertical:false,rotate:[-Math.PI/2,0,0]});const strips=[-1.45,1.45].map(x=>k.box([1.1,.26,.3],[x,.24,1.55],k.material('#ecd58c',{roughness:.75,metalness:0})));k.text('VA + VB = 200%',[0,3.6,0],.23);
    return(p,v)=>{cells.forEach((cell,i)=>{cell.scale.setScalar(Math.cbrt(v[i]/100));strips[i].scale.setScalar(Math.cbrt(v[i]/100));labels[i].userData.setText?.((i?'B · ':'A · ')+v[i].toFixed(1)+'%');});};
  },
  parabolaWidth(k,c){
    k.plate();const curve=Array.from({length:48},()=>k.rod([0,0,0],[0,1,0],.027,'blue'));gridBoard(k,{w:6,h:4.1,y:2.35,z:-.14,step:.7,origin:[0,.45]});
    const gauge=k.pick(k.rod([-1,2,0],[1,2,0],.055,'rose'),'y','Section height'),feet=[0,1].map(()=>k.rod([0,1,0],[0,2,0],.035,'rose'));k.knob([-1.3,.36,1.2],'a','Parabola coefficient').userData.caption?.('a');k.knob([-.5,.36,1.2],'h','Vertex position').userData.caption?.('h');k.text('width = 2√(y/a)',[0,4.5,0],.23);
    return(p,v)=>{const range=Math.sqrt(10/p.a),map=x=>[x*.35,.45+p.a*(x-p.h)**2*.35,0];curve.forEach((part,i)=>part.userData.endpoints(map(p.h-range+i/48*2*range),map(p.h-range+(i+1)/48*2*range)));const y=.45+p.y*.35,left=v[1]*.35,right=v[2]*.35;gauge.userData.endpoints([left,y,0],[right,y,0]);feet[0].userData.endpoints([left,y-.2,0],[left,y+.2,0]);feet[1].userData.endpoints([right,y-.2,0],[right,y+.2,0]);};
  },
  gradientStep(k,c){
    k.plate([0,0,0],[7,.16,4]);k.instrument([-2,.2,0],'WEIGHT','w','Weight');k.instrument([-.55,.2,0],'BIAS','b','Bias');k.instrument([.9,.2,0],'STEP','eta','Learning rate');
    k.tube([[-1.5,.35,-.42],[-1.2,.13,-.8],[.7,.13,-.8],[.9,.35,-.42]],.03,'rose');k.tube([[-.5,.35,-.42],[-.3,.13,-.65],[.5,.13,-.65],[.8,.35,-.42]],.03,'dark');k.box([1.7,.22,.95],[2.55,.19,0],'darkWood');
    const before=k.box([.4,1,.6],[2.15,.9,0],'blue'),after=k.box([.4,1,.6],[2.95,.9,0],'green');k.text('MSE',[2.55,2.5,0],.16);k.text('η · gradient step',[0,3.6,0],.23);
    const displays=[k.text('before',[2.15,.3,.6],.1),k.text('after',[2.95,.3,.6],.1)];
    return(p,v)=>{const max=Math.max(1,v[0],v[1]);[before,after].forEach((bar,i)=>{const h=Math.max(.01,v[i]/max*1.8);bar.scale.y=h;bar.position.y=.3+h/2;displays[i].userData.setText?.(v[i].toFixed(2));});after.material=v[1]<=v[0]?k.mats.green:k.mats.rose;};
  }
};
