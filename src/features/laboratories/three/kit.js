import * as THREE from '../../../../assets/vendor/three/three.module.min.js';
import { sceneLabel } from '../i18n.js';
import { glassMaterial,liquidMaterial,roundedBox,textures as maps } from './materials.js';
export { THREE };
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const mix=(a,b,t)=>a+(b-a)*t;
export const palette={navy:'#2a2f37',white:'#eceae4',metal:'#c3c8cd',blue:'#2b62c4',cyan:'#37aebf',rose:'#c9364f',gold:'#dba33a',green:'#3f9a62',purple:'#7a5fc0',dark:'#15181c'};
export function kit(root=new THREE.Group(),options={}){
  const geometries=new Set(),materials=new Set(),textures=new Set(),updates=[],picks=[],labels=[];
  const matCache=new Map();
  function material(color,extra={}){const key=JSON.stringify([color,extra]);if(matCache.has(key))return matCache.get(key);const m=new THREE.MeshStandardMaterial({color,roughness:.36,metalness:.18,...extra});materials.add(m);matCache.set(key,m);return m;}
  const finish={navy:{metalness:.05,roughness:.5},white:{metalness:0,roughness:.42},metal:{metalness:1,roughness:.24},dark:{metalness:.05,roughness:.35}};
  const mats=Object.fromEntries(Object.entries(palette).map(([key,c])=>[key,material(c,finish[key]||{metalness:.02,roughness:.33})]));
  const textured=(name,extra)=>{const map=maps[name]();if(map)textures.add(map);return material('#ffffff',{map,...extra});};
  // Real materials, created on first use.
  const lazy={
    wood:()=>textured('wood',{roughness:.55,metalness:0}),darkWood:()=>textured('darkWood',{roughness:.5,metalness:0}),cork:()=>textured('cork',{roughness:.9,metalness:0}),
    iron:()=>textured('iron',{roughness:.62,metalness:.55}),brass:()=>material('#d2a751',{metalness:1,roughness:.25}),copper:()=>material('#c4723f',{metalness:1,roughness:.3}),
    steel:()=>material('#8f979e',{metalness:1,roughness:.38}),rubber:()=>material('#1b1d20',{metalness:0,roughness:.85}),thread:()=>material('#e9e2d2',{metalness:0,roughness:.9}),
    screen:()=>material('#0f1a17',{metalness:0,roughness:.18}),paper:()=>material('#fbfaf5',{metalness:0,roughness:.8}),enamel:()=>material('#3c6e8f',{metalness:.1,roughness:.4}),
  };
  for(const [key,make]of Object.entries(lazy))Object.defineProperty(mats,key,{configurable:true,enumerable:false,get(){const m=make();Object.defineProperty(mats,key,{value:m});return m;}});
  const glass=glassMaterial();materials.add(glass);mats.glass=glass;
  const own=m=>{materials.add(m);return m;};
  const liquidOf=(color,opacity)=>{const m=liquidMaterial(palette[color]||color,opacity);materials.add(m);return m;};
  const v=a=>new THREE.Vector3(...a);
  function group(name='',parent=root){const g=new THREE.Group();g.name=name;parent.add(g);return g;}
  function mesh(geometry,mat=mats.white,pos=[0,0,0],parent=root,name=''){geometries.add(geometry);const m=new THREE.Mesh(geometry,typeof mat==='string'?(mats[mat]||material(mat)):mat);m.position.set(...pos);m.name=name;m.castShadow=!m.material.transparent;m.receiveShadow=true;parent.add(m);return m;}
  function replaceGeometry(object,geometry){geometries.delete(object.geometry);object.geometry.dispose();object.geometry=geometry;geometries.add(geometry);}
  function instances(geometry,count,mat='white',name='instances'){
    geometries.add(geometry);const object=new THREE.InstancedMesh(geometry,typeof mat==='string'?(mats[mat]||material(mat)):mat,count);object.name=name;object.castShadow=true;object.receiveShadow=true;root.add(object);return object;
  }
  const box=(size,pos,mat='white',parent=root,name='')=>mesh(roundedBox(...size,Math.min(.045,Math.min(...size)*.16)),mat,pos,parent,name);
  const ball=(r,pos,mat='blue',parent=root,name='')=>mesh(new THREE.SphereGeometry(r,r<.09?14:36,r<.09?10:24),mat,pos,parent,name);
  const cyl=(r,h,pos,mat='metal',parent=root,rt=r)=>mesh(new THREE.CylinderGeometry(rt,r,h,Math.max(r,rt)<.06?14:40),mat,pos,parent);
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
    s.userData.setText=next=>{
      next=String(next);if(s.name===next)return;s.userData.touched=s.name!=='';s.name=next;
      if(options.literal!==true)next=sceneLabel(next,options.lang);
      const ink=color||options.labelColor||'#1d2a3c';
      ctx.font='600 60px Segoe UI,Arial';const width=clamp(Math.ceil((ctx.measureText(next).width+72)/64)*64,128,1536);
      if(c.width!==width){
        textures.delete(texture);texture.dispose();c.width=width;
        texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);mat.map=texture;
      }else ctx.clearRect(0,0,c.width,128);
      // A paper tag keeps the caption readable over wood, glass and a blurred room.
      if(!color&&next.trim()){ctx.fillStyle='#ffffffe6';ctx.beginPath();ctx.roundRect(4,18,c.width-8,92,24);ctx.fill();}
      ctx.font='600 60px Segoe UI,Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=ink;ctx.fillText(next,c.width/2,66,c.width-40);
      s.scale.set(size*1.7*c.width/128,size*1.7,1);texture.needsUpdate=true;
    };
    s.userData.setText(value);s.userData.touched=false;parent.add(s);labels.push(s);return s;
  }
  /** Text printed or displayed on an object: it turns with the object instead of facing the camera. */
  function print(value,pos,[w,h],parent=root,{color='#20262d',background='',font='600',align='center',rotate=[0,0,0],glow=false}={}){
    if(typeof document==='undefined')return group('print',parent);
    const c=document.createElement('canvas');c.height=128;c.width=Math.min(1024,Math.max(32,Math.round(128*w/h)));const ctx=c.getContext('2d'),texture=new THREE.CanvasTexture(c);
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;textures.add(texture);
    const mat=glow?new THREE.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false}):new THREE.MeshStandardMaterial({map:texture,transparent:true,roughness:.7});materials.add(mat);
    mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-2;
    const g=new THREE.PlaneGeometry(w,h);geometries.add(g);const m=new THREE.Mesh(g,mat);m.position.set(...pos);m.rotation.set(...rotate);parent.add(m);
    m.userData.setText=next=>{next=String(next);if(m.name===next)return;m.name=next;ctx.clearRect(0,0,c.width,128);if(background){ctx.fillStyle=background;ctx.fillRect(0,0,c.width,128);}
      const lines=next.split('\n'),step=128/lines.length,size=Math.min(104,step*.82);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
      lines.forEach((line,i)=>{let px=size;ctx.font=`${font} ${px}px Segoe UI,Arial`;const wide=ctx.measureText(line).width;if(wide>c.width*.94){px*=c.width*.94/wide;ctx.font=`${font} ${px}px Segoe UI,Arial`;}ctx.fillText(line,align==='center'?c.width/2:align==='right'?c.width*.97:c.width*.03,step*(i+.54));});texture.needsUpdate=true;};
    m.userData.setText(value);return m;
  }
  /** One texture with every division of a ruler or gauge: crisp, and one draw call instead of a hundred rods. */
  function scale(pos,[w,h],{from=0,to=10,major=1,minor=5,side='left',parent=root,background='#f7f3e6',ink='#1d2228',rotate=[0,0,0],vertical=true,unit=''}={}){
    if(typeof document==='undefined')return group('scale',parent);
    const long=1024,short=Math.max(48,Math.min(512,Math.round(long*(vertical?w/h:h/w)))),c=document.createElement('canvas');c.width=vertical?short:long;c.height=vertical?long:short;const x=c.getContext('2d');
    if(background){x.fillStyle=background;x.fillRect(0,0,c.width,c.height);}x.strokeStyle=x.fillStyle=ink;
    const count=Math.round((to-from)/major),px=Math.min(short*.42,long/Math.max(2,count)*.62,64);x.font=`600 ${px}px Segoe UI,Arial`;x.textBaseline='middle';
    for(let i=0;i<=count*minor;i++){
      const at=(i/(count*minor))*(long-6)+3,big=i%minor===0,len=short*(big?.42:minor%2===0&&i%(minor/2)===0?.3:.2);x.lineWidth=big?4:2;x.beginPath();
      if(vertical){const X=side==='left'?0:c.width;x.moveTo(X,long-at);x.lineTo(X+(side==='left'?len:-len),long-at);}else{x.moveTo(at,0);x.lineTo(at,len);}x.stroke();
      if(big){const label=String(Number((from+i/minor*major).toFixed(3)))+(i===count*minor?unit:'');const a=Math.max(px*.55,Math.min(long-px*.55,at));if(vertical){x.textAlign=side==='left'?'right':'left';x.fillText(label,side==='left'?c.width*.97:c.width*.03,long-a);}else{x.textAlign=i===0?'left':i===count*minor?'right':'center';x.fillText(label,i===0?4:i===count*minor?long-4:at,short*.7);}}
    }
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;textures.add(texture);
    const mat=new THREE.MeshStandardMaterial({map:texture,transparent:!background,roughness:.6,side:THREE.DoubleSide});mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-2;materials.add(mat);
    const g=new THREE.PlaneGeometry(w,h);geometries.add(g);const m=new THREE.Mesh(g,mat);m.position.set(...pos);m.rotation.set(...rotate);parent.add(m);return m;
  }
  /** Flat artwork drawn by code: dial faces, protractors, sample labels. */
  function picture(draw,pos,[w,h],parent=root,{rotate=[0,0,0],px=512,double=false}={}){
    if(typeof document==='undefined')return group('picture',parent);
    const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);draw(c.getContext('2d'),c.width,c.height);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;textures.add(texture);
    const mat=new THREE.MeshStandardMaterial({map:texture,alphaTest:.5,roughness:.7,side:double?THREE.DoubleSide:THREE.FrontSide});mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-2;materials.add(mat);
    const g=new THREE.PlaneGeometry(w,h);geometries.add(g);const m=new THREE.Mesh(g,mat);m.position.set(...pos);m.rotation.set(...rotate);parent.add(m);return m;
  }
  function lathe(profile,mat,pos=[0,0,0],parent=root,segments=48){return mesh(new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),segments),mat,pos,parent);}
  function pick(object,key,label='',extra={}){object.traverse(child=>{if(child.isMesh)child.userData.interaction={key,label,...extra};});picks.push(object);return object;}
  function knob(pos,key,label,parent=root){
    const g=group('control-'+key,parent);g.position.set(...pos);
    cyl(.19,.05,[0,0,0],'steel',g).rotation.x=Math.PI/2;const dial=cyl(.15,.13,[0,0,.08],'rubber',g,.135);dial.rotation.x=Math.PI/2;
    for(let i=0;i<14;i++){const a=i/14*Math.PI*2;box([.018,.018,.12],[Math.cos(a)*.146,Math.sin(a)*.146,.08],'rubber',g);}
    cyl(.1,.012,[0,0,.15],'metal',g).rotation.x=Math.PI/2;box([.02,.08,.012],[0,.05,.157],'rose',g);
    // A free-standing control needs a housing; a panel-mounted one already has it.
    if(parent===root){box([.52,.56,.32],[0,.01,-.19],'white',g);box([.56,.05,.4],[0,-.255,-.17],'navy',g);g.userData.caption=value=>print(value,[0,.292,-.19],[.5,.26],g,{rotate:[-Math.PI/2,0,0]});}
    pick(g,key,label);return g;
  }
  /** Borosilicate beaker: thick base, rolled rim, pouring lip, printed graduations and a flat liquid surface. */
  function vessel(pos,r=.65,h=1.5,fill=.55,color='cyan',parent=root){
    const g=group('vessel',parent);g.position.set(...pos);const wall=Math.min(.035,r*.07);
    const shell=lathe([[0,0],[r-.06,0],[r-.015,.02],[r,.07],[r,h-.05],[r+.025,h-.012],[r+.04,h],[r+.02,h+.012],[r-wall,h-.02],[r-wall,.09],[r-wall-.05,.045],[0,.045]],'glass',[0,0,0],g,56);shell.renderOrder=2;
    const rim=ring(r+.018,.014,[0,h,0],'glass',g);rim.renderOrder=2;
    const inner=r-wall-.004,top=h-.05,level=Math.max(.01,top*fill),liquid=mesh(new THREE.CylinderGeometry(inner,inner*.985,level,48),liquidOf(color,.62),[0,level/2+.047,0],g,'liquid');liquid.renderOrder=1;liquid.castShadow=false;
    const meniscus=ring(inner-.004,.011,[0,level+.047,0],liquid.material,g);meniscus.renderOrder=1;
    const marks=scale([0,h*.5,r*1.004],[Math.min(.34,r*.5),h*.74],{from:10,to:60,major:10,minor:2,parent:g,background:'',ink:'#f4f8fa',side:'left'});marks.renderOrder=3;
    return {group:g,liquid,shell,set:f=>{const height=Math.max(.01,top*clamp(f));liquid.scale.y=height/level;liquid.position.y=height/2+.047;meniscus.position.y=height+.047;meniscus.visible=liquid.visible&&f>.001;}};
  }
  /** Former baseplate. The scene now stands directly on the laboratory bench. */
  function plate(pos=[0,0,0],size=[6,.16,3.6],parent=root){const g=group('bench-area',parent);g.userData.size=size;return g;}
  /** Retort stand: cast-iron base, chromed rod, boss head and arm. */
  function stand(x=-2,h=3,z=0,parent=root,reach=1.25){
    const g=group('retort-stand',parent);box([.95,.1,1.35],[x+.12,.13,z],'iron',g);cyl(.1,.07,[x,.2,z],'steel',g);
    cyl(.042,h-.05,[x,h/2+.13,z],'metal',g);ball(.05,[x,h+.11,z],'metal',g);
    box([.2,.22,.2],[x,h,z],'enamel',g);const screw=cyl(.028,.3,[x,h,z+.2],'steel',g);screw.rotation.x=Math.PI/2;box([.14,.035,.03],[x,h,z+.35],'steel',g);
    return rod([x-.15,h,z],[x+reach,h,z],.034,'metal',parent);
  }
  /** Bench power supply or meter: folded case, lit display, terminals and feet. */
  function instrument(pos,title,key,label,parent=root,{size=[1.25,.82,.8],ports=true}={}){
    const g=group(title,parent);g.position.set(...pos);const [w,h,d]=size;
    box([w,h,d],[0,h/2+.03,0],'enamel',g);box([w-.08,h-.08,.03],[0,h/2+.03,d/2+.005],'white',g);for(const x of [-1,1])for(const z of [-1,1])cyl(.05,.05,[x*(w/2-.12),.01,z*(d/2-.12)],'rubber',g);
    const face=ports?[w*.62,h*.36,-w*.13,h*.72]:[w*.86,h*.72,0,h/2+.03];box([face[0],face[1],.02],[face[2],face[3],d/2+.022],'screen',g);g.userData.display=print(title,[face[2],face[3],d/2+.036],[face[0]*.92,face[1]*.84],g,{color:'#7df0c6',glow:true});
    g.userData.setText=value=>g.userData.display.userData.setText?.(value);
    if(ports)['rose','dark'].forEach((color,i)=>{const t=cyl(.05,.1,[-w*.34+i*.24,h*.24,d/2+.05],color,g);t.rotation.x=Math.PI/2;cyl(.022,.13,[-w*.34+i*.24,h*.24,d/2+.05],'brass',g).rotation.x=Math.PI/2;});
    if(key)knob([w*.27,h*.3,d/2+.03],key,label,g);return g;
  }
  function arrow(a,b,color='rose',parent=root){const d=v(b).sub(v(a)),len=d.length();if(len<.00001)return group('',parent);const g=group('vector',parent);rod(a,b,.028,color,g);const head=mesh(new THREE.ConeGeometry(.09,.23,16),color,b,g);head.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return g;}
  function spring(a,b,r=.22,turns=12,parent=root){const d=v(b).sub(v(a)),len=d.length();const pts=Array.from({length:turns*12+1},(_,i)=>[Math.cos(i/12*Math.PI*2)*r,i/(turns*12)*len,Math.sin(i/12*Math.PI*2)*r]);const m=tube(pts,.022,'metal',parent);m.position.set(...a);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;}
  function gear(pos,r=.4,teeth=12,parent=root){const g=group('gear',parent);g.position.set(...pos);cyl(r,.12,[0,0,0],'metal',g).rotation.x=Math.PI/2;for(let i=0;i<teeth;i++){const a=i/teeth*Math.PI*2;const tooth=box([.14,.18,.14],[Math.sin(a)*r,Math.cos(a)*r,0],'metal',g);tooth.rotation.z=-a;}cyl(.11,.17,[0,0,0],'navy',g).rotation.x=Math.PI/2;return g;}
  function dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.clear();}
  return {root,mats,own,print,scale,picture,lathe,liquidOf,geometries,material,mesh,instances,replaceGeometry,group,box,ball,cyl,rod,tube,ring,text,pick,knob,vessel,plate,stand,instrument,arrow,spring,gear,updates,picks,labels,dispose};
}
