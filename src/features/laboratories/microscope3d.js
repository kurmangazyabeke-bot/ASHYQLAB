import * as THREE from '../../../assets/vendor/three/three.module.min.js';
import { text,tr } from './i18n.js';

// Local, original mesh model. No remote model, CDN or image-generated stand-in.
export function createMicroscope(host){
  const canvas=host.querySelector('canvas');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100);
  const model=new THREE.Group();scene.add(model);
  const materials=new Set(),geometries=new Set(),textures=new Set();
  const material=(color,options={})=>{const m=new THREE.MeshPhysicalMaterial({color,roughness:.3,metalness:.08,...options});materials.add(m);return m;};
  const enamel=material('#f1f3f8',{clearcoat:.45,clearcoatRoughness:.25});
  const white=material('#ffffff',{roughness:.2,metalness:.16,clearcoat:.6});
  const navy=material('#182237',{roughness:.35,metalness:.3});
  const rubber=material('#111623',{roughness:.8,metalness:0});
  const chrome=material('#bcc9d6',{metalness:.94,roughness:.18});
  const brushed=material('#8192a9',{metalness:.86,roughness:.32});
  const rose=material('#df2258',{metalness:.35,roughness:.26});
  const gold=material('#d4aa4c',{metalness:.75,roughness:.26});
  const blue=material('#3d63bf',{metalness:.5,roughness:.25});
  const glass=material('#aacdec',{transparent:true,opacity:.46,roughness:.06,metalness:.15,clearcoat:1,depthWrite:false});
  const lens=material('#18436e',{metalness:.65,roughness:.08,clearcoat:1});
  const led=material('#e2eaff',{emissive:'#7c91ff',emissiveIntensity:.6,roughness:.2});
  function mesh(geometry,mat,parent=model){geometries.add(geometry);const m=new THREE.Mesh(geometry,mat);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function box(w,h,d,mat,x,y,z,r=.06){
    const s=new THREE.Shape(),a=-w/2,b=-h/2; r=Math.min(r,w/3,h/3,d/3);
    s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+h-r);s.quadraticCurveTo(a+w,b+h,a+w-r,b+h);s.lineTo(a+r,b+h);s.quadraticCurveTo(a,b+h,a,b+h-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);
    const g=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:r,bevelThickness:r,curveSegments:10});g.center();const m=mesh(g,mat);m.position.set(x,y,z);return m;
  }
  function cylinder(rt,rb,h,mat,x,y,z,segments=48){const m=mesh(new THREE.CylinderGeometry(rt,rb,h,segments),mat);m.position.set(x,y,z);return m;}
  function between(a,b,r,mat,r2=r){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start);const m=mesh(new THREE.CylinderGeometry(r2,r,v.length(),40),mat);m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;}
  function ring(r,t,mat,x,y,z,axis='y'){const m=mesh(new THREE.TorusGeometry(r,t,12,64),mat);m.position.set(x,y,z);if(axis==='y')m.rotation.x=Math.PI/2;else if(axis==='x')m.rotation.y=Math.PI/2;return m;}

  // Studio reflection map, generated locally rather than fetched from an HDR server.
  const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
  const ec=envCanvas.getContext('2d'),gradient=ec.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#e8ecff');gradient.addColorStop(.47,'#b8c5dc');gradient.addColorStop(.5,'#546077');gradient.addColorStop(1,'#d3d9e7');ec.fillStyle=gradient;ec.fillRect(0,0,1024,512);
  ec.fillStyle='#ffffff';ec.fillRect(100,30,115,270);ec.fillRect(570,25,260,230);ec.fillStyle='#f7c4d5';ec.fillRect(880,100,80,180);
  const envTexture=new THREE.CanvasTexture(envCanvas);envTexture.mapping=THREE.EquirectangularReflectionMapping;envTexture.colorSpace=THREE.SRGBColorSpace;textures.add(envTexture);
  const pmrem=new THREE.PMREMGenerator(renderer),envTarget=pmrem.fromEquirectangular(envTexture);scene.environment=envTarget.texture;pmrem.dispose();

  // Wide, stable foot, four rubber pads, illumination aperture and power switch.
  for(const x of [-.9,.9])for(const z of [-.62,.62])cylinder(.16,.18,.13,rubber,x,.14,z,24);
  box(2.55,.32,1.9,enamel,0,.34,.02,.1);box(2.28,.07,1.63,white,0,.52,.02,.025);
  cylinder(.39,.43,.12,chrome,0,.6,.27);cylinder(.31,.31,.035,navy,0,.68,.27);cylinder(.24,.24,.018,led,0,.706,.27);
  box(.29,.14,.035,rubber,-.86,.34,.976,.015);box(.1,.1,.04,rose,-.86,.34,1.002,.01);
  cylinder(.035,.035,.02,led,.91,.54,.58,20);

  // Curved cast-enamel arm, extruded through the full width of the microscope.
  const armShape=new THREE.Shape();armShape.moveTo(-.88,.49);armShape.lineTo(-.88,2.95);armShape.bezierCurveTo(-.88,3.68,-.4,3.98,.52,3.76);armShape.lineTo(.58,3.37);armShape.bezierCurveTo(-.05,3.56,-.34,3.31,-.34,2.9);armShape.lineTo(-.34,.6);armShape.closePath();
  const armGeo=new THREE.ExtrudeGeometry(armShape,{depth:.5,bevelEnabled:true,bevelSegments:5,bevelSize:.065,bevelThickness:.065,curveSegments:24});
  const arm=mesh(armGeo,enamel);arm.rotation.y=-Math.PI/2;arm.position.x=.25;
  box(.38,1.6,.19,navy,0,1.5,-.29,.025);
  for(let i=0;i<18;i++)box(.39,.026,.035,brushed,0,.85+i*.068,-.176,.005);
  box(.12,1.2,.08,chrome,.38,1.35,-.55,.02);

  // Coaxial focusing wheels. Ridges catch real light as the view rotates.
  for(const side of [-1,1]){
    between([side*.23,2.47,-.59],[side*.73,2.47,-.59],.28,navy);
    between([side*.73,2.47,-.59],[side*.83,2.47,-.59],.2,brushed);
    between([side*.83,2.47,-.59],[side*.96,2.47,-.59],.105,rubber);
    ring(.27,.014,chrome,side*.7,2.47,-.59,'x');
    for(let i=0;i<32;i++){const angle=i*Math.PI/16;box(.13,.025,.025,brushed,side*.6,2.47+Math.cos(angle)*.272,-.59+Math.sin(angle)*.272,.005).rotation.x=angle;}
    for(let i=0;i<20;i++){const angle=i*Math.PI/10;between([side*.85,2.47+Math.cos(angle)*.104,-.59+Math.sin(angle)*.104],[side*.95,2.47+Math.cos(angle)*.104,-.59+Math.sin(angle)*.104],.007,brushed);}
  }

  // Mechanical stage, glass slide and the stained specimen under its coverslip.
  box(1.82,.14,1.34,navy,0,2.22,.22,.035);box(1.65,.025,1.17,rubber,0,2.31,.22,.012);
  cylinder(.22,.22,.035,chrome,0,2.32,.35);cylinder(.18,.18,.04,rubber,0,2.34,.35);
  box(1.15,.025,.37,glass,0,2.37,.35,.008);box(.27,.009,.27,glass,0,2.389,.35,.003);
  const specimen=mesh(new THREE.SphereGeometry(.075,24,12),rose);specimen.scale.set(1.2,.055,.7);specimen.position.set(0,2.392,.35);
  for(const x of [-.62,.62]){box(.06,.022,.68,chrome,x,2.353,.14,.008);box(.14,.025,.09,brushed,x,2.366,.47,.008);}
  between([.88,2.18,-.16],[1.1,2.18,-.16],.09,chrome);between([1.1,2.18,-.16],[1.19,2.18,-.16],.13,rubber);
  between([.88,1.97,-.16],[1.06,1.97,-.16],.07,brushed);between([1.06,1.97,-.16],[1.16,1.97,-.16],.1,rubber);
  cylinder(.26,.19,.27,brushed,0,2.02,.35);cylinder(.22,.22,.06,navy,0,1.87,.35);cylinder(.16,.16,.02,lens,0,1.827,.35);
  between([.12,1.97,.35],[.38,1.97,.6],.018,chrome);

  // Revolving nosepiece and four separately modelled, colour-coded objectives.
  cylinder(.34,.37,.14,chrome,0,3.17,.27);ring(.34,.018,navy,0,3.2,.27);
  const objectiveColors=[blue,gold,rose,navy];
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a),base=[dx*.21,3.13,.27+dz*.21],end=[dx*.38,2.65-(i===0?.08:0),.27+dz*.38];
    const lerp=t=>base.map((v,k)=>v+(end[k]-v)*t);
    between(base,lerp(.33),.11,navy,.12);between(lerp(.27),lerp(.9),.095,chrome);between(lerp(.64),lerp(.75),.1,objectiveColors[i]);between(lerp(.89),end,.077,navy);between(lerp(.97),lerp(1.01),.054,lens);
  }
  cylinder(.24,.28,.22,navy,0,3.38,.27);
  box(1.05,.47,.94,white,0,3.69,.08,.1);box(.75,.13,.62,navy,0,3.964,.13,.04);

  // Binocular optical head: paired inclined tubes, knurled eyecups and blue lenses.
  for(const side of [-1,1]){
    const a=[side*.22,3.94,.08],b=[side*.26,4.55,.53],mix=t=>a.map((v,k)=>v+(b[k]-v)*t);
    between(a,mix(.64),.145,white);between(mix(.6),mix(.79),.15,chrome);between(mix(.77),mix(.98),.177,rubber);between(mix(.97),mix(1),.152,navy);between(mix(.998),mix(1.008),.125,lens);
    for(let i=0;i<5;i++)between(mix(.79+i*.03),mix(.805+i*.03),.18,navy);
  }

  function label(value,w,h,x,y,z){
    const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#1e1b4b';ctx.font='700 52px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,256,64);
    const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
    const mat=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});materials.add(mat);const m=mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.castShadow=false;
  }
  label('ASHYQ LAB',.66,.16,0,3.71,.565);label('M—01',.36,.09,.42,.345,.989);

  const shadowMat=new THREE.ShadowMaterial({color:'#29335a',opacity:.18});materials.add(shadowMat);
  const floor=mesh(new THREE.PlaneGeometry(30,30),shadowMat,scene);floor.rotation.x=-Math.PI/2;floor.position.y=.06;floor.castShadow=false;
  scene.add(new THREE.HemisphereLight('#eef3ff','#8391ac',2.5));
  const key=new THREE.DirectionalLight('#ffffff',3.6);key.position.set(4,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=6;key.shadow.camera.bottom=-3;key.shadow.normalBias=.035;key.shadow.bias=-.0003;key.shadow.radius=4;scene.add(key);
  const fill=new THREE.DirectionalLight('#a7b7ff',2);fill.position.set(-4,4,1);scene.add(fill);
  const rim=new THREE.DirectionalLight('#ffadc8',2.5);rim.position.set(1,5,-5);scene.add(rim);

  let yaw=-.38,pitch=0,zoom=1,down=null,active=true,disposed=false,frame=0,last=0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ambientUntil=performance.now()+7000;
  function render(time=0){
    if(disposed)return;
    model.rotation.set(pitch,yaw+(!down&&!reduced?Math.sin(time*.0003)*.065:0),0);
    camera.position.set(6.1/zoom,2.3+2.1/zoom,7.6/zoom);camera.lookAt(0,2.3,0);
    renderer.render(scene,camera);canvas.dataset.rotation=yaw.toFixed(3);canvas.dataset.zoom=zoom.toFixed(2);
  }
  function size(){const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();render();}
  function animate(time){if(disposed||time>=ambientUntil)return;frame=requestAnimationFrame(animate);if(active&&!document.hidden&&!reduced&&time-last>40){last=time;render(time);}}
  const observer=new ResizeObserver(size);observer.observe(host);
  const visible=new IntersectionObserver(entries=>{active=entries[0]?.isIntersecting!==false;},{rootMargin:'80px'});visible.observe(host);
  function pointerdown(e){if(e.button!==0)return;down={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging');}
  function pointermove(e){if(!down)return;yaw=down.yaw+(e.clientX-down.x)*.009;pitch=Math.max(-.22,Math.min(.22,down.pitch+(e.clientY-down.y)*.003));render();}
  function pointerup(){down=null;canvas.classList.remove('dragging');}
  const fullscreen=host.querySelector('[data-microscope-action=fullscreen]');
  if(fullscreen&&!document.fullscreenEnabled)fullscreen.hidden=true;
  function syncFullscreen(){if(fullscreen){const open=document.fullscreenElement===host;fullscreen.setAttribute('aria-label',text(open?tr('Толық экраннан шығу','Выйти из полноэкранного режима','Exit full screen'):tr('Толық экран','На весь экран','Full screen'),host.dataset.language));fullscreen.title=fullscreen.getAttribute('aria-label');fullscreen.setAttribute('aria-pressed',String(open));}size();}
  function action(name){if(name==='reset'){yaw=-.38;pitch=0;zoom=1;}else if(name==='in')zoom=Math.min(1.3,zoom+.1);else if(name==='out')zoom=Math.max(.8,zoom-.1);else if(name==='fullscreen'){if(document.fullscreenElement===host)document.exitFullscreen?.().catch(()=>{});else host.requestFullscreen?.().catch(()=>{});}render();}
  function click(e){const button=e.target.closest('[data-microscope-action]');if(button)action(button.dataset.microscopeAction);}
  function keydown(e){if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','0','Home'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')yaw-=.15;else if(e.key==='ArrowRight')yaw+=.15;else if(e.key==='ArrowUp')pitch=Math.max(-.22,pitch-.07);else if(e.key==='ArrowDown')pitch=Math.min(.22,pitch+.07);else action(e.key==='-'?'out':e.key==='0'||e.key==='Home'?'reset':'in');render();}}
  canvas.addEventListener('pointerdown',pointerdown);canvas.addEventListener('pointermove',pointermove);canvas.addEventListener('pointerup',pointerup);canvas.addEventListener('pointercancel',pointerup);canvas.addEventListener('lostpointercapture',pointerup);canvas.addEventListener('keydown',keydown);host.addEventListener('click',click);
  document.addEventListener('fullscreenchange',syncFullscreen);
  size();render();host.dataset.ready='true';host.dataset.engine='webgl';host.dataset.meshes=String(geometries.size);frame=requestAnimationFrame(animate);
  return ()=>{
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();visible.disconnect();
    canvas.removeEventListener('pointerdown',pointerdown);canvas.removeEventListener('pointermove',pointermove);canvas.removeEventListener('pointerup',pointerup);canvas.removeEventListener('pointercancel',pointerup);canvas.removeEventListener('lostpointercapture',pointerup);canvas.removeEventListener('keydown',keydown);host.removeEventListener('click',click);
    document.removeEventListener('fullscreenchange',syncFullscreen);
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());envTarget.dispose();renderer.dispose();renderer.forceContextLoss();
  };
}
