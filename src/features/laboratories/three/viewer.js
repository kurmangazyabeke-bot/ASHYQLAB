import { practicalActive,hiddenParameter } from '../practical.js';
import { THREE,clamp } from './kit.js';
import { buildAssembly,assemblyBounds } from './assembly.js';
import { models,parametersFor,calculate } from '../models.js';
import { controlValue,text,unitText } from '../i18n.js';
import { setupNames } from './blueprints.js';
import { fixedChemistryControls, serialDilutionActive } from '../chemistry-protocol.js';
const copy={
 rotate:{kk:'Бос орынды сүйреп айналдырыңыз. Белгіленген тетіктерді сүйреп өзгертіңіз.',ru:'Тяните за детали, чтобы менять опыт. Пустое место — вращение камеры.',en:'Drag highlighted parts to change the experiment. Drag empty space to orbit.'},
 unavailable:{kk:'3D жүктелмеді. Басқару мен есептеулер қолжетімді.',ru:'3D недоступно. Расчёты и регуляторы работают.',en:'3D unavailable. Calculations and controls still work.'},
 token:{kk:'Сөзді ұяшыққа жылжытыңыз немесе басыңыз',ru:'Перетащите слово или нажмите, чтобы выбрать',en:'Drag a word or click it to select'},
};
function rendererFor(canvas,preview=false){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  renderer.setPixelRatio(preview?1:Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  renderer.shadowMap.enabled=!preview;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  return renderer;
}
function studio(renderer,preview=false,chemistry=false){
  const scene=new THREE.Scene();scene.environmentIntensity=.75;scene.add(new THREE.HemisphereLight('#e5ecff','#71829e',2.1));
  const key=new THREE.DirectionalLight('#fff8ee',3.4);key.position.set(3,8,5);key.castShadow=!preview;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-7;key.shadow.camera.right=7;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.normalBias=.025;scene.add(key);
  const rim=new THREE.DirectionalLight('#b6caff',2);rim.position.set(-5,4,-4);scene.add(rim);const fill=new THREE.DirectionalLight('#ffd1e3',.9);fill.position.set(5,3,-1);scene.add(fill);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),new THREE.ShadowMaterial({opacity:.12,color:'#293957'}));floor.rotation.x=-Math.PI/2;floor.position.y=-.16;floor.receiveShadow=true;scene.add(floor);
  let grid;
  if(chemistry){
    key.color.set('#ffe9d2');
    rim.color.set('#70d3ee');
    rim.intensity=2.45;
    fill.color.set('#9faeff');
    floor.material.opacity=.31;
    floor.material.color.set('#030d17');
    grid=new THREE.GridHelper(30,60,'#56a4af','#486f84');
    grid.position.y=-.155;
    grid.material.transparent=true;
    grid.material.opacity=.22;
    grid.material.depthWrite=false;
    scene.add(grid);
  }
  // A local reflection environment keeps metal readable without external assets.
  const c=document.createElement('canvas');c.width=512;c.height=256;const ctx=c.getContext('2d');const g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,'#eff3ff');g.addColorStop(.5,'#a0b2ca');g.addColorStop(1,'#6c7b93');ctx.fillStyle=g;ctx.fillRect(0,0,512,256);ctx.fillStyle='#fff';ctx.fillRect(50,10,100,130);ctx.fillRect(310,20,160,100);
  const source=new THREE.CanvasTexture(c);source.mapping=THREE.EquirectangularReflectionMapping;source.colorSpace=THREE.SRGBColorSpace;const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(source);scene.environment=env.texture;pmrem.dispose();source.dispose();
  return {scene,dispose(){floor.geometry.dispose();floor.material.dispose();grid?.geometry.dispose();grid?.material.dispose();env.dispose();}};
}
export function mountLabViewer(canvas,lab,{lang='kk',onParameter=()=>{},onToken=()=>{},getState=()=>({}),initialView={}}={}){
  const wrapper=canvas.closest('.stage-wrapper'),controlRoot=wrapper?.parentElement,help=controlRoot?.querySelector('[data-scene-help]');
  let renderer,room,assembly,resize,disposed=false,frame=0,dirty=true,viewOnly=false,labels=true,exploded=false;
  try{renderer=rendererFor(canvas);room=studio(renderer,false,lab.subject==='chemistry');assembly=buildAssembly(lab,{lang});room.scene.add(assembly.root);}catch(error){
    renderer?.dispose();canvas.dataset.ready='fallback';canvas.dataset.engine='unavailable';if(help)help.textContent=text(copy.unavailable,lang);return {update(){},snapshot:()=>'',dispose(){renderer?.dispose();},error};
  }
  const language=lab.model==='language',definition=models[lab.model];
  exploded=initialView.exploded??assembly.bp.mode==='cutaway';labels=initialView.labels??true;viewOnly=initialView.viewOnly??false;assembly.labels.forEach(s=>s.visible=labels);
  for(const [key,value]of Object.entries({explode:exploded,labels,mode:viewOnly}))controlRoot?.querySelector('[data-view='+key+']')?.setAttribute('aria-pressed',String(value));
  let parameters=language?{}:parametersFor(lab),values=language?[]:calculate(lab,parameters),time=0,state=getState();
  assembly.update(parameters,values,time,state);
  const bounds=assemblyBounds(assembly),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());let radius=Math.max(size.x*.58,size.y*.62,size.z*.75,2.5),lastParameters='';
  const camera=new THREE.PerspectiveCamera(35,1,.1,200);let yaw=Number.isFinite(initialView.yaw)?initialView.yaw:.45,pitch=clamp(initialView.pitch??.36,-.04,1.4),zoom=clamp(initialView.zoom??1,.6,2.2),down=null,hover=null;
  let inspection=false;
  const inspectionButton=controlRoot?.querySelector('[data-view=inspect]');
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),restPositions=new Map();
  const highlight=new THREE.BoxHelper(undefined,0x487aff);highlight.visible=false;highlight.material.depthTest=false;highlight.renderOrder=5;room.scene.add(highlight);let hoveredObject=null;
  canvas.tabIndex=0;canvas.dataset.engine='webgl';canvas.dataset.ready='true';canvas.dataset.model=lab.model;canvas.dataset.setup=assembly.bp.mode;canvas.dataset.parts=String([...assembly.geometries].length);canvas.dataset.mechanism=assembly.name;
  if(help)help.textContent=text(language?copy.token:copy.rotate,lang);
  const modeLabel=wrapper?.querySelector('[data-scene-setup]');if(modeLabel)modeLabel.textContent=text(setupNames[assembly.bp.mode]||{kk:'Сөз механизмі',ru:'Конструктор слов',en:'Word mechanism'},lang);
  function cameraUpdate(){
    const target=inspection?assembly.root.userData.inspectionTarget():center;
    const distance=(inspection?2.25:radius*2.9/zoom)*Math.max(1,1.18/camera.aspect);
    const heading=inspection?.08:yaw,elevation=inspection?.015:pitch;
    camera.position.set(target.x+Math.sin(heading)*Math.cos(elevation)*distance,target.y+Math.sin(elevation)*distance,target.z+Math.cos(heading)*Math.cos(elevation)*distance);
    camera.lookAt(target);camera.updateMatrixWorld();
  }
  function inspect(value){
    if(inspection===value)return;
    inspection=value;
    inspectionButton?.setAttribute('aria-pressed',String(value));
    showLabels();
  }
  function showLabels(){
    assembly.labels.forEach(label=>label.visible=labels&&label.userData.available!==false&&(!inspection||label.userData.inspectionLabel===true));
  }
  const locked=key=>practicalActive(lab,state)&&key===hiddenParameter(lab)||
    Object.hasOwn(fixedChemistryControls(lab,state),key)||key==='d'&&serialDilutionActive(lab,state);
  function draw(){if(disposed)return;frame=0;if(!canvas.isConnected)return;dirty=false;cameraUpdate();const animating=assembly.root.userData.animateFrame?.(performance.now());assembly.root.updateMatrixWorld(true);if(hoveredObject){highlight.setFromObject(hoveredObject);highlight.visible=true;}renderer.render(room.scene,camera);canvas.dataset.yaw=yaw.toFixed(3);canvas.dataset.zoom=zoom.toFixed(2);canvas.dataset.process=JSON.stringify(assembly.root.userData.observation||{});if(animating)request();
    const points=[];assembly.root.traverse(object=>{if(!object.userData.interaction||!object.visible)return;const data=object.userData.interaction,world=object.getWorldPosition(new THREE.Vector3()).project(camera);if(Math.abs(world.x)<.97&&Math.abs(world.y)<.97)points.push({key:data.key,token:data.token,value:data.value,x:(world.x+1)/2,y:(1-world.y)/2});});canvas.dataset.pickPoints=JSON.stringify(points.filter((p,i,a)=>a.findIndex(v=>v.key===p.key&&v.token===p.token&&v.value===p.value)===i));
  }
  function request(){dirty=true;if(!frame)frame=requestAnimationFrame(draw);}
  function fit(){const w=canvas.clientWidth||700,h=canvas.clientHeight||460;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request();}
  resize=new ResizeObserver(fit);resize.observe(canvas);fit();
  function update(p,v,t,s=getState()){
    parameters=p;values=v;time=t;state=s;
    for(const [object,position] of restPositions)object.position.copy(position);restPositions.clear();
    assembly.update(p,v,t,s);showLabels();
    if(exploded){assembly.root.children.forEach((object,i)=>{if(object.isSprite)return;restPositions.set(object,object.position.clone());const direction=object.position.clone().sub(center);if(direction.lengthSq()<.01)direction.set(i%2?.3:-.3,.5,0);object.position.addScaledVector(direction.normalize(),.32);});}
    const signature=JSON.stringify([p,exploded]);if(signature!==lastParameters){lastParameters=signature;const bounds=assemblyBounds(assembly),size=bounds.getSize(new THREE.Vector3());center.copy(bounds.getCenter(new THREE.Vector3()));radius=Math.max(size.x*.58,size.y*.62,size.z*.75,2.5);}
    request();
  }
  function hit(event){
    const rect=canvas.getBoundingClientRect();pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);cameraUpdate();raycaster.setFromCamera(pointer,camera);let glassHit=null;
    for(const hit of raycaster.intersectObject(assembly.root,true)){
      const object=hit.object;let visible=true;for(let o=object;o;o=o.parent)if(!o.visible){visible=false;break;}if(!visible||object.isSprite)continue;
      const interaction=object.userData.interaction;
      if(interaction?.key&&locked(interaction.key))return glassHit;
      if(object.material?.transparent&&object.material.opacity<.4){if(interaction)glassHit??=hit;continue;}
      if(interaction)return hit;
      return glassHit;
    }
    return glassHit;
  }
  function info(interaction){if(!help)return;if(!interaction||locked(interaction.key)){help.textContent=text(language?copy.token:copy.rotate,lang);return;}const field=definition?.controls.find(c=>c.key===interaction.key);help.textContent=field?`${text(field.label,lang)} · ${controlValue(field,parameters[field.key],lang)} ${unitText(field.unit,lang)}`:interaction.label;}
  function pointerdown(event){if(event.button!==0)return;const picked=viewOnly?null:hit(event);const interaction=picked?.object.userData.interaction;down={x:event.clientX,y:event.clientY,yaw,pitch,interaction,object:picked?.object,position:picked?.object.parent.position.clone(),value:interaction?.key?parameters[interaction.key]:0};canvas.setPointerCapture(event.pointerId);canvas.classList.add('dragging');if(interaction)info(interaction);event.preventDefault();}
  function pointermove(event){
    if(!down){const picked=viewOnly?null:hit(event);hover=picked?.object.userData.interaction;const object=picked?.object||null;if(object!==hoveredObject){hoveredObject=object;highlight.visible=!!object;request();}canvas.style.cursor=hover?'pointer':'grab';info(hover);return;}
    const dx=event.clientX-down.x,dy=event.clientY-down.y,i=down.interaction;
    if(i?.key&&i.value===undefined&&!i.toggle&&i.toggleBit===undefined){const field=definition.controls.find(c=>c.key===i.key);onParameter(i.key,down.value+(dx-dy)*(field.max-field.min)/260);}
    else if(i?.token!==undefined){down.object.parent.position.set(down.position.x+dx*.008,down.position.y-dy*.008,down.position.z);request();}
    else if(!i){inspect(false);yaw=down.yaw-dx*.008;pitch=clamp(down.pitch+dy*.006,-.04,1.4);request();}
  }
  function pointerup(event){const i=down?.interaction;if(i&&event.type!=='pointercancel'){if(i.token!==undefined)onToken(i.token);else if(i.value!==undefined)onParameter(i.key,i.value);else if(i.toggleBit!==undefined)onParameter(i.key,parameters[i.key]^(1<<i.toggleBit));else if(i.toggle)onParameter(i.key,parameters[i.key]?0:1);}down=null;canvas.classList.remove('dragging');}
  function wheel(event){event.preventDefault();inspect(false);zoom=clamp(zoom*Math.exp(-event.deltaY*.001),.6,2.2);request();}
  function key(event){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0','Home'].includes(event.key))return;event.preventDefault();inspect(false);if(event.key==='ArrowLeft')yaw-=.12;else if(event.key==='ArrowRight')yaw+=.12;else if(event.key==='ArrowUp')pitch=clamp(pitch+.1,-.04,1.4);else if(event.key==='ArrowDown')pitch=clamp(pitch-.1,-.04,1.4);else if(event.key==='-' )zoom=clamp(zoom/1.12,.6,2.2);else if(event.key==='0'||event.key==='Home'){yaw=.45;pitch=.36;zoom=1;}else zoom=clamp(zoom*1.12,.6,2.2);request();}
  function toolbar(event){const button=event.target.closest('[data-view]');if(!button)return;const action=button.dataset.view;
    if(action==='inspect'){inspect(!inspection);request();return;}
    if(['reset','front','top','iso','in','out'].includes(action))inspect(false);
    if(action==='reset'){yaw=.45;pitch=.36;zoom=1;}else if(action==='front'){yaw=0;pitch=.12;}else if(action==='top'){yaw=0;pitch=1.4;}else if(action==='iso'){yaw=.7;pitch=.65;}else if(action==='in')zoom=clamp(zoom*1.15,.6,2.2);else if(action==='out')zoom=clamp(zoom/1.15,.6,2.2);else if(action==='labels'){labels=!labels;showLabels();button.setAttribute('aria-pressed',String(labels));}else if(action==='explode'){exploded=!exploded;button.setAttribute('aria-pressed',String(exploded));update(parameters,values,time,state);}else if(action==='mode'){viewOnly=!viewOnly;button.setAttribute('aria-pressed',String(viewOnly));}request();
  }
  function pointerleave(){if(down)return;hoveredObject=null;highlight.visible=false;info(null);request();}
  const events={pointerdown,pointermove,pointerup,pointercancel:pointerup,pointerleave,wheel,keydown:key};for(const [name,fn]of Object.entries(events))canvas.addEventListener(name,fn,name==='wheel'?{passive:false}:undefined);controlRoot?.addEventListener('click',toolbar);
  const themeWatch=new MutationObserver(()=>{assembly.labels?.forEach(label=>label.userData.setText?.(label.name));request();});themeWatch.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const contextLost=event=>{event.preventDefault();canvas.dataset.ready='fallback';if(help)help.textContent=text(copy.unavailable,lang);};canvas.addEventListener('webglcontextlost',contextLost);
  draw();
  return {update,getObservation(){return {...assembly.root.userData.observation};},getView(){return {yaw,pitch,zoom,labels,exploded,viewOnly};},snapshot(){draw();return canvas.toDataURL('image/png');},assembly,camera,dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);resize.disconnect();themeWatch.disconnect();for(const[name,fn]of Object.entries(events))canvas.removeEventListener(name,fn);canvas.removeEventListener('webglcontextlost',contextLost);controlRoot?.removeEventListener('click',toolbar);highlight.geometry.dispose();highlight.material.dispose();assembly.dispose();room.dispose();renderer.dispose();renderer.forceContextLoss();}};
}
export function createPreviewRenderer(){
  const canvas=document.createElement('canvas'),renderer=rendererFor(canvas,true),room=studio(renderer,true);renderer.setSize(420,250,false);const camera=new THREE.PerspectiveCamera(35,420/250,.1,100);let disposed=false;
  return {render(target,lab,lang){if(disposed)return;const assembly=buildAssembly(lab,{lang,labels:lab.model==='language',preview:true}),p=lab.model==='language'?{}:parametersFor(lab),v=lab.model==='language'?[]:calculate(lab,p,12);assembly.update(p,v,12,{answer:[]});room.scene.add(assembly.root);const bounds=assemblyBounds(assembly),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),r=Math.max(size.x*.55,size.y*.65,size.z*.65,2.3);camera.position.copy(center).add(new THREE.Vector3(r*1.35,r*1.25,r*2.6));camera.lookAt(center);renderer.render(room.scene,camera);target.width=420;target.height=250;target.getContext('2d').drawImage(canvas,0,0);target.dataset.engine='webgl-render';room.scene.remove(assembly.root);assembly.dispose();},dispose(){disposed=true;room.dispose();renderer.dispose();renderer.forceContextLoss();}};
}
