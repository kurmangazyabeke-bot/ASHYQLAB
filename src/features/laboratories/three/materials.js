import * as THREE from '../../../../assets/vendor/three/three.module.min.js';

/** World units of repeat for one texture tile. */
const TILE=1.6;
const canDraw=()=>typeof document!=='undefined';

function seeded(seed){let s=seed;return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}

/** Wood grain drawn once per scene: long fibres, a few darker rings and pores. */
function woodCanvas(base,dark,seed){
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),r=seeded(seed);
  x.fillStyle=base;x.fillRect(0,0,512,512);
  for(let i=0;i<240;i++){
    const y=r()*512,wave=3+r()*7,phase=r()*6.28;
    x.strokeStyle=dark;x.globalAlpha=.03+r()*.13;x.lineWidth=.6+r()*2.6;x.beginPath();
    for(let px=-8;px<=520;px+=16){const py=y+Math.sin(px/512*6.283+phase)*wave;if(px<0)x.moveTo(px,py);else x.lineTo(px,py);}
    x.stroke();
  }
  for(let i=0;i<420;i++){x.globalAlpha=.08+r()*.14;x.fillStyle=dark;x.fillRect(r()*512,r()*512,5+r()*22,.8);}
  x.globalAlpha=1;return c;
}
function speckleCanvas(base,marks,seed,count=2600){
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),r=seeded(seed);
  x.fillStyle=base;x.fillRect(0,0,256,256);
  for(let i=0;i<count;i++){x.fillStyle=marks[i%marks.length];x.globalAlpha=.08+r()*.22;const s=.5+r()*1.6;x.fillRect(r()*256,r()*256,s,s);}
  x.globalAlpha=1;return c;
}
export function tiled(canvas,anisotropy=4){
  const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=anisotropy;t.repeat.set(1/TILE,1/TILE);return t;
}
export const textures={
  wood:()=>canDraw()?tiled(woodCanvas('#d8b98c','#8a6238',7)):null,
  darkWood:()=>canDraw()?tiled(woodCanvas('#8a5a34','#3d210e',11)):null,
  cork:()=>canDraw()?tiled(speckleCanvas('#bb8a58',['#7d5330','#dcb382','#5f3c20'],5)):null,
  iron:()=>canDraw()?tiled(speckleCanvas('#4b5158',['#2f343a','#6c747d'],9)):null,
};

/**
 * Glass that is nearly invisible face-on and bright at the rim, the way real
 * laboratory glass reads. Cheaper than transmission, so it runs on school PCs.
 */
export function glassMaterial(color='#dff1f6',base=.07){
  const m=new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:base,roughness:.04,metalness:0,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5,depthWrite:false,side:THREE.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.0-abs(dot(normalize(vViewPosition),normal)),2.6);
      float shine=max(totalSpecular.r,max(totalSpecular.g,totalSpecular.b));
      diffuseColor.a=clamp(diffuseColor.a+rim*.5+shine*.55,0.0,.92);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.72,.86,.9),rim*.75);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=>'lab-glass';
  return m;
}
export function liquidMaterial(color,opacity=.66){
  return new THREE.MeshPhysicalMaterial({color,transparent:true,opacity,roughness:.06,metalness:0,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.9});
}

/** Box with machined edges; UVs follow world size so grain never stretches. */
export function roundedBox(w,h,d,radius=Math.min(w,h,d)*.12,segments=2){
  const r=Math.max(0,Math.min(radius,w/2,h/2,d/2)),n=segments*2+1,g=new THREE.BoxGeometry(1,1,1,n,n,n),flat=g.toNonIndexed();
  const pos=flat.attributes.position,normal=flat.attributes.normal,uv=flat.attributes.uv,box=new THREE.Vector3(w/2-r,h/2-r,d/2-r),half=.5/n,p=new THREE.Vector3(),q=new THREE.Vector3(),perFace=pos.count/6;
  for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i);q.copy(p);
    for(const a of ['x','y','z'])q[a]-=Math.sign(q[a])*half;
    q.normalize();
    pos.setXYZ(i,box.x*Math.sign(p.x)+q.x*r,box.y*Math.sign(p.y)+q.y*r,box.z*Math.sign(p.z)+q.z*r);normal.setXYZ(i,q.x,q.y,q.z);
    const face=Math.floor(i/perFace),X=pos.getX(i),Y=pos.getY(i),Z=pos.getZ(i);
    if(face<2)uv.setXY(i,Z,Y);else if(face<4)uv.setXY(i,X,Z);else uv.setXY(i,X,Y);
  }
  g.dispose();const out=new THREE.BoxGeometry(w,h,d);
  out.setIndex(null);out.clearGroups();out.setAttribute('position',pos);out.setAttribute('normal',normal);out.setAttribute('uv',uv);flat.dispose();out.computeBoundingSphere();return out;
}
