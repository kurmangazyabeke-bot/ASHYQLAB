import { practicalActive } from '../practical.js';
import { THREE,clamp } from './kit.js';
import { animalCell,plantCell,microscopeBody } from './specimens.js';
import { text,tr } from '../i18n.js';
const tau=Math.PI*2;
function molecule(k,position,parent=k.root,color='rose',size=.16){const g=k.group('molecule',parent);g.position.set(...position);k.ball(size,[0,0,0],color,g);for(const x of[-1,1]){const pos=[x*size*1.5,size,0];k.rod([0,0,0],pos,size*.18,'white',g);k.ball(size*.58,pos,'white',g);}return g;}
function plant(k,x=0,z=0,parent=k.root){const g=k.group('plant',parent);g.position.set(x,.2,z);k.cyl(.38,.5,[0,.25,0],'navy',g,.48);k.cyl(.39,.04,[0,.51,0],'dark',g);k.rod([0,.5,0],[0,2.4,0],.035,'green',g);for(let i=0;i<8;i++){const a=i*2.4,y=.7+i*.2,x=Math.sin(a)*.4,z=Math.cos(a)*.4;k.rod([0,y,0],[x,y+.15,z],.018,'green',g);const leaf=k.ball(.3,[x,y+.22,z],'green',g);leaf.scale.set(1,.16,1.8);leaf.rotation.set(.2,a,.35);}return g;}
export const lifeBuilders={
 microscope(k,c){
  k.plate();const scope=microscopeBody(k,[-1.25,.2,0]);k.pick(scope.focus,'m','Magnification');
  const projection=k.group('calibrated-optical-image'),cell=k.pick(plantCell(k,projection),'s','Cell size');
  k.rod([.65,.35,.65],[1.85,.35,.65],.018,'navy');for(let i=0;i<=8;i++)k.rod([.65+i*.15,.35,.59],[.65+i*.15,.35,.71],.01,'metal');k.text('4 mm',[1.25,.6,.8],.12);
  const caption=k.text(text(tr('Өсімдік жасушасы · кескін','Растительная клетка · изображение','Plant cell · optical image'),c.lang),[.4,3.9,0],.17);
  return(p,v,t,state)=>{const scale=v[0]*.3/1.7;cell.scale.setScalar(scale);projection.position.set(.7+scale*.85,1.15+scale*.625,0);scope.focus.rotation.z=p.m*.03;scope.turret.rotation.y=Math.floor((p.m-40)/100)*Math.PI/2;scope.stage.position.y=1.32+(p.m/400)*.07;caption.userData.setText?.(text(tr('Кескін','Изображение','Image'),c.lang)+' · '+(practicalActive(c.lab,state)?'↔ mm':v[0].toFixed(2)+' mm'));caption.position.set(.7+scale*.85,Math.max(3.9,1.5+scale*1.25),0);};
 },
 osmosis(k,c){
  k.plate();const specimen=animalCell(k,[0,1.6,0],1.15),cell=k.pick(specimen.group,'i','Inside concentration');
  const water=Array.from({length:24},()=>k.ball(.035,[0,1,0],'cyan'));k.pick(k.ring(1.9,.045,[0,.2,0],'blue'),'e','Outside concentration');
  k.text(text(tr('Жартылай өткізгіш мембрана','Полупроницаемая мембрана','Semipermeable membrane'),c.lang),[0,3.4,0],.19);
  return(p,v,t)=>{const r=Math.cbrt(v[0]/100);cell.scale.setScalar(r);const direction=Math.sign(p.i-p.e);water.forEach((b,i)=>{const a=i/24*tau,phase=(i/24+t*.15)%1,rad=1.15*r+(direction>0?1-phase:phase)*.55-.18;b.visible=direction!==0;b.position.set(Math.cos(a)*rad,1.6+Math.sin(a)*rad,Math.sin(i*4)*.45);});};
 },
 photosynthesis(k,c){
  k.plate();const specimen=plant(k,-.4);k.pick(specimen,'c','CO₂ concentration');k.cyl(.95,2.9,[-.4,1.65,0],'glass');const lamp=k.group('grow-light');lamp.position.set(1.8,2.8,0);k.box([1.1,.15,.8],[0,0,0],'navy',lamp);const led=k.box([.95,.02,.65],[0,-.09,0],k.material('#ffe8b2',{emissive:'#f8cf6b',emissiveIntensity:.5}),lamp);k.rod([1.8,.2,0],[1.8,2.8,0]);k.pick(lamp,'l','Light intensity');const bubbles=Array.from({length:18},()=>k.ball(.05,[0,1,0],'cyan'));k.text('light + CO₂ → O₂',[0,3.8,0],.23);return(p,v,t)=>{led.material.emissiveIntensity=p.l/600;bubbles.forEach((b,i)=>{b.visible=i<Math.max(1,v[0]*.18);b.position.set(-.4+Math.sin(i*3)*.6,.5+(t*.3+i*.13)%2.3,Math.cos(i*3)*.5);});};
 },
 enzyme(k,c){
  k.plate();const chamber=k.vessel([0,.2,0],1.2,2,.5,'purple');const enzyme=k.mesh(new THREE.TorusGeometry(.55,.25,12,36,Math.PI*1.6),'purple',[0,1.45,0]);enzyme.rotation.z=.6;k.pick(enzyme,'p','pH');const substrate=molecule(k,[1.5,1.5,0],k.root,'gold',.2);k.pick(chamber.group,'t','Temperature');k.instrument([-2,.2,0],'THERMOSTAT','t','Temperature');k.text('enzyme + substrate ⇌ complex',[0,3.15,0],.19);return(p,v,t)=>{substrate.position.set(1.45-Math.sin(t*.7)**2*1.15,1.45,.05);enzyme.scale.set(1,Math.max(.5,1-(p.t>45?(p.t-45)/70:0)),1);enzyme.rotation.z=.6+(1-clamp(v[0]/100))*.45;};
 },
 circulation(k,c){
  k.plate([0,0,0],[7,.16,4]);const heart=k.group('four-chamber-heart');heart.position.y=.65;
  const chambers=[],valves=[];
  for(const [x,color,side]of [[-.48,'#6b91dc','R'],[.48,'#e46b93','L']]){
    const shell=k.material(color,{transparent:true,opacity:.36,depthWrite:false}),fluid=k.material(color,{roughness:.24,metalness:.04});
    const atrium=k.ball(.39,[x,1.65,0],shell,heart);atrium.scale.set(1,.9,.8);
    const ventricle=k.ball(.51,[x, .87,0],shell,heart);ventricle.scale.set(.86,1.28,.78);ventricle.rotation.z=x>0?-.2:.16;
    const blood=k.ball(.4,[x,.87,0],fluid,heart);blood.scale.set(.8,1.2,.65);chambers.push(blood);
    k.ring(.19,.027,[x,1.3,0],'metal',heart);
    const valve=k.group('atrioventricular-valve',heart);valve.position.set(x,1.3,0);for(let j=0;j<3;j++){const leaflet=k.ball(.115,[Math.cos(j*tau/3)*.07,0,Math.sin(j*tau/3)*.07],'white',valve);leaflet.scale.y=.1;}valves.push(valve);
    k.text(side+'A',[x,1.69,.4],.12,'#314768',heart);k.text(side+'V',[x,.85,.45],.12,'#fff',heart);
  }
  // Independent pulmonary and systemic paths show the two sides of the pump.
  const paths=[
    k.tube([[.48,1.5,0],[.68,3.02,0],[1.35,3.15,0],[2.6,2.4,0],[2.6,.6,0],[1.4,.45,0]],.075,'rose'),
    k.tube([[1.4,.45,0],[-2.6,.45,.3],[-2.6,2.2,.3],[-.48,2.3,0]],.075,'blue'),
    k.tube([[-.48,1.5,0],[-.65,2.8,-.3],[-1.7,2.85,-.3],[-1.8,2.4,-.3]],.065,'blue'),
    k.tube([[-1.8,2.4,-.3],[-1.1,2.1,-.6],[.48,2.3,0]],.065,'rose')
  ];
  k.pick(heart,'f','Heart rate');k.pick(paths[0],'v','Stroke volume');
  const lungs=k.group('pulmonary-exchange');for(const x of [-1.95,-1.65]){const air=k.ball(.22,[x,2.48,-.3],'white',lungs);air.scale.y=1.3;}
  const particles=paths.map(()=>Array.from({length:9},()=>k.ball(.04,[0,0,0],'gold')));
  k.text('Q = HR × SV',[0,3.8,0],.22);k.text(text(tr('Қанайналым сорғысы','Модель кровообращения','Circulation pump model'),c.lang),[0,.22,1.7],.14);
  return(p,v,t)=>{const pulse=Math.sin(t*p.f/60*tau),stroke=.03+p.v/2000;chambers.forEach(b=>b.scale.set(.8*(1+pulse*stroke),1.2*(1+pulse*stroke),.65));valves.forEach(valve=>valve.scale.set(1,1,Math.max(.25,.65+pulse*.4)));particles.forEach((row,j)=>row.forEach((b,i)=>b.position.copy(paths[j].userData.curve.getPointAt((t*v[0]/25+i/row.length)%1))));};
 },
 respiration(k,c){
  k.plate();const lungs=[];for(const x of[-.63,.63]){const lung=k.pick(k.ball(.63,[x,1.6,0],k.material('#eca6bf',{transparent:true,opacity:.7})),'v','Tidal volume');lung.scale.set(.8,1.4,.7);lungs.push(lung);k.tube([[0,3,0],[0,2.5,0],[x,2,0],[x,1.5,0]],.085,'white');}const diaphragm=k.pick(k.cyl(1.6,.08,[0,.6,0],'blue'),'f','Breathing rate');k.cyl(1.65,2.7,[0,1.7,0],'glass');k.text('Minute ventilation = V × f',[0,3.6,0],.2);return(p,v,t)=>{const breath=(Math.sin(t*p.f/60*tau)+1)/2;lungs.forEach(l=>l.scale.set(.75+breath*p.v/2500,1.2+breath*p.v/2000,.7+breath*.2));diaphragm.position.y=.65-breath*.3;};
 },
 genetics(k,c){
  k.plate();const cells=[];for(let i=0;i<4;i++){const x=i%2*1.25-.625,z=Math.floor(i/2)*1.25-.625;k.box([1.17,.16,1.17],[x,.3,z],'navy');cells.push(k.cyl(.42,.3,[x,.6,z],['rose','purple','purple','blue'][i]));k.text(['AA','Aa','Aa','aa'][i],[x,1,z],.2);}k.pick(cells[0],'a','Parent 1');k.pick(cells[3],'b','Parent 2');for(let i=0;i<15;i++){const y=1+i*.13,angle=i*.55;k.ball(.07,[-1.9+Math.cos(angle)*.23,y,Math.sin(angle)*.23],'blue');k.ball(.07,[-1.9-Math.cos(angle)*.23,y,-Math.sin(angle)*.23],'rose');k.rod([-1.9+Math.cos(angle)*.23,y,Math.sin(angle)*.23],[-1.9-Math.cos(angle)*.23,y,-Math.sin(angle)*.23],.018,'metal');}k.text('P(AA) + P(Aa) + P(aa) = 1',[0,3.35,0],.19);return(p,v)=>{const values=[v[0]/100,v[1]/200,v[1]/200,v[2]/100];cells.forEach((m,i)=>{const h=Math.max(.005,values[i]*1.5);m.scale.y=h/.3;m.position.y=.4+h/2;});};
 },
 ecology(k,c){
  k.plate();k.box([4,.16,2.8],[0,.2,0],'green');const population=Array.from({length:60},(_,i)=>{const g=k.group('organism');g.position.set((i%10-4.5)*.35,.3,(Math.floor(i/10)-2.5)*.4);k.rod([0,0,0],[0,.5,0],.02,'green',g);k.ball(.13,[0,.5,0],'green',g);return g;});const fence=k.ring(2.2,.03,[0,.4,0],'metal');k.pick(fence,'k','Carrying capacity');k.pick(population[0],'r','Growth rate');k.text('Logistic population habitat',[0,2.7,0],.2);return(p,v,t)=>{population.forEach((g,i)=>{g.visible=i/60<clamp(v[1]/100);g.scale.y=.7+Math.sin(i+t)*.05;});fence.scale.setScalar(.7+c.norm(p,'k')*.5);};
 },
 diffusion(k,c){
  k.plate();k.box([5,2.5,1.6],[0,1.5,0],'glass');const dots=Array.from({length:60},(_,i)=>k.ball(.04,[0,1.5,0],i%2?'cyan':'rose'));k.pick(dots[0],'size','Particle radius');k.instrument([-2.1,.2,1.2],'°C','temp','Temperature');k.text('xRMS = √(2Dt)',[0,3.3,0],.22);return(p,v,t)=>{const spread=clamp(v[1]/15,.03,2.25);dots.forEach((m,i)=>{const u=(i+.5)/60,z=Math.sqrt(-2*Math.log(u))*Math.cos(i*2.399);m.position.set(clamp(z*spread,-2.35,2.35),.45+(i%10)*.21,Math.sin(i*3+t*.3)*.64);m.scale.setScalar(.6+p.size*.13);});};
 }
};
