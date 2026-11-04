import { THREE,clamp } from './kit.js';
import { loopFrame,searchFrame,sortingFrame } from '../execution.js';
import { text } from '../i18n.js';
import { buildGridRobot } from './grid-robot.js';
export const digitalBuilders={
 binary(k,c){
  k.plate([0,0,0],[7,.16,3.5]);const bits=[];for(let i=0;i<8;i++){const x=(i-3.5)*.65;k.box([.55,.13,.9],[x,.3,0],'navy');const lever=k.pick(k.rod([x,.4,0],[x,.7,.25],.055,'metal'),'n','Bit '+(7-i),{toggleBit:7-i});const led=k.ball(.105,[x,.5,-.2],'cyan');k.text(2**(7-i),[x,.9,-.3],.12);bits.push({lever,led,x});}k.text('8-bit register · 0 … 255',[0,2.5,0],.23);return(p)=>bits.forEach(({lever,led,x},i)=>{const on=p.n>>(7-i)&1;lever.userData.endpoints([x,.4,0],[x,.65,on?-.2:.25]);led.material=on?k.mats.cyan:k.mats.navy;led.scale.setScalar(p.b===7-i?1.35:1);});
 },
 logic(k,c){
  k.plate();const inputs=[];for(let i=0;i<2;i++){const g=k.pick(k.gear([-2,1+i*.9,0],.2),'ab'[i],'Input '+'AB'[i],{toggle:true});inputs.push(g);}const gates=[];for(let i=0;i<3;i++){const x=.8,y=.6+i*.8;k.box([1.1,.5,.6],[x,y,0],['blue','purple','rose'][i]);k.text(['AND','OR','XOR'][i],[x,y+.05,.33],.13,'#fff');const output=k.ball(.12,[2,y,0],'cyan');gates.push(output);for(let j=0;j<2;j++)k.tube([[-1.8,1+j*.9,0],[-.7,1+j*.9,(i-1)*.2],[-.5,y,0],[.25,y,0]],.018,j?'rose':'blue');k.rod([1.35,y,0],[1.9,y,0],.023,'metal');}return(p,v)=>{inputs.forEach((g,i)=>g.rotation.z=p['ab'[i]]?Math.PI/2:0);gates.forEach((m,i)=>m.material=v[i]?k.mats.cyan:k.mats.navy);};
 },
 pixels(k,c){
  k.plate([0,0,0],[7,.16,3.5]);const pixels=k.pick(k.instances(new THREE.BoxGeometry(.038,.038,.04),4096,'white','raster-pixels'),'w','Image width'),dummy=new THREE.Object3D(),color=new THREE.Color();
  const label=k.text('32 × 32 px',[0,2.9,0],.2);let signature='';
  return(p)=>{if(signature===p.w+':'+p.b)return;signature=p.w+':'+p.b;pixels.count=p.w*32;
    for(let i=0;i<pixels.count;i++){dummy.position.set(((i%p.w)-(p.w-1)/2)*.04,.65+(31-Math.floor(i/p.w))*.04,0);dummy.updateMatrix();pixels.setMatrixAt(i,dummy.matrix);const level=Math.round(i/(pixels.count-1)*(2**p.b-1));color.setHSL(level/(2**p.b-1)*.78,.75,.45+level/(2**p.b-1)*.2);pixels.setColorAt(i,color);}
    pixels.instanceMatrix.needsUpdate=true;pixels.instanceColor.needsUpdate=true;pixels.computeBoundingBox();pixels.computeBoundingSphere();pixels.userData.logicalPixels=pixels.count;pixels.userData.colors=2**p.b;k.root.userData.observation={width:p.w,height:32,pixels:pixels.count,colors:2**p.b};label.userData.setText?.(`${p.w} × 32 px · ${2**p.b} `+text({kk:'түс',ru:'цветов',en:'colors'},c.lang));};
 },
 algorithm(k,c){
  if(c.lab.id==='informatics-6-5')return buildGridRobot(k,c);
  k.plate([0,0,0],[7,.16,4]);const tiles=k.pick(k.instances(new THREE.BoxGeometry(.9,.12,.9),400,'white','loop-operations'),'m','Inner loop'),dummy=new THREE.Object3D(),color=new THREE.Color();
  const cursor=k.pick(k.box([.16,.4,.16],[0,.6,0],'rose'),'n','Outer loop'),label=k.text('i=0 · j=0',[0,2.7,0],.2);k.text('for i → for j → execute',[0,3.3,0],.2);
  return(p,v,t)=>{const f=loopFrame(p,t),cell=Math.min(5.2/p.m,2.7/p.n);tiles.count=f.total;
    for(let i=0;i<f.total;i++){dummy.position.set((i%p.m-(p.m-1)/2)*cell,.3,(Math.floor(i/p.m)-(p.n-1)/2)*cell);dummy.scale.set(cell,1,cell);dummy.updateMatrix();tiles.setMatrixAt(i,dummy.matrix);color.set(i<f.completed?'#f5b753':'#487aff');tiles.setColorAt(i,color);}
    tiles.instanceMatrix.needsUpdate=true;tiles.instanceColor.needsUpdate=true;tiles.computeBoundingBox();tiles.computeBoundingSphere();tiles.userData.completed=f.completed;k.root.userData.observation={completed:f.completed,total:f.total,row:f.row+1,column:f.column+1,done:f.done};cursor.position.set((f.column-(p.m-1)/2)*cell,.6,(f.row-(p.n-1)/2)*cell);cursor.visible=!f.done;label.userData.setText?.(`i=${f.row+1}/${p.n} · j=${f.column+1}/${p.m} · ${f.completed}/${f.total}`);};
 },
 search(k,c){
  k.plate([0,0,0],[7,.16,4]);const labels=[],cells=Array.from({length:128},(_,i)=>{labels.push(k.text(i+1,[0,0,0],.085));return k.box([.3,.22,.14],[0,0,0],'blue');});
  const probe=k.pick(k.ball(.07,[0,0,.2],'rose'),'p','Target position'),linear=k.ball(.05,[0,0,.25],'cyan'),caption=k.text('L: 0 · B: 0',[0,3.8,0],.19);k.text('1 … n',[0,.2,1],.14);
  return(p,v,t)=>{const f=searchFrame(p,t),columns=Math.min(16,p.n),rows=Math.ceil(p.n/columns),pos=i=>[(i%columns-(columns-1)/2)*.36,.65+(rows-1-Math.floor(i/columns))*.31,0];
    cells.forEach((cell,i)=>{cell.visible=i<p.n;labels[i].visible=i<p.n;labels[i].userData.available=i<p.n;if(i>=p.n)return;cell.position.set(...pos(i));labels[i].position.set(...pos(i));labels[i].position.z=.1;cell.material=i===f.target?k.mats.gold:i<f.binary.lo||i>f.binary.hi?k.mats.metal:k.mats.blue;});
    probe.position.set(...pos(f.binary.mid));probe.position.z=.25;linear.position.set(...pos(f.linearIndex));linear.position.z=.32;probe.visible=f.binaryCount>0;linear.visible=f.linearCount>0;k.root.userData.observation={target:f.target,linearCount:f.linearCount,binaryCount:f.binaryCount,lo:f.binary.lo,hi:f.binary.hi,mid:f.binary.mid};caption.userData.setText?.(`L: ${f.linearCount}/${f.target+1} · B: ${f.binaryCount}/${f.trace.length} · target=${f.target+1}`);};
 },
 network(k,c){
  k.plate([0,0,0],[7,.16,4]);const nodes=[[-2,1,0],[0,1,-.8],[2,1,0]],links=[];
  for(let i=0;i<3;i++){const node=k.box([.8,.6,.65],nodes[i],'navy');if(i===0)k.pick(node,'s','File size');for(let j=0;j<4;j++)k.ball(.025,[nodes[i][0]-.25+j*.16,.95,nodes[i][2]+.34],j%2?'green':'cyan');k.text(['SOURCE','ROUTER','TARGET'][i],[nodes[i][0],1.7,nodes[i][2]],.14);}
  for(let i=0;i<2;i++)links.push(k.tube([nodes[i],[nodes[i][0]+.7,.5,nodes[i][2]+.5],[nodes[i+1][0]-.7,.5,nodes[i+1][2]+.5],nodes[i+1]],.035,'blue'));
  const packets=Array.from({length:18},()=>k.box([.17,.12,.12],[0,.6,0],'gold'));k.pick(k.gear([0,.4,1.2],.3),'r','Channel speed');k.text('t = 8 × MB / Mbit·s⁻¹',[0,3.3,0],.22);const status=k.text('0%',[0,2.7,0],.22);
  return(p,v,t)=>{const progress=clamp(t/v[0]);packets.forEach((packet,i)=>{const local=clamp(progress*18-i);packet.visible=local>0&&local<1;const route=local<.5?0:1;packet.position.copy(links[route].userData.curve.getPointAt(route?local*2-1:local*2));});k.root.userData.delivery={progress,receivedMB:p.s*progress,done:progress===1};k.root.userData.observation={receivedMB:p.s*progress,totalMB:p.s,progress,done:progress===1};status.userData.setText?.(`${(progress*100).toFixed(1)}% · ${(p.s*progress).toFixed(2)} / ${p.s} MB`);};
 },
 sorting(k,c){
  k.plate([0,0,0],[7,.16,3]);k.rod([-2.8,.3,-.4],[2.8,.3,-.4],.05);k.rod([-2.8,.3,.4],[2.8,.3,.4],.05);const columns=Array.from({length:24},()=>k.box([.2,1,.5],[0,.8,0],'blue'));const claw=k.group('sorting-claw');k.rod([-.3,0,0],[.3,0,0],.035,'metal',claw);for(const x of[-.3,.3])k.rod([x,0,0],[x,-.35,0],.035,'metal',claw);k.pick(claw,'order','Initial order',{toggle:true});k.text('compare → swap → advance',[0,3.5,0],.22);return(p,v,t)=>{const f=sortingFrame(p,t),nums=f.values,index=f.index,steps=Math.floor(t/.08+1e-8);columns.forEach((m,i)=>{m.visible=i<p.n;if(i>=p.n)return;const h=nums[i]/p.n*2.1;m.scale.set(20/p.n,Math.max(.01,h),1);m.position.set(-2.5+(i+.5)/p.n*5,.4+h/2,0);m.material=i===index||i===index+1?k.mats.gold:k.mats.blue;});claw.userData.execution={values:nums,done:steps>=v[0]};k.root.userData.observation={comparisons:f.comparisons,swaps:f.swaps,done:f.done};claw.position.set(index<0?2.6:-2.5+(index+1)/p.n*5,3,0);};
 }
};
