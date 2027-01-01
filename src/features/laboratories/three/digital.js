import { THREE,clamp } from './kit.js';
import { loopFrame,searchFrame,sortingFrame } from '../execution.js';
import { text } from '../i18n.js';
import { gate,inputSwitch } from './distinct.js';
import { BENCH } from './room.js';
import { buildGridRobot } from './grid-robot.js';
export const digitalBuilders={
 binary(k,c){
  k.plate([0,0,0],[7,.16,3.5]);const bits=[];for(let i=0;i<8;i++){const x=(i-3.5)*.65;k.box([.55,.13,.9],[x,.3,0],'navy');const lever=k.pick(k.rod([x,.4,0],[x,.7,.25],.055,'metal'),'n','Bit '+(7-i),{toggleBit:7-i});const led=k.ball(.105,[x,.5,-.2],'cyan');k.text(2**(7-i),[x,.9,-.3],.12);bits.push({lever,led,x});}k.text('8-bit register · 0 … 255',[0,2.5,0],.23);return(p)=>bits.forEach(({lever,led,x},i)=>{const on=p.n>>(7-i)&1;lever.userData.endpoints([x,.4,0],[x,.65,on?-.2:.25]);led.material=on?k.mats.cyan:k.mats.navy;led.scale.setScalar(p.b===7-i?1.35:1);});
 },
 logic(k,c){
  k.plate();const inputs=['a','b'].map((key,i)=>inputSwitch(k,[-2,1+i*.9,0],key));const gates=[];for(let i=0;i<3;i++){const x=.8,y=.6+i*.8;gate(k,[x,y,0],['AND','OR','XOR'][i],['blue','purple','rose'][i]);const output=k.ball(.12,[2,y,0],'cyan');gates.push(output);for(let j=0;j<2;j++)k.tube([[-1.8,1+j*.9,0],[-.7,1+j*.9,(i-1)*.2],[-.5,y,0],[.25,y,0]],.018,j?'rose':'blue');k.rod([1.35,y,0],[1.9,y,0],.023,'metal');}return(p,v)=>{inputs.forEach((update,i)=>update(p['ab'[i]]));gates.forEach((m,i)=>m.material=v[i]?k.mats.cyan:k.mats.navy);};
 },
 pixels(k,c){
  k.plate([0,0,0],[7,.16,3.5]);const pixels=k.pick(k.instances(new THREE.BoxGeometry(.038,.038,.04),4096,'white','raster-pixels'),'w','Image width'),dummy=new THREE.Object3D(),color=new THREE.Color();
  k.box([2.86,1.62,.1],[0,1.27,-.09],'navy');k.box([2.68,1.4,.02],[0,1.27,-.035],'screen');k.box([.3,.5,.08],[0,.36,-.16],'steel');k.box([1.1,.05,.7],[0,BENCH+.03,-.1],'steel');k.ball(.018,[1.3,.5,-.03],'green');
  k.box([1.7,.05,.55],[-.1,BENCH+.03,1.05],'dark');for(let row=0;row<4;row++)for(let i=0;i<13;i++)k.box([.1,.03,.09],[-.84+i*.123,BENCH+.065,.87+row*.12],'white');
  const label=k.text('32 × 32 px',[0,2.9,0],.2);let signature='';
  return(p)=>{if(signature===p.w+':'+p.b)return;signature=p.w+':'+p.b;pixels.count=p.w*32;
    for(let i=0;i<pixels.count;i++){dummy.position.set(((i%p.w)-(p.w-1)/2)*.04,.65+(31-Math.floor(i/p.w))*.04,0);dummy.updateMatrix();pixels.setMatrixAt(i,dummy.matrix);const level=Math.round(i/(pixels.count-1)*(2**p.b-1));color.setHSL(level/(2**p.b-1)*.78,.75,.45+level/(2**p.b-1)*.2);pixels.setColorAt(i,color);}
    pixels.instanceMatrix.needsUpdate=true;pixels.instanceColor.needsUpdate=true;pixels.computeBoundingBox();pixels.computeBoundingSphere();pixels.userData.logicalPixels=pixels.count;pixels.userData.colors=2**p.b;k.root.userData.observation={width:p.w,height:32,pixels:pixels.count,colors:2**p.b};label.userData.setText?.(`${p.w} × 32 px · ${2**p.b} `+text({kk:'түс',ru:'цветов',en:'colors'},c.lang));};
 },
 algorithm(k,c){
  if(c.lab.id==='informatics-6-5')return buildGridRobot(k,c);
  k.plate([0,0,0],[7,.16,4]);const tiles=k.pick(k.instances(new THREE.BoxGeometry(.9,.12,.9),400,'white','loop-operations'),'m','Inner loop'),dummy=new THREE.Object3D(),color=new THREE.Color();
  const tray=k.box([1,.1,1],[0,.16,0],'darkWood');const cursor=k.pick(k.box([.16,.4,.16],[0,.6,0],'rose'),'n','Outer loop'),label=k.text('i=0 · j=0',[0,2.7,0],.2);k.text('for i → for j → execute',[0,3.3,0],.2);
  return(p,v,t)=>{const f=loopFrame(p,t),cell=Math.min(5.2/p.m,2.7/p.n);tiles.count=f.total;tray.scale.set(p.m*cell+.24,1,p.n*cell+.24);
    for(let i=0;i<f.total;i++){dummy.position.set((i%p.m-(p.m-1)/2)*cell,.3,(Math.floor(i/p.m)-(p.n-1)/2)*cell);dummy.scale.set(cell,1,cell);dummy.updateMatrix();tiles.setMatrixAt(i,dummy.matrix);color.set(i<f.completed?'#f5b753':'#487aff');tiles.setColorAt(i,color);}
    tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.computeBoundingBox();tiles.computeBoundingSphere();tiles.userData.completed=f.completed;k.root.userData.observation={completed:f.completed,total:f.total,row:f.row+1,column:f.column+1,done:f.done};cursor.position.set((f.column-(p.m-1)/2)*cell,.6,(f.row-(p.n-1)/2)*cell);cursor.visible=!f.done;label.userData.setText?.(`i=${f.row+1}/${p.n} · j=${f.column+1}/${p.m} · ${f.completed}/${f.total}`);};
 },
 search(k,c){
  k.plate([0,0,0],[7,.16,4]);const labels=[],cells=Array.from({length:128},(_,i)=>{labels.push(k.text(i+1,[0,0,0],.085));return k.box([.3,.22,.14],[0,0,0],'blue');});
  const cabinet=k.box([1,1,.3],[0,1,-.1],'darkWood');const probe=k.pick(k.ball(.07,[0,0,.2],'rose'),'p','Target position'),linear=k.ball(.05,[0,0,.25],'cyan'),caption=k.text('L: 0 · B: 0',[0,3.8,0],.19);k.text('1 … n',[0,.2,1],.14);
  return(p,v,t)=>{const f=searchFrame(p,t),columns=Math.min(16,p.n),rows=Math.ceil(p.n/columns),pos=i=>[(i%columns-(columns-1)/2)*.36,.34+(rows-1-Math.floor(i/columns))*.31,0];cabinet.scale.set(columns*.36+.14,rows*.31+.16,1);cabinet.position.y=BENCH+(rows*.31+.16)/2+.02;
    cells.forEach((cell,i)=>{cell.visible=i<p.n;labels[i].visible=i<p.n;labels[i].userData.available=i<p.n;if(i>=p.n)return;cell.position.set(...pos(i));labels[i].position.set(...pos(i));labels[i].position.z=.1;cell.material=i===f.target?k.mats.gold:i<f.binary.lo||i>f.binary.hi?k.mats.metal:k.mats.blue;});
    probe.position.set(...pos(f.binary.mid));probe.position.z=.25;linear.position.set(...pos(f.linearIndex));linear.position.z=.32;probe.visible=f.binaryCount>0;linear.visible=f.linearCount>0;k.root.userData.observation={target:f.target,linearCount:f.linearCount,binaryCount:f.binaryCount,lo:f.binary.lo,hi:f.binary.hi,mid:f.binary.mid};caption.userData.setText?.(`L: ${f.linearCount}/${f.target+1} · B: ${f.binaryCount}/${f.trace.length} · target=${f.target+1}`);};
 },
 network(k,c){
  k.plate([0,0,0],[7,.16,4]);const nodes=[[-2,.28,0],[0,.28,-.8],[2,.45,0]],links=[];
  const laptop=k.group('laptop');laptop.position.set(-2,BENCH,0);k.box([1.25,.06,.85],[0,.04,.1],'steel',laptop);k.box([1.05,.012,.42],[0,.075,.02],'dark',laptop);const lid=k.group('lid',laptop);lid.position.set(0,.07,-.32);lid.rotation.x=-.28;k.box([1.25,.82,.045],[0,.41,0],'steel',lid);k.box([1.14,.7,.012],[0,.42,.028],'screen',lid);k.print('ASHYQLAB',[0,.42,.037],[.8,.16],lid,{color:'#7dc8ff',glow:true});k.pick(laptop,'s','File size');
  k.box([1.1,.16,.62],[0,BENCH+.12,-.8],'navy');for(const x of[-.42,.42])k.rod([x,.3,-1.02],[x*1.15,1.15,-1.1],.03,'dark');
  k.box([.72,1.5,.9],[2,BENCH+.77,0],'navy');for(let i=0;i<5;i++){k.box([.6,.18,.02],[2,.45+i*.23,.455],'dark');k.ball(.018,[2.22,.45+i*.23,.47],i%2?'cyan':'green');}
  for(let i=0;i<3;i++){if(i===1)for(let j=0;j<4;j++)k.ball(.022,[-.25+j*.16,.22,-.48],j%2?'green':'cyan');k.text(['SOURCE','ROUTER','TARGET'][i],[nodes[i][0],[1.25,1.45,1.9][i],nodes[i][2]],.11);}
  for(let i=0;i<2;i++)links.push(k.tube([nodes[i],[nodes[i][0]+.7,.2,nodes[i][2]+.6],[nodes[i+1][0]-.7,.2,nodes[i+1][2]+.6],nodes[i+1]],.035,'blue'));
  const packets=Array.from({length:18},()=>k.box([.17,.12,.12],[0,.6,0],'gold'));k.knob([0,.36,1.3],'r','Channel speed');k.text('t = 8 × MB / Mbit·s⁻¹',[0,3.3,0],.22);const status=k.text('0%',[0,2.7,0],.22);
  return(p,v,t)=>{const progress=clamp(t/v[0]);packets.forEach((packet,i)=>{const local=clamp(progress*18-i);packet.visible=local>0&&local<1;const route=local<.5?0:1;packet.position.copy(links[route].userData.curve.getPointAt(route?local*2-1:local*2));});k.root.userData.delivery={progress,receivedMB:p.s*progress,done:progress===1};k.root.userData.observation={receivedMB:p.s*progress,totalMB:p.s,progress,done:progress===1};status.userData.setText?.(`${(progress*100).toFixed(1)}% · ${(p.s*progress).toFixed(2)} / ${p.s} MB`);};
 },
 sorting(k,c){
  k.plate([0,0,0],[7,.16,3]);k.box([5.5,.2,.95],[0,BENCH+.1,0],'darkWood');for(const x of[-2.85,2.85])k.rod([x,.1,-.55],[x,3.05,-.55],.04);k.rod([-2.85,3.05,-.55],[2.85,3.05,-.55],.035);const columns=Array.from({length:24},()=>k.box([.2,1,.5],[0,.8,0],'wood'));const claw=k.group('sorting-claw');k.rod([-.3,0,0],[.3,0,0],.035,'metal',claw);for(const x of[-.3,.3])k.rod([x,0,0],[x,-.35,0],.035,'metal',claw);k.pick(claw,'order','Initial order',{toggle:true});k.text('compare → swap → advance',[0,3.5,0],.22);return(p,v,t)=>{const f=sortingFrame(p,t),nums=f.values,index=f.index,steps=Math.floor(t/.08+1e-8);columns.forEach((m,i)=>{m.visible=i<p.n;if(i>=p.n)return;const h=nums[i]/p.n*2.1;m.scale.set(20/p.n,Math.max(.01,h),1);m.position.set(-2.5+(i+.5)/p.n*5,.29+h/2,0);m.material=i===index||i===index+1?k.mats.blue:k.mats.wood;});claw.userData.execution={values:nums,done:steps>=v[0]};k.root.userData.observation={comparisons:f.comparisons,swaps:f.swaps,done:f.done};claw.position.set(index<0?2.6:-2.5+(index+1)/p.n*5,3,0);};
 }
};
