import { practicalActive } from '../practical.js';
import { THREE,clamp } from './kit.js';
import { BENCH } from './room.js';
import { animalCell,plantCell,microscopeBody } from './specimens.js';
import { text,tr } from '../i18n.js';
import { equipment } from './equipment.js';
const tau=Math.PI*2;
function molecule(k,position,parent=k.root,color='rose',size=.16){const g=k.group('molecule',parent);g.position.set(...position);k.ball(size,[0,0,0],color,g);for(const x of[-1,1]){const pos=[x*size*1.5,size,0];k.rod([0,0,0],pos,size*.18,'white',g);k.ball(size*.58,pos,'white',g);}return g;}
/** A single leaf blade: pointed outline, slight fold along the midrib. */
function leaf(k,parent,mat){
  const o=new THREE.Shape();o.moveTo(0,0);o.bezierCurveTo(.2,.12,.24,.42,0,.78);o.bezierCurveTo(-.24,.42,-.2,.12,0,0);
  const g=new THREE.ShapeGeometry(o,14),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.abs(p.getX(i))*.45-p.getY(i)**2*.28);g.computeVertexNormals();
  return k.mesh(g,mat,[0,0,0],parent);
}
function plant(k,x=0,z=0,parent=k.root){
  const g=k.group('plant',parent);g.position.set(x,BENCH,z);
  k.lathe([[0,0],[.3,0],[.4,.5],[.47,.5],[.47,.62],[.4,.62],[.38,.55],[0,.55]],k.material('#b5643c',{roughness:.85,metalness:0}),[0,0,0],g);k.cyl(.38,.03,[0,.56,0],k.material('#35261c',{roughness:1,metalness:0}),g);
  k.tube([[0,.5,0],[.05,1.1,.03],[-.04,1.7,-.03],[.02,2.3,0]],.032,k.material('#5b8a3c',{roughness:.6,metalness:0}),g);
  const mats=['#3f8a3a','#4f9c42','#34772f'].map(color=>k.material(color,{roughness:.5,metalness:0,side:THREE.DoubleSide}));
  for(let i=0;i<14;i++){const a=i*2.4,y=.75+i*.115,holder=k.group('leaf',g);holder.position.set(0,y,0);holder.rotation.y=a;const blade=leaf(k,holder,mats[i%3]);blade.rotation.x=1.05-i*.035;blade.position.z=.04;blade.scale.setScalar(.98-i*.03);}
  return g;
}
export const lifeBuilders={
 microscope(k,c){
  k.plate();const scope=microscopeBody(k,[-1.25,.2,0]);k.pick(scope.focus,'m','Magnification');
  const projection=k.group('calibrated-optical-image'),cell=k.pick(plantCell(k,projection),'s','Cell size');
  k.rod([.65,.35,.65],[1.85,.35,.65],.018,'navy');for(let i=0;i<=8;i++)k.rod([.65+i*.15,.35,.59],[.65+i*.15,.35,.71],.01,'metal');k.text('4 mm',[1.25,.6,.8],.12);
  const caption=k.text(text(tr('Өсімдік жасушасы · кескін','Растительная клетка · изображение','Plant cell · optical image'),c.lang),[.4,3.9,0],.17);
  return(p,v,t,state)=>{const scale=v[0]*.3/1.7;cell.scale.setScalar(scale);projection.position.set(.7+scale*.85,1.15+scale*.625,0);scope.focus.rotation.z=p.m*.03;scope.turret.rotation.y=Math.floor((p.m-40)/100)*Math.PI/2;scope.stage.position.y=1.32+(p.m/400)*.07;caption.userData.setText?.(text(tr('Кескін','Изображение','Image'),c.lang)+' · '+(practicalActive(c.lab,state)?'↔ mm':v[0].toFixed(2)+' mm'));caption.position.set(.7+scale*.85,Math.max(3.9,1.5+scale*1.25),0);};
 },
 osmosis(k,c){
  k.plate();equipment(k).magnifier([.95,1.75,-.1],1.5);const beaker=k.vessel([-1.75,BENCH,.2],.72,1.7,.8,'cyan');beaker.liquid.material.opacity=.3;k.pick(beaker.group,'e','Outside concentration');const potato=k.box([.42,1.15,.42],[-1.75,BENCH+.66,.2],k.material('#ecd58c',{roughness:.75,metalness:0}));const specimen=animalCell(k,[.95,1.75,0],1.05),cell=k.pick(specimen.group,'i','Inside concentration');
  const water=Array.from({length:24},()=>k.ball(.035,[0,1,0],'cyan'));
  k.text(text(tr('Жартылай өткізгіш мембрана','Полупроницаемая мембрана','Semipermeable membrane'),c.lang),[0,3.4,0],.19);
  return(p,v,t)=>{const r=Math.cbrt(v[0]/100);cell.scale.setScalar(r);potato.scale.setScalar(r);potato.position.y=BENCH+.08+.575*r;const direction=Math.sign(p.i-p.e);water.forEach((b,i)=>{const a=i/24*tau,phase=(i/24+t*.15)%1,rad=1.05*r+(direction>0?1-phase:phase)*.55-.18;b.visible=direction!==0;b.position.set(.95+Math.cos(a)*rad,1.75+Math.sin(a)*rad,Math.sin(i*4)*.45);});};
 },
 photosynthesis(k,c){
  k.plate();const specimen=plant(k,-.4);k.pick(specimen,'c','CO₂ concentration');const bell=k.lathe([[1.02,0],[1.02,2.35],[.9,2.75],[.55,2.98],[.12,3.05],[.08,3.12],[.13,3.2],[0,3.24]],'glass',[-.4,BENCH+.06,0]);bell.renderOrder=3;k.cyl(1.2,.06,[-.4,BENCH+.03,0],'darkWood');const lamp=k.group('grow-light');lamp.position.set(1.8,2.8,0);k.box([1.1,.15,.8],[0,0,0],'navy',lamp);const led=k.box([.95,.02,.65],[0,-.09,0],k.material('#ffe8b2',{emissive:'#f8cf6b',emissiveIntensity:.5}),lamp);k.rod([2.1,.2,-.5],[2.1,2.9,-.5],.035,'metal');k.cyl(.35,.07,[2.1,BENCH+.04,-.5],'iron');k.rod([2.1,2.84,-.5],[1.8,2.86,0],.03,'metal');lamp.rotation.z=.5;k.pick(lamp,'l','Light intensity');const bubbles=Array.from({length:18},()=>k.ball(.05,[0,1,0],'cyan'));k.text('light + CO₂ → O₂',[0,3.8,0],.23);return(p,v,t)=>{led.material.emissiveIntensity=p.l/600;bubbles.forEach((b,i)=>{b.visible=i<Math.max(1,v[0]*.18);b.position.set(-.4+Math.sin(i*3)*.6,.5+(t*.3+i*.13)%2.3,Math.cos(i*3)*.5);});};
 },
 enzyme(k,c){
  k.plate();const e=equipment(k);k.box([2,.16,1.9],[-.45,BENCH+.09,0],'white');k.cyl(.85,.04,[-.45,BENCH+.19,0],'iron');const chamber=k.vessel([-.45,BENCH+.21,0],.82,1.25,.7,'cyan');const tubes=[-.38,0,.38].map((x,i)=>e.tube(x-.45,BENCH+.32,i===1?.25:-.12,.13,1.5,'#2b3a86'));e.magnifier([1.65,1.75,-.1],1.05);const enzyme=k.mesh(new THREE.TorusGeometry(.45,.21,16,40,Math.PI*1.6),k.material('#8d6fd1',{roughness:.6,metalness:0}),[1.45,1.75,0]);const starch=new THREE.Color('#26327d'),sugar=new THREE.Color('#e9d79a');enzyme.rotation.z=.6;k.pick(enzyme,'p','pH');const substrate=molecule(k,[2.3,1.75,0],k.root,'gold',.14);k.pick(chamber.group,'t','Temperature');k.instrument([-2.3,BENCH,0],'THERMOSTAT','t','Temperature');k.text('enzyme + substrate ⇌ complex',[0,3.15,0],.19);return(p,v,t)=>{tubes.forEach(tube=>tube.liquid.material.color.copy(starch).lerp(sugar,clamp(v[0]/100)));substrate.position.set(2.35-Math.sin(t*.7)**2*.85,1.75,.05);enzyme.scale.set(1,Math.max(.5,1-(p.t>45?(p.t-45)/70:0)),1);enzyme.rotation.z=.6+(1-clamp(v[0]/100))*.45;};
 },
 circulation(k,c){
  k.plate([0,0,0],[7,.16,4]);const heart=k.group('four-chamber-heart');heart.position.y=.65;
  // Demonstration model on a wooden foot, like the one in a biology classroom.
  k.cyl(.75,.1,[0,BENCH+.05,0],'darkWood');k.rod([0,BENCH+.1,-.12],[0,1.25,-.12],.05,'steel');for(const [x,z]of[[-2.6,.3],[2.6,0]]){k.cyl(.26,.05,[x,BENCH+.03,z],'darkWood');k.rod([x,BENCH,z],[x,.65,z],.03,'steel');}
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
  k.plate();const lungs=[];for(const x of[-.63,.63]){const lung=k.pick(k.ball(.63,[x,1.6,0],k.material('#d9838c',{roughness:.45,metalness:0})),'v','Tidal volume');lung.scale.set(.8,1.4,.7);lungs.push(lung);k.tube([[0,3,0],[0,2.5,0],[x,2,0],[x,1.5,0]],.085,'white');}const diaphragm=k.pick(k.cyl(1.56,.07,[0,.6,0],k.material('#b8473f',{roughness:.7,metalness:0})),'f','Breathing rate');const jar=k.lathe([[1.62,0],[1.62,1.75],[1.5,2.25],[1.05,2.65],[.35,2.82],[.2,2.9],[.2,3.05]],'glass',[0,.3,0]);jar.renderOrder=3;k.cyl(.2,.24,[0,3.3,0],'rubber');for(const a of [.5,2.6,4.7])k.cyl(.06,.24,[Math.cos(a)*1.55,.19,Math.sin(a)*1.55],'rubber');k.ring(1.62,.05,[0,.32,0],'rubber');k.text('Minute ventilation = V × f',[0,3.6,0],.2);return(p,v,t)=>{const breath=(Math.sin(t*p.f/60*tau)+1)/2;lungs.forEach(l=>l.scale.set(.75+breath*p.v/2500,1.2+breath*p.v/2000,.7+breath*.2));diaphragm.position.y=.65-breath*.3;};
 },
 genetics(k,c){
  k.plate();const e=equipment(k),pea={yellow:k.material('#e3bd3b',{roughness:.45,metalness:0}),green:k.material('#5f9a3a',{roughness:.45,metalness:0})},peas=[];k.box([2.7,.12,2.7],[0,BENCH+.07,0],'wood');const cells=[];for(let i=0;i<4;i++){const x=i%2*1.25-.625,z=Math.floor(i/2)*1.25-.625;k.box([1.17,.16,1.17],[x,.3,z],'navy');cells.push(k.cyl(.42,.3,[x,.6,z],'paper'));peas.push(k.mesh(e.peaGeometry(.26,false),i===3?pea.green:pea.yellow,[x,1,z]));k.text(['AA','Aa','Aa','aa'][i],[x+.34,.5,z+.5],.13);}k.pick(cells[0],'a','Parent 1');k.pick(cells[3],'b','Parent 2');for(let i=0;i<15;i++){const y=1+i*.13,angle=i*.55;k.ball(.07,[-1.9+Math.cos(angle)*.23,y,Math.sin(angle)*.23],'blue');k.ball(.07,[-1.9-Math.cos(angle)*.23,y,-Math.sin(angle)*.23],'rose');k.rod([-1.9+Math.cos(angle)*.23,y,Math.sin(angle)*.23],[-1.9-Math.cos(angle)*.23,y,-Math.sin(angle)*.23],.018,'metal');}k.text('P(AA) + P(Aa) + P(aa) = 1',[0,3.35,0],.19);return(p,v)=>{const values=[v[0]/100,v[1]/200,v[1]/200,v[2]/100];cells.forEach((m,i)=>{const h=Math.max(.005,values[i]*1.5);m.scale.y=h/.3;m.position.y=.4+h/2;peas[i].visible=values[i]>0;peas[i].position.y=.4+h+.25;});};
 },
 ecology(k,c){
  k.plate();k.box([4.3,.22,3.1],[0,BENCH+.11,0],k.material('#5a4330',{roughness:1,metalness:0}));k.box([4.2,.03,3],[0,BENCH+.23,0],k.material('#6d8f45',{roughness:1,metalness:0}));for(const [w,d,x,z]of [[4.4,.04,0,1.57],[4.4,.04,0,-1.57],[.04,3.1,2.18,0],[.04,3.1,-2.18,0]])k.box([w,1.3,d],[x,BENCH+.65,z],'glass');for(const x of [-2.18,2.18])for(const z of [-1.57,1.57])k.box([.08,1.34,.08],[x,BENCH+.67,z],'navy');const tuft=new THREE.ConeGeometry(.018,.2,4),grass=k.instances(tuft,500,k.material('#5b9440',{roughness:.9,metalness:0}),'grass'),dummy=new THREE.Object3D();for(let i=0;i<500;i++){dummy.position.set(Math.sin(i*12.99)*2.05,BENCH+.33,Math.sin(i*78.23)*1.42);dummy.rotation.set(Math.sin(i)*.3,i,Math.cos(i*3)*.3);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);}
  const fur=['#b59470','#8c8378','#d8cfc2'].map(color=>k.material(color,{roughness:.95,metalness:0}));const population=Array.from({length:60},(_,i)=>{const g=k.group('organism'),m=fur[i%3];g.position.set(((i*7)%10-4.5)*.42+Math.sin(i*5)*.07,BENCH+.25,(Math.floor(i/10)-2.5)*.46+Math.cos(i*3)*.07);g.rotation.y=i*2.4;const body=k.ball(.085,[0,.08,0],m,g);body.scale.set(1.45,1,.95);k.ball(.06,[.13,.15,0],m,g);k.ball(.032,[-.13,.1,0],'white',g);for(const z of[-.025,.025]){const ear=k.ball(.03,[.11,.24,z],m,g);ear.scale.set(.5,2.1,.4);ear.rotation.z=.25;}return g;});const fence=k.ring(1.45,.022,[0,.34,0],'rose');k.pick(fence,'k','Carrying capacity');k.pick(population[0],'r','Growth rate');k.text('Logistic population habitat',[0,2.7,0],.2);return(p,v,t)=>{population.forEach((g,i)=>{g.visible=i/60<clamp(v[1]/100);g.scale.y=1+Math.sin(i+t*3)*.05;});fence.scale.setScalar(.35+c.norm(p,'k')*.65);};
 },
 diffusion(k,c){
  k.plate();k.box([5,2.6,1.6],[0,1.4,0],'glass');k.box([5.2,.08,1.8],[0,.11,0],'navy');const water=k.box([4.9,2.1,1.5],[0,1.2,0],k.liquidOf('#bfe3ee',.28));water.castShadow=false;water.renderOrder=1;k.stand(-1.35,3.6,-.1,k.root,1.35);const dropper=k.lathe([[.02,0],[.05,.25],[.07,.3],[.07,.95],[.05,1]],'glass',[0,2.75,-.1]);dropper.renderOrder=2;k.ball(.14,[0,3.85,-.1],'rose').scale.y=1.5;k.ball(.045,[0,2.68,-.1],'rose');const dots=Array.from({length:60},(_,i)=>k.ball(.04,[0,1.5,0],'rose'));k.pick(dots[0],'size','Particle radius');k.instrument([-1.9,BENCH,1.5],'°C','temp','Temperature');k.text('xRMS = √(2Dt)',[0,3.3,0],.22);return(p,v,t)=>{const spread=clamp(v[1]/15,.03,2.25);dots.forEach((m,i)=>{const u=(i+.5)/60,z=Math.sqrt(-2*Math.log(u))*Math.cos(i*2.399);m.position.set(clamp(z*spread,-2.35,2.35),.45+(i%10)*.21,Math.sin(i*3+t*.3)*.64);m.scale.setScalar(.6+p.size*.13);});};
 }
};
