import * as THREE from '../../../../assets/vendor/three/three.module.min.js';
import { textures } from './materials.js';

/** Height of the bench surface. Every apparatus stands on it. */
export const BENCH=.08;

/** An equirectangular school laboratory: windows, ceiling lamps, cabinets. It lights the scene and blurs into the backdrop. */
function roomCanvas(dark){
  const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d');
  const wall=x.createLinearGradient(0,0,0,512);
  const stops=dark?[['#3a4250',0],['#2b3342',.34],['#333d4e',.5],['#232935',.56],['#12161d',1]]:[['#ffffff',0],['#eef3f6',.34],['#e2eaee',.5],['#c8cac8',.57],['#8d8a86',1]];
  stops.forEach(([color,at])=>wall.addColorStop(at,color));x.fillStyle=wall;x.fillRect(0,0,1024,512);
  // Lamps are brighter than paper white on purpose: they make highlights on metal and glass.
  x.fillStyle=dark?'#dfe9ff':'#ffffff';for(const [lx,ly,w]of [[90,40,190],[420,30,210],[760,40,190]])x.fillRect(lx,ly,w,24);
  for(const [wx,w]of [[40,150],[215,150],[560,140],[725,140]]){
    const sky=x.createLinearGradient(0,120,0,246);sky.addColorStop(0,dark?'#6f8cc0':'#e9f5ff');sky.addColorStop(1,dark?'#3d5078':'#ffffff');
    x.fillStyle=sky;x.fillRect(wx,120,w,126);x.fillStyle=dark?'#1d2430':'#8d979d';x.fillRect(wx+w/2-3,120,6,126);x.fillRect(wx,180,w,5);
  }
  x.fillStyle=dark?'#1f2733':'#9fb0b3';x.fillRect(390,150,130,120);x.fillStyle=dark?'#28303d':'#cfcac0';x.fillRect(0,272,1024,34);
  x.fillStyle=dark?'#171c25':'#bdb7ab';for(let i=0;i<14;i++)x.fillRect(i*74,272,4,34);
  x.fillStyle=dark?'#3b4a42':'#3f6a58';x.fillRect(880,140,140,104);
  return c;
}
export function createRoom(renderer,{preview=false,dark=false}={}){
  const scene=new THREE.Scene(),owned=[];
  const own=o=>{owned.push(o);return o;};
  const paint=isDark=>{
    const source=new THREE.CanvasTexture(roomCanvas(isDark));source.mapping=THREE.EquirectangularReflectionMapping;source.colorSpace=THREE.SRGBColorSpace;
    const pmrem=new THREE.PMREMGenerator(renderer),target=pmrem.fromEquirectangular(source);pmrem.dispose();source.dispose();return target;
  };
  let env=null;
  const hemi=new THREE.HemisphereLight('#f5f8ff','#8b7f72',.55);scene.add(hemi);
  const key=new THREE.DirectionalLight('#fff3e0',2.5);key.position.set(3.4,8.5,4.6);key.castShadow=!preview;
  key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.5,far:24});key.shadow.normalBias=.02;key.shadow.radius=5;scene.add(key);
  const fill=new THREE.DirectionalLight('#cfe0ff',.55);fill.position.set(-6,4,2);scene.add(fill);
  const topMap=textures.wood();if(topMap){topMap.repeat.multiplyScalar(.55);own(topMap);}
  const top=own(new THREE.MeshPhysicalMaterial({color:'#e9e4dc',map:topMap,roughness:.46,clearcoat:.35,clearcoatRoughness:.3}));
  const edge=own(new THREE.MeshStandardMaterial({color:'#5a5f66',roughness:.5,metalness:.3}));
  const W=13.5,D=7.6,slab=own(new THREE.BoxGeometry(W,.24,D)),uv=slab.attributes.uv,p=slab.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i),p.getZ(i)+p.getY(i));
  const bench=new THREE.Mesh(slab,top);bench.position.set(.6,BENCH-.12,0);bench.receiveShadow=true;scene.add(bench);
  const frame=own(new THREE.BoxGeometry(W-.5,.34,D-.5)),apron=new THREE.Mesh(frame,edge);apron.position.set(.6,BENCH-.41,0);scene.add(apron);
  const leg=own(new THREE.BoxGeometry(.3,5,.3));for(const x of [-1,1])for(const z of [-1,1]){const m=new THREE.Mesh(leg,edge);m.position.set(.6+x*(W/2-.5),BENCH-3,z*(D/2-.5));scene.add(m);}
  function setDark(value){
    const next=paint(value);env?.dispose();env=next;scene.environment=env.texture;scene.background=env.texture;scene.backgroundBlurriness=.16;
    scene.environmentIntensity=value?.75:.8;scene.backgroundIntensity=value?.85:1.35;key.intensity=value?2.1:2.5;hemi.intensity=value?.4:.55;
  }
  setDark(dark);
  /** Long apparatus gets a longer bench instead of hanging over the edge. */
  function fit(bounds){const need=Math.max(W,(bounds.max.x-bounds.min.x)+4.5),depth=Math.max(D,(bounds.max.z-bounds.min.z)+3);bench.scale.set(need/W,1,depth/D);apron.scale.copy(bench.scale);bench.position.x=apron.position.x=(bounds.max.x+bounds.min.x)/2;}
  return {scene,setDark,fit,dispose(){owned.forEach(o=>o.dispose());env?.dispose();}};
}
