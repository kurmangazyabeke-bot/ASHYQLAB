import { THREE } from './kit.js';
import { robotFrame } from '../execution.js';
export function buildGridRobot(k,c){
  k.plate([0,0,0],[7,.16,4]);const grid=k.instances(new THREE.BoxGeometry(.95,.04,.95),420,'white','robot-grid'),dummy=new THREE.Object3D(),color=new THREE.Color();
  const robot=k.group('grid-robot');k.box([.5,.22,.35],[0,.22,0],'blue',robot);k.box([.22,.17,.3],[.16,.38,0],'white',robot);k.ball(.045,[.28,.4,.1],'navy',robot);k.ball(.045,[.28,.4,-.1],'navy',robot);
  for(const x of[-.16,.16])for(const z of[-.21,.21]){const wheel=k.cyl(.09,.07,[x,.12,z],'navy',robot);wheel.rotation.x=Math.PI/2;}
  k.pick(robot,'m','Steps per row');k.knob([-2.5,.3,1.5],'n','Rows');
  const caption=k.text('robot',[0,3.2,0],.2),counts=k.text('0',[0,2.6,0],.19);
  return(p,v,t)=>{const cell=Math.min(5/(p.m+1),2.5/p.n),frame=robotFrame(p,t);grid.count=(p.m+1)*p.n;
    for(let i=0;i<grid.count;i++){const col=i%(p.m+1),row=Math.floor(i/(p.m+1));dummy.position.set((col-p.m/2)*cell,.21,(row-(p.n-1)/2)*cell);dummy.scale.set(cell,1,cell);dummy.updateMatrix();grid.setMatrixAt(i,dummy.matrix);color.set(row%2?'#d9e6f8':'#edf2f8');grid.setColorAt(i,color);}
    grid.instanceMatrix.needsUpdate=true;grid.instanceColor.needsUpdate=true;grid.computeBoundingBox();grid.computeBoundingSphere();robot.position.set((frame.x-p.m/2)*cell,.24,(frame.z-(p.n-1)/2)*cell);robot.rotation.y=frame.angle;robot.scale.setScalar(Math.min(1,cell/.45));robot.userData.execution=frame;k.root.userData.observation={body:frame.body,commands:frame.commands,total:frame.total,column:frame.x,row:frame.z,done:frame.done};
    caption.userData.setText?.(({kk:'Торкөзді робот',ru:'Робот на сетке',en:'Grid robot'}[c.lang]));counts.userData.setText?.(`body: ${frame.body}/${p.n*p.m} · commands: ${frame.commands}/${frame.total}`);};
}
