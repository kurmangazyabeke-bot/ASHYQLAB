import { THREE } from './kit.js';

// Educational specimens are meshes all the way through, including their internal parts.
export function animalCell(k,position,radius=1,color='#8bcfba'){
  const cell=k.group('cell-specimen');cell.position.set(...position);
  const membrane=k.ball(radius,[0,0,0],k.material(color,{transparent:true,opacity:.22,depthWrite:false}),cell,'cell-membrane');
  for(const axis of ['x','y','z'])k.ring(radius,.012,[0,0,0],'green',cell,axis);
  const nucleus=k.ball(radius*.28,[-radius*.15,radius*.1,0],k.material('#ad8cdb',{transparent:true,opacity:.85}),cell);
  k.ball(radius*.085,[-radius*.13,radius*.13,radius*.2],'purple',cell);
  for(let i=0;i<8;i++){
    const a=i*2.4,x=Math.cos(a)*radius*.61,y=Math.sin(a)*radius*.59,z=Math.sin(i*4)*radius*.38;
    const mitochondrion=k.ball(radius*.14,[x,y,z],i%2?'gold':'rose',cell);mitochondrion.scale.set(1.7,.7,.8);mitochondrion.rotation.z=a;
    for(let j=-1;j<=1;j++)k.rod([x-radius*.08,y+j*radius*.035,z+radius*.1],[x+radius*.08,y+j*radius*.035,z+radius*.1],radius*.008,'white',cell);
  }
  for(let i=0;i<4;i++)k.tube([[-radius*.15,radius*.15+i*.075,radius*.35],[radius*.2,radius*.3+i*.075,radius*.38],[radius*.4,radius*.05+i*.075,radius*.3]],radius*.018,'purple',cell);
  return {group:cell,membrane,nucleus};
}

export function plantCell(k,parent){
  const cell=k.group('magnified-plant-cell',parent),width=1.7,height=1.25,depth=.5;
  k.box([width,height,depth],[0,0,0],k.material('#a7d6bb',{transparent:true,opacity:.16,depthWrite:false}),cell);
  // Thick cell wall and an inner membrane are distinct from the animal-cell membrane.
  for(const z of [-depth/2,depth/2]){
    for(const y of [-height/2,height/2])k.rod([-width/2,y,z],[width/2,y,z],.035,'green',cell);
    for(const x of [-width/2,width/2])k.rod([x,-height/2,z],[x,height/2,z],.035,'green',cell);
  }
  for(const x of [-width/2,width/2])for(const y of [-height/2,height/2])k.rod([x,y,-depth/2],[x,y,depth/2],.035,'green',cell);
  const vacuole=k.ball(.5,[.13,0,0],k.material('#8ed7e5',{transparent:true,opacity:.4,depthWrite:false}),cell);vacuole.scale.set(1,.75,.36);
  k.ball(.17,[-.56,.18,.08],'purple',cell);k.ball(.05,[-.56,.18,.23],'rose',cell);
  for(let i=0;i<10;i++){
    const angle=i/10*Math.PI*2,x=Math.cos(angle)*.69,y=Math.sin(angle)*.47;
    const chloroplast=k.ball(.09,[x,y,.12],'green',cell);chloroplast.scale.set(1.6,.8,.6);chloroplast.rotation.z=angle+Math.PI/2;
    for(let j=-1;j<=1;j++)k.rod([x-.045,y+j*.025,.175],[x+.045,y+j*.025,.175],.005,'white',cell);
  }
  return cell;
}

export function microscopeBody(k,position){
  const body=k.group('optical-microscope');body.position.set(...position);
  k.box([1.9,.2,1.5],[0,.14,0],'white',body);for(const x of [-.7,.7])for(const z of [-.5,.5])k.cyl(.1,.1,[x,0,z],'navy',body);
  k.cyl(.3,.08,[0,.3,.3],'metal',body);k.cyl(.22,.02,[0,.35,.3],'cyan',body);
  const arm=new THREE.Shape();arm.moveTo(-.75,.2);arm.lineTo(-.75,2.1);arm.bezierCurveTo(-.75,2.7,-.2,2.9,.4,2.65);arm.lineTo(.4,2.34);arm.bezierCurveTo(-.1,2.6,-.38,2.35,-.38,2.05);arm.lineTo(-.38,.2);arm.closePath();
  const cast=k.mesh(new THREE.ExtrudeGeometry(arm,{depth:.35,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,curveSegments:18}),'white',[.18,0,0],body);cast.rotation.y=-Math.PI/2;
  k.rod([0,.5,-.38],[0,1.95,-.38],.07,'metal',body);
  const stage=k.group('specimen-stage',body);stage.position.y=1.32;k.box([1.45,.1,1],[0,0,.17],'navy',stage);k.box([.9,.025,.28],[0,.07,.3],'glass',stage);k.ball(.04,[0,.1,.3],'rose',stage).scale.y=.1;
  for(const x of [-.5,.5])k.rod([x,.08,.02],[x,.08,.5],.02,'metal',stage);
  k.cyl(.2,.2,[0,1.12,.3],'metal',body);k.cyl(.14,.06,[0,.98,.3],'blue',body);
  const turret=k.group('revolving-objectives',body);turret.position.set(0,2.2,.28);k.cyl(.26,.12,[0,0,0],'navy',turret);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,x=Math.sin(a)*.22,z=Math.cos(a)*.22;
    k.rod([x,-.02,z],[x*1.3,-.43,z*1.3],.07,'metal',turret);k.cyl(.08,.075,[x*1.2,-.27,z*1.2],['blue','gold','rose','navy'][i],turret);k.cyl(.055,.055,[x*1.3,-.46,z*1.3],'navy',turret);
  }
  k.box([.8,.35,.65],[0,2.53,.1],'white',body);
  for(const side of [-1,1]){
    const a=[side*.2,2.65,.1],b=[side*.22,3.17,.46];k.rod(a,b,.11,'navy',body);k.rod([side*.22,3.1,.41],b,.14,'metal',body);
  }
  const focus=k.gear([.7,1.8,-.38],.21,20,body);focus.rotation.y=Math.PI/2;
  k.text('M—01',[0,.17,.78],.09,'#314768',body);
  return {body,stage,turret,focus};
}
