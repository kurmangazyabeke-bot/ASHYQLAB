import * as THREE from '../../../../assets/vendor/three/three.module.min.js';
import { sceneLabel } from '../i18n.js';
export { THREE };
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const palette={navy:'#18243c',white:'#edf2f8',metal:'#9bafc6',blue:'#487aff',cyan:'#29c5d0',rose:'#eb4d79',gold:'#f5b753',green:'#4fc79b',purple:'#9b7cf0',dark:'#27364e'};
export function kit(root=new THREE.Group(),options={}){
  const geometries=new Set(),materials=new Set(),textures=new Set(),updates=[],picks=[],labels=[];
  const matCache=new Map();
  function material(color,extra={}){const key=JSON.stringify([color,extra]);if(matCache.has(key))return matCache.get(key);const m=new THREE.MeshStandardMaterial({color,roughness:.36,metalness:.18,...extra});materials.add(m);matCache.set(key,m);return m;}
  const mats=Object.fromEntries(Object.entries(palette).map(([k,c])=>[k,material(c,{metalness:k==='metal'?.8:.15,roughness:k==='metal'?.24:.38})]));
  mats.glass=material('#abd4f2',{transparent:true,opacity:.19,roughness:.1,metalness:.1,depthWrite:false,side:THREE.DoubleSide});
  const v=a=>new THREE.Vector3(...a);
  function group(name='',parent=root){const g=new THREE.Group();g.name=name;parent.add(g);return g;}
  function mesh(geometry,mat=mats.white,pos=[0,0,0],parent=root,name=''){geometries.add(geometry);const m=new THREE.Mesh(geometry,typeof mat==='string'?(mats[mat]||material(mat)):mat);m.position.set(...pos);m.name=name;m.castShadow=!m.material.transparent;m.receiveShadow=true;parent.add(m);return m;}
  function replaceGeometry(object,geometry){geometries.delete(object.geometry);object.geometry.dispose();object.geometry=geometry;geometries.add(geometry);}
  function instances(geometry,count,mat='white',name='instances'){
    geometries.add(geometry);const object=new THREE.InstancedMesh(geometry,typeof mat==='string'?mats[mat]:mat,count);object.name=name;object.castShadow=true;object.receiveShadow=true;root.add(object);return object;
  }
  const box=(size,pos,mat='white',parent=root,name='')=>mesh(new THREE.BoxGeometry(...size),mat,pos,parent,name);
  const ball=(r,pos,mat='blue',parent=root,name='')=>mesh(new THREE.SphereGeometry(r,20,12),mat,pos,parent,name);
  const cyl=(r,h,pos,mat='metal',parent=root,rt=r)=>mesh(new THREE.CylinderGeometry(rt,r,h,32),mat,pos,parent);
  function rod(a,b,r=.035,mat='metal',parent=root){const m=cyl(r,1,[0,0,0],mat,parent);m.userData.endpoints=(from,to)=>{const d=v(to).sub(v(from)),length=d.length();m.scale.y=Math.max(.001,length);m.position.copy(v(from).add(v(to)).multiplyScalar(.5));if(length>1e-8)m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());};m.userData.endpoints(a,b);return m;}
  function tube(points,r=.025,mat='blue',parent=root,closed=false){const curve=new THREE.CatmullRomCurve3(points.map(v),closed);const m=mesh(new THREE.TubeGeometry(curve,Math.max(16,points.length*5),r,8,closed),mat,[0,0,0],parent);m.userData.curve=curve;return m;}
  function ring(r,t,pos,mat='metal',parent=root,axis='y'){const m=mesh(new THREE.TorusGeometry(r,t,8,48),mat,pos,parent);if(axis==='y')m.rotation.x=Math.PI/2;if(axis==='x')m.rotation.y=Math.PI/2;return m;}
  function text(value,pos,size=.17,color,parent=root){
    if(options.labels===false||typeof document==='undefined')return group('label',parent);
    const c=document.createElement('canvas');c.height=128;const ctx=c.getContext('2d');
    let texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
    // Camera-facing annotations stay legible on oblique instrument panels.
    const mat=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false});materials.add(mat);
    const s=new THREE.Sprite(mat);s.renderOrder=3;s.position.set(...pos);
    let inkUsed='';
    s.userData.setText=next=>{
      // Annotations follow the page theme because the stage behind them does.
      const ink=color||options.labelColor||(document.documentElement?.dataset?.theme==='dark'?'#dce8ff':'#314768');
      next=String(next);if(s.name===next&&inkUsed===ink)return;s.name=next;inkUsed=ink;
      if(options.literal!==true)next=sceneLabel(next,options.lang);
      ctx.font='600 64px Segoe UI,Arial';const width=clamp(Math.ceil((ctx.measureText(next).width+48)/64)*64,192,1536);
      if(c.width!==width){
        textures.delete(texture);texture.dispose();c.width=width;
        texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);mat.map=texture;
      }else ctx.clearRect(0,0,c.width,128);
      ctx.font='600 64px Segoe UI,Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      if(!color&&ink!=='#314768'){
        ctx.strokeStyle='#081c2de6';ctx.lineWidth=8;ctx.lineJoin='round';
        ctx.strokeText(next,c.width/2,64,c.width-28);
      }
      ctx.fillStyle=ink;ctx.fillText(next,c.width/2,64,c.width-28);
      s.scale.set(size*1.8*c.width/128,size*1.8,1);texture.needsUpdate=true;
    };
    s.userData.setText(value);parent.add(s);labels.push(s);return s;
  }
  function pick(object,key,label='',extra={}){object.traverse(child=>{if(child.isMesh)child.userData.interaction={key,label,...extra};});picks.push(object);return object;}
  function knob(pos,key,label,parent=root){const g=group('control-'+key,parent);g.position.set(...pos);cyl(.17,.09,[0,0,0],'navy',g).rotation.x=Math.PI/2;const dial=cyl(.125,.11,[0,0,.06],'metal',g);dial.rotation.x=Math.PI/2;box([.028,.09,.018],[0,.05,.13],'cyan',g);pick(g,key,label);return g;}
  function vessel(pos,r=.65,h=1.5,fill=.55,color='cyan',parent=root){const g=group('vessel',parent);g.position.set(...pos);mesh(new THREE.CylinderGeometry(r,r,h,40,1,true),mats.glass,[0,h/2,0],g);ring(r,.018,[0,h,0],'metal',g);ring(r,.018,[0,.02,0],'metal',g);cyl(r,.035,[0,.02,0],'glass',g);const liquid=cyl(r*.94,Math.max(.01,h*fill),[0,h*fill/2+.035,0],material(palette[color]||color,{transparent:true,opacity:.66,roughness:.18,metalness:.02}),g);for(let i=1;i<6;i++){rod([r*.83,i*h/6,r*.57],[r*.97,i*h/6,r*.57],.009,'navy',g);if(i%2===0)text(i*10,[r*.77,i*h/6,r*.7],.085,'#354b68',g);}return {group:g,liquid,set:f=>{const height=Math.max(.01,h*clamp(f));liquid.scale.y=height/Math.max(.01,h*fill);liquid.position.y=height/2+.035;}};}
  function plate(pos=[0,0,0],size=[6,.16,3.6],parent=root){const base=box(size,pos,'white',parent);for(const x of [-1,1])for(const z of [-1,1]){const px=pos[0]+x*(size[0]/2-.2),pz=pos[2]+z*(size[2]/2-.2);cyl(.1,.09,[px,pos[1]-.1,pz],'navy',parent);cyl(.045,.015,[px,pos[1]+size[1]/2+.008,pz],'metal',parent);box([.05,.005,.009],[px,pos[1]+size[1]/2+.018,pz],'navy',parent);}box([size[0]-.15,.035,.045],[pos[0],pos[1]+.02,pos[2]+size[2]/2+.005],'metal',parent);return base;}
  function stand(x=-2,h=3,z=0,parent=root){box([.8,.14,.65],[x,.05,z],'navy',parent);rod([x,.1,z],[x,h,z],.055,'metal',parent);return rod([x,h,z],[x+1.25,h,z],.045,'metal',parent);}
  function instrument(pos,title,key,label,parent=root){const g=group(title,parent);g.position.set(...pos);box([1.1,.7,.65],[0,.35,0],'navy',g);box([.8,.3,.02],[0,.47,.336],'dark',g);text(title,[0,.48,.36],.12,'#9ee5e9',g);if(key)knob([.27,.17,.37],key,label,g);return g;}
  function arrow(a,b,color='rose',parent=root){const d=v(b).sub(v(a)),len=d.length();if(len<.00001)return group('',parent);const g=group('vector',parent);rod(a,b,.024,color,g);const head=mesh(new THREE.ConeGeometry(.09,.23,16),color,b,g);head.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return g;}
  function spring(a,b,r=.22,turns=12,parent=root){const d=v(b).sub(v(a)),len=d.length();const pts=Array.from({length:turns*12+1},(_,i)=>[Math.cos(i/12*Math.PI*2)*r,i/(turns*12)*len,Math.sin(i/12*Math.PI*2)*r]);const m=tube(pts,.025,'metal',parent);m.position.set(...a);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;}
  function gear(pos,r=.4,teeth=12,parent=root){const g=group('gear',parent);g.position.set(...pos);cyl(r,.12,[0,0,0],'metal',g).rotation.x=Math.PI/2;for(let i=0;i<teeth;i++){const a=i/teeth*Math.PI*2;const tooth=box([.14,.18,.14],[Math.sin(a)*r,Math.cos(a)*r,0],'metal',g);tooth.rotation.z=-a;}cyl(.11,.17,[0,0,0],'navy',g).rotation.x=Math.PI/2;return g;}
  function dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.clear();}
  return {root,mats,geometries,material,mesh,instances,replaceGeometry,group,box,ball,cyl,rod,tube,ring,text,pick,knob,vessel,plate,stand,instrument,arrow,spring,gear,updates,picks,labels,dispose};
}
