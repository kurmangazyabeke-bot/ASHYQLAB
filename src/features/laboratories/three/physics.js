import { THREE,clamp,mix } from './kit.js';
import { BENCH } from './room.js';
import { equipment,solidFor,lightColour } from './equipment.js';
import { practicalActive } from '../practical.js';
const tau=Math.PI*2;
const supplyPorts=(x,z)=>[[x-.425,BENCH+.2,z+.5],[x-.185,BENCH+.2,z+.5]];
export const physicsBuilders={
 density(k,c){
  const e=equipment(k),scale=e.balance(-1.5,.1),cylinder=e.measuringCylinder(.75,0,.62,3,600);
  const sample=k.pick(k.box([.7,.7,.7],[-1.5,1,0],'metal',k.root,'density-sample'),'m','Mass');k.pick(cylinder.group,'v','Displacement volume');
  const twin=k.box([.7,.7,.7],[.75,1,0],'metal');const cord=k.rod([.75,1,0],[.75,3.4,0],.01,'thread');
  return(p)=>{
   const edge=Math.cbrt(p.v)*.1;sample.scale.setScalar(edge/.7);sample.position.set(-1.5,scale.top+edge/2,scale.z);sample.material=twin.material=solidFor(k,p.m/p.v);scale.show(p.m+' g');
   // The same body hangs in the cylinder, so the water level shows its volume: 100 mL of water plus V.
   twin.scale.setScalar(edge/.7);const level=(100+p.v)/600;cylinder.set(level);const y=cylinder.base+Math.max(edge/2+.01,cylinder.height*level-edge*.62);twin.position.y=y;cord.userData.endpoints([.75,y+edge/2,0],[.75,3.55,0]);};
 },
 lever(k,c){
  const H=2.35;k.box([1.5,.12,1.1],[0,BENCH+.06,0],'iron');k.cyl(.05,H-.1,[0,BENCH+H/2,-.16],'metal');k.box([.24,.26,.16],[0,H,-.14],'enamel');const axle=k.cyl(.035,.5,[0,H,.02],'steel');axle.rotation.x=Math.PI/2;
  const arm=k.group('torque-beam');arm.position.y=H;k.box([5,.17,.09],[0,0,0],'wood',arm);for(const x of [-2.46,2.46])k.box([.08,.2,.11],[x,0,0],'brass',arm);
  const nut=k.cyl(.09,.05,[0,0,.09],'brass',arm);nut.rotation.x=Math.PI/2;
  k.scale([1.15,.0,.049],[2.3,.15],{from:0,to:50,major:10,minor:10,vertical:false,parent:arm});k.scale([-1.15,.0,.049],[2.3,.15],{from:50,to:0,major:-10,minor:10,vertical:false,parent:arm});
  const e=equipment(k),sides=['left-weight','counterweight'].map(name=>{const g=k.group(name,arm);k.box([.07,.24,.15],[0,0,0],'steel',g);k.ring(.05,.012,[0,-.16,0],'steel',g,'z');const load=e.weight(g);load.group.position.y=-.18;return {g,load,tag:k.text('200 g',[0,-1.2,.4],.15,'',g)};});
  const [left,right]=sides;k.pick(left.g,'l','Load arm');k.pick(right.g,'r','Force arm');k.pick(left.load.body,'m','Load mass');
  const size=(side,m)=>{const r=clamp(.13*Math.cbrt(m/100),.07,.44);side.load.set(r,r*1.5);side.tag.position.y=-.55-r*1.9;};
  const label=k.text('M₁ = M₂',[0,3.05,0],.22);
  return(p,v,t,state)=>{const manual=practicalActive(c.lab,state),mass=manual?state.practical.counterMass:v[0];left.g.position.x=-p.l*.046;right.g.position.x=p.r*.046;size(left,p.m);size(right,mass);left.tag.userData.setText?.(p.m+' g');right.tag.userData.setText?.(Number(mass.toFixed(1))+' g');const difference=p.m*p.l-mass*p.r;arm.rotation.z=manual?clamp(difference/Math.max(1,p.m*p.l+mass*p.r)*.35,-.18,.18):0;left.g.rotation.z=right.g.rotation.z=-arm.rotation.z;label.userData.setText?.(Math.abs(difference)<1e-7?'M₁ = M₂':difference>0?'M₁ > M₂':'M₁ < M₂');label.userData.touched=true;arm.userData.balance={leftMoment:p.m*p.l,rightMoment:mass*p.r,angle:arm.rotation.z};};
 },
 spring(k,c){
  const e=equipment(k);k.stand(-1.15,3.6,0,k.root,1.45);k.ring(.06,.014,[.1,3.56,0],'steel',k.root,'z');
  const spring=k.spring([.1,1.7,0],[.1,3.5,0],.17,20),load=e.weight(k.root),weight=load.group;k.pick(weight,'f','Pull force');k.pick(spring,'k','Spring stiffness');
  k.box([.42,2.95,.07],[.95,2.1,-.06],'wood');k.box([.7,.1,.5],[.95,BENCH+.05,-.06],'darkWood');k.box([.1,.62,.05],[.95,.4,-.06],'darkWood');k.scale([.95,2.125,-.02],[.36,2.75],{from:110,to:0,major:-10,minor:10,unit:' cm',side:'left'});
  const pointer=k.rod([.1,3.25,0],[.9,3.25,0],.014,'rose');pointer.name='spring-length-pointer';const label=k.text('',[-.55,2,.3],.16);
  return(p,v)=>{const length=(10+v[0])*.025,y=3.5-length;spring.scale.y=length/1.8;spring.position.y=y;weight.position.y=y;load.set(.13+.13*Math.cbrt(p.f/20),.14+.36*p.f/20);weight.visible=p.f>0;pointer.userData.endpoints([.1,y,.02],[.8,y,.02]);pointer.userData.lengthCM=10+v[0];label.position.y=Math.max(.9,y-.25);label.userData.setText?.('F = '+p.f+' N');};
 },
 ohm(k,c){
  const e=equipment(k),supply=k.instrument([-2.05,BENCH,-.25],'DC · V','u','Voltage'),[plus,minus]=supplyPorts(-2.05,-.25);
  const y=e.board(.25,.1,2.1,1,'darkWood');for(const x of [-.55,1.05]){k.cyl(.09,.1,[x,y+.05,.1],'brass');k.cyl(.06,.16,[x,y+.12,.1],x<0?'rose':'dark');k.rod([x,y+.28,.1],[x<0?-.25:.75,y+.28,.1],.02,'metal');k.rod([x,y+.1,.1],[x,y+.29,.1],.025,'brass');}
  // Ceramic power resistor with colour bands; it glows when the dissipated power is high.
  const resistor=k.group('ceramic-resistor');resistor.position.set(.25,y+.28,.1);const ceramic=new THREE.MeshStandardMaterial({color:'#d8c39b',roughness:.55,emissive:'#ff3a0c',emissiveIntensity:0});
  const body=k.lathe([[0,-.55],[.17,-.55],[.215,-.5],[.215,-.34],[.175,-.28],[.175,.28],[.215,.34],[.215,.5],[.17,.55],[0,.55]],ceramic,[0,0,0],resistor);body.rotation.z=Math.PI/2;k.pick(body,'r','Resistance');
  const bands=[-.42,-.15,.05,.42].map((x,i)=>{const r=i%3?.178:.218,m=k.cyl(r,.09,[x,0,0],'rose',resistor);m.rotation.z=Math.PI/2;return m;}),tag=k.print('47 Ω',[.25,y+.005,.48],[.7,.18],k.root,{rotate:[-Math.PI/2,0,0],color:'#f5ead8'});
  const meter=e.dialMeter([2,.2],'A',2.5);
  e.lead(plus,[-.55,y+.14,.1],'rose',.45);e.lead([1.05,y+.14,.1],meter.terminals[0],'rose',.35);e.lead(meter.terminals[1],minus,'dark',.95);k.root.userData.readoutAt=[2.6,BENCH,-1.5];
  const code=['#17191c','#7a4a22','#c9302c','#e07a1f','#f0cf2e','#3a9a50','#2f5fc0','#7b4bb0','#8b9096','#f4f4f2'],paint=bands.map(()=>new THREE.MeshStandardMaterial({roughness:.5}));bands.forEach((b,i)=>{b.material=paint[i];k.own(paint[i]);});k.own(ceramic);paint[3].color.set('#cf9f35');
  return(p,v)=>{const tens=Math.floor(Math.log10(p.r))-1,digits=Math.round(p.r/10**tens);paint[0].color.set(code[Math.floor(digits/10)]);paint[1].color.set(code[digits%10]);paint[2].color.set(code[Math.max(0,tens)]);ceramic.emissiveIntensity=clamp((v[1]-4)/30)*1.1;supply.userData.setText(p.u+' V');tag.userData.setText?.(p.r+' Ω');meter.set(v[0]);};
 },
 heat(k,c){
  const e=equipment(k);k.box([2.3,.34,2],[0,BENCH+.2,0],'white');k.box([2.3,.05,2],[0,BENCH+.04,0],'navy');const ceramic=k.own(new THREE.MeshStandardMaterial({color:'#22252a',roughness:.35,emissive:'#ff2a00',emissiveIntensity:0}));k.cyl(.86,.06,[0,BENCH+.4,-.1],'steel');const coil=k.mesh(new THREE.CylinderGeometry(.8,.8,.05,48),ceramic,[0,BENCH+.43,-.1]);k.pick(coil,'d','Temperature change');
  for(const r of [.3,.5,.7])k.ring(r,.02,[0,BENCH+.455,-.1],ceramic);k.knob([-.6,.3,1.02],'d','Heating');
  const top=BENCH+.47,cup=k.vessel([0,top,-.1],.74,1.9,.7,'#b5dcea');k.pick(cup.group,'m','Water mass');
  k.stand(-1.75,3.35,-.1,k.root,2);const probe=e.thermometer([.25,top+.25,-.1],2.62);k.ring(.06,.02,[.25,3.35,-.1],'rubber');
  const boil=e.bubbles(26,.035),steam=Array.from({length:12},()=>{const m=k.ball(.13,[0,0,0],k.material('#ffffff',{transparent:true,opacity:.13,depthWrite:false,roughness:1}));m.castShadow=false;return m;});
  return(p,v,t)=>{const level=.3+c.norm(p,'m')*.58,warm=c.norm(p,'d');cup.set(level);ceramic.emissiveIntensity=warm*1.5;probe.set(.2+warm*.75);const surface=top+.05+1.85*level;
   boil.forEach((b,i)=>{const q=(t*.5+i*.137)%1;b.visible=warm>.35&&i<26*warm;b.position.set(Math.sin(i*5.1)*.55,top+.08+q*(surface-top-.1),-.1+Math.cos(i*3.7)*.55);b.scale.setScalar(.5+q);});
   steam.forEach((m,i)=>{const q=(t*.22+i/12)%1;m.visible=warm>.6;m.position.set(Math.sin(i*2.1+t*.5)*.35,surface+.15+q*1.3,-.1+Math.cos(i*1.7)*.3);m.scale.setScalar(.6+q*1.6);});};
 },
 optics(k,c){
  // Hartl disc: a graduated circle with a half-round glass body, the classic school refraction set.
  const Y=1.95,R=1.55,e=equipment(k);k.box([1.6,.12,1],[0,BENCH+.06,-.35],'iron');k.cyl(.06,Y,[0,Y/2+.1,-.35],'metal');const plate=k.cyl(R+.06,.05,[0,Y,-.05],'navy');plate.rotation.x=Math.PI/2;
  k.picture((x,w)=>{const m=w/2;x.fillStyle='#fbfaf4';x.beginPath();x.arc(m,m,m,0,tau);x.fill();x.strokeStyle=x.fillStyle='#20262d';x.textAlign='center';x.textBaseline='middle';x.font=`600 ${w*.028}px Arial`;
   for(let d=0;d<360;d++){const a=d*Math.PI/180,l=d%10===0?.06:d%5===0?.04:.022;x.lineWidth=d%10===0?3:1.4;x.beginPath();x.moveTo(m+Math.sin(a)*m*.985,m-Math.cos(a)*m*.985);x.lineTo(m+Math.sin(a)*m*(.985-l),m-Math.cos(a)*m*(.985-l));x.stroke();if(d%10===0){const n=d<=90?d:d<=180?180-d:d<=270?d-180:360-d;x.fillText(String(n),m+Math.sin(a)*m*.87,m-Math.cos(a)*m*.87);}}
   x.setLineDash([14,9]);x.lineWidth=2.5;x.beginPath();x.moveTo(m,m*.2);x.lineTo(m,m*1.8);x.stroke();x.setLineDash([]);x.beginPath();x.moveTo(m*.2,m);x.lineTo(m*1.8,m);x.stroke();},[0,Y,-.02],[R*2,R*2],k.root,{px:1024});
  const half=new THREE.Shape();half.absarc(0,0,.95,Math.PI,tau,false);half.closePath();const tint=k.own(new THREE.MeshPhysicalMaterial({color:'#bfe6ee',transparent:true,depthWrite:false,opacity:.42,roughness:.03,clearcoat:1,envMapIntensity:1.4}));
  const block=k.mesh(new THREE.ExtrudeGeometry(half,{depth:.26,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:48}),tint,[0,Y,-.01]);block.castShadow=false;k.pick(block,'n','Refractive index');
  const source=k.group('laser-source');source.position.set(0,Y,.1);const housing=k.group('laser-body',source);housing.position.y=R+.32;k.box([.3,.72,.3],[0,0,0],'navy',housing);k.cyl(.07,.1,[0,-.4,0],'brass',housing);k.box([.1,.06,.02],[0,.12,.16],'rose',housing);k.pick(housing,'a','Incidence angle');
  const beam=k.own(new THREE.MeshBasicMaterial({color:'#ff2b2b',toneMapped:false})),incoming=k.rod([0,0,0],[0,R,0],.016,beam,source),inside=k.rod([0,0,0],[0,-1,0],.016,beam),outside=k.rod([0,0,0],[0,-1,0],.013,beam),mirror=k.rod([0,0,0],[0,1,0],.007,k.own(new THREE.MeshBasicMaterial({color:'#ff6b6b',transparent:true,opacity:.5})));for(const r of [incoming,inside,outside,mirror])r.castShadow=false;
  const tags=[k.text('',[0,0,0],.15),k.text('',[0,0,0],.15)];
  return(p,v)=>{const a=p.a*Math.PI/180,b=Math.asin(Math.sin(a)/p.n),at=(r,angle,s=1)=>[Math.sin(angle)*r,Y+Math.cos(angle)*r*s,.14];source.rotation.z=a;inside.userData.endpoints([0,Y,.14],at(.95,b,-1));outside.userData.endpoints(at(.95,b,-1),at(R*.98,b,-1));mirror.userData.endpoints([0,Y,.14],at(R*.9,a));tint.color.setHSL(.53-clamp((p.n-1)/1.5)*.08,.3+.3*clamp((p.n-1)/1.5),.82-.22*clamp((p.n-1)/1.5));tint.opacity=.2+.35*clamp((p.n-1)/1.5);
   tags[0].userData.setText?.('α = '+p.a+'°');tags[0].position.set(-Math.sin(a/2)*.62-.16,Y+Math.cos(a/2)*.62,.3);tags[1].userData.setText?.('n = '+p.n);tags[1].position.set(-.55,Y-.45,.42);};
 },
 newton(k,c){
  const e=equipment(k),y=e.track(-3.1,3,{from:0,to:5,major:1,minor:10},{unit:' m'});
  const cart=e.trolley('blue');cart.position.y=y;const slabs=Array.from({length:10},(_,i)=>k.box([.5,.07,.42],[0,.37+i*.075,0],'steel',cart));k.pick(cart,'m','Cart mass');
  const winch=k.group('winch');winch.position.set(3.45,BENCH,0);k.box([.55,.62,.7],[0,.31,0],'enamel',winch);const drum=k.cyl(.16,.5,[-.36,.45,0],'brass',winch);drum.rotation.x=Math.PI/2;k.pick(winch,'f','Driving force');
  const cord=k.rod([-2,.5,0],[3,.5,0],.011,'thread'),force=k.arrow([0,0,0],[1,0,0],'rose'),tag=k.text('',[0,1.6,0],.17);
  for(const s of [0,5]){const x=-2.4+s*.96+.47;k.box([.1,.95,.08],[x,BENCH+.5,-.5],'navy');k.box([.1,.95,.08],[x,BENCH+.5,.5],'navy');k.box([.1,.08,1.08],[x,BENCH+1,0],'navy');k.ball(.03,[x,BENCH+1.05,.5],s?'rose':'green');}
  k.root.userData.readoutAt=[2.2,BENCH,-1.7];const label=k.text('0 m',[0,2.1,0],.18);
  return(p,v,t)=>{const s=Math.min(5,v[2]),x=-2.4+s*.96;cart.position.x=x;slabs.forEach((m,i)=>m.visible=i<Math.round(p.m));drum.rotation.y=-s*6;cord.userData.endpoints([x+.46,y+.26,0],[3.1,y+.28,0]);const top=y+.45+Math.round(p.m)*.075;force.position.set(x+.15,top+.1,0);force.scale.x=.25+p.f*.05;tag.position.set(x+.3,top+.38,0);tag.userData.setText?.('F = '+p.f+' N');
   label.userData.setText?.(v[2]>5+1e-8?'s > 5 m · '+({kk:'өлшеу жолынан тыс',ru:'вне измерительной дорожки',en:'outside measured track'}[c.lang]):`s = ${v[2].toFixed(2)} m · t = ${t.toFixed(1)} s`);};
 },
 pendulum(k,c){
  const P=3.62;k.stand(-1.3,P,0,k.root,1.55);k.box([.16,.16,.16],[0,P,0],'steel');const arc=k.picture((x,w,h)=>{x.fillStyle='#fbfaf4ee';x.beginPath();x.moveTo(w/2,0);x.arc(w/2,0,h*.98,Math.PI*.25,Math.PI*.75);x.fill();x.strokeStyle=x.fillStyle='#20262d';x.font=`600 ${h*.085}px Arial`;x.textAlign='center';for(let d=-45;d<=45;d+=5){const a=d*Math.PI/180;x.lineWidth=d%15?2:4;x.beginPath();x.moveTo(w/2+Math.sin(a)*h*.97,Math.cos(a)*h*.97);x.lineTo(w/2+Math.sin(a)*h*(d%15?.9:.84),Math.cos(a)*h*(d%15?.9:.84));x.stroke();if(d%15===0)x.fillText(Math.abs(d)+'°',w/2+Math.sin(a)*h*.75,Math.cos(a)*h*.76);}},[0,P-.4,-.1],[1.13,.8],k.root,{double:true});
  const pivot=k.group('pendulum-pivot');pivot.position.y=P;const cord=k.rod([0,0,0],[0,-2,0],.009,'thread',pivot),bob=k.pick(k.ball(.17,[0,-2,0],'metal',pivot),'l','Pendulum length');
  k.box([.24,2.75,.05],[1.05,P-1.28,-.25],'wood');k.box([.6,.1,.5],[1.05,BENCH+.05,-.25],'darkWood');k.box([.08,.95,.04],[1.05,.55,-.25],'darkWood');k.scale([1.05,P-1.2,-.22],[.2,2.4],{from:200,to:0,major:-20,minor:10,unit:''});
  const counter=k.text('N = 0',[1.9,2.75,.3],.18);
  return(p,v,t)=>{const length=p.l*1.2;cord.userData.endpoints([0,0,0],[0,-length,0]);bob.position.y=-length;pivot.rotation.z=Math.sin(t*tau/v[0])*Math.PI/18;const cycles=Math.floor(t/v[0]+1e-7);counter.userData.setText?.('N = '+cycles+' / t = '+t.toFixed(2)+' s');k.root.userData.observation={cycles,elapsed:t};};
 },
 waves(k,c){
  const e=equipment(k),L=6,N=180,A=.5,Y=1.35;k.box([.75,.55,.9],[-3.35,BENCH+.29,0],'enamel');k.pick(k.knob([-3.35,.42,.47],'f','Oscillator frequency'),'f','Oscillator frequency');const piston=k.cyl(.04,1.1,[-3,1,0],'metal');k.cyl(.12,.25,[-3,.72,0],'rubber');
  k.box([.5,.1,.9],[3.15,BENCH+.05,0],'iron');const post=k.cyl(.045,1.6,[3.1,.85,0],'metal');k.ring(.06,.016,[3.02,Y,0],'steel',k.root,'z');
  const geometry=new THREE.CylinderGeometry(.032,.032,L,10,N,true);geometry.rotateZ(Math.PI/2);const cord=k.mesh(geometry,'rose',[0,Y,0]),rest=Float32Array.from(geometry.attributes.position.array);cord.castShadow=true;
  const beads=Array.from({length:6},(_,i)=>k.ball(.075,[-3+i*1.2,Y,0],'dark'));
  k.box([6.1,.05,.3],[0,BENCH+.03,1],'wood');k.scale([0,BENCH+.06,1],[6,.24],{from:0,to:6,major:1,minor:10,unit:' m',vertical:false,rotate:[-Math.PI/2,0,0]});
  // Calipers on the ruler mark one wavelength.
  const jaws=[0,1].map(()=>k.box([.05,.42,.34],[0,BENCH+.25,1],'blue'));k.pick(jaws[1],'l','Wavelength');const tag=k.text('λ',[0,.85,1],.17);k.root.userData.readoutAt=[2.6,BENCH,-1.6];
  return(p,v,t)=>{const phase=x=>A*Math.sin((x+3)/p.l*tau-t*p.f*tau),a=geometry.attributes.position.array;for(let i=0;i<a.length;i+=3)a[i+1]=rest[i+1]+phase(rest[i]);geometry.attributes.position.needsUpdate=true;geometry.computeVertexNormals();beads.forEach(b=>b.position.y=Y+phase(b.position.x));piston.position.y=Y-.55+phase(-3);jaws[0].position.x=-2;jaws[1].position.x=-2+p.l;tag.position.x=-2+p.l/2;tag.userData.setText?.('λ = '+p.l+' m');};
 },
 gas(k,c){
  const e=equipment(k),chemistry=c.lab.subject==='chemistry';k.cyl(1.25,.16,[0,BENCH+.08,0],'iron');k.cyl(1.02,.1,[0,BENCH+.2,0],'brass');
  const base=BENCH+.25,tube=k.lathe([[.92,0],[.92,3],[.86,3],[.86,0]],'glass',[0,base,0]);tube.renderOrder=2;k.ring(.92,.045,[0,base+3,0],'metal');for(const a of [.6,2.7,4.2,5.6])k.rod([Math.cos(a)*1.08,BENCH+.1,Math.sin(a)*1.08],[Math.cos(a)*1.08,base+3.06,Math.sin(a)*1.08],.028,'metal');k.ring(1.08,.035,[0,base+3.03,0],'steel');
  const piston=k.group('piston');k.cyl(.85,.16,[0,0,0],'metal',piston);for(const y of [-.045,.045])k.ring(.852,.013,[0,y,0],'rubber',piston);k.cyl(.06,1.5,[0,.8,0],'steel',piston);k.cyl(.3,.09,[0,1.55,0],'navy',piston);k.pick(piston,'v','Gas volume');
  k.scale([0,base+1.465,.93],[.3,2.21],{from:0,to:20,major:5,minor:5,background:'',ink:'#16324a'});
  const gauge=k.instrument([-2.15,BENCH,.1],'kPa',null,'');k.tube([[-1.5,.45,.1],[-1.25,.32,.1],[-.95,.32,0]],.05,'brass');k.knob([1.75,.36,1.15],'t','Temperature').userData.caption?.('T');k.knob([2.45,.36,1.15],'n','n').userData.caption?.('n');
  const flame=k.own(new THREE.MeshStandardMaterial({color:'#7c2414',emissive:'#ff3c00',emissiveIntensity:0,roughness:.6}));k.ring(.97,.05,[0,BENCH+.22,0],flame);const particles=Array.from({length:45},()=>k.ball(.045,[0,1,0],'blue'));
  return(p,v,t)=>{const h=.55+c.norm(p,'v')*2.1;piston.position.y=base+h;flame.emissiveIntensity=clamp((p.t-280)/220)*1.6;gauge.userData.setText((v[0]>=1000?v[0].toFixed(0):v[0].toFixed(1))+' kPa');
   particles.forEach((b,i)=>{b.visible=i<(chemistry?p.n*20:10+p.n*17);b.position.set(Math.sin(i*7+t*p.t*.004)*.74*Math.sqrt((i%9+1)/10),base+.08+(Math.sin(i*3.1+t*p.t*.006)+1)/2*(h-.24),Math.cos(i*4+t*p.t*.003)*.74*Math.sqrt((i%7+1)/8));});};
 },
 coulomb(k,c){
  const U=2,e=equipment(k);k.box([4.7,.09,.5],[1.2,BENCH+.05,0],'wood');k.scale([1,BENCH+.05,.252],[4,.085],{from:0,to:2,major:.2,minor:10,unit:' m',vertical:false});
  const make=(color,key,label)=>{const g=k.group('charged-sphere');k.box([.32,.1,.66],[0,BENCH+.14,0],'navy',g);k.cyl(.035,1.25,[0,.82,0],'glass',g);k.cyl(.06,.08,[0,1.42,0],'rubber',g);const ball=k.pick(k.ball(.13,[0,1.56,0],'metal',g),key,label);const halo=k.ball(.2,[0,1.56,0],k.own(new THREE.MeshBasicMaterial({color,transparent:true,opacity:.2,depthWrite:false})),g);halo.castShadow=false;k.pick(g,key,label);return {g,ball,halo};};
  const left=make('#ff4b5f','q','Charge'),right=make('#ff4b5f','r','Separation');left.g.position.x=-1;
  const plus=Array.from({length:10},(_,i)=>{const a=i*2.4,y=1-2*(i+.5)/10,r=Math.sqrt(1-y*y);return k.text('+',[Math.cos(a)*r*.17,1.56+y*.17,Math.sin(a)*r*.17],.07,'#c81e3a',left.g);});
  const push=[k.arrow([0,0,0],[-1,0,0],'rose'),k.arrow([0,0,0],[1,0,0],'rose')],tag=k.text('',[0,2.3,0],.17);
  // Leaf electroscope: the further apart the leaves, the larger the charge.
  const scope=k.group('electroscope');scope.position.set(-2.35,BENCH,1.25);k.cyl(.34,.08,[0,.04,0],'darkWood',scope);const bulb=k.lathe([[.1,.08],[.42,.3],[.46,.62],[.3,.95],[.1,1.08],[.1,1.2]],'glass',[0,0,0],scope);bulb.renderOrder=2;k.cyl(.11,.1,[0,1.2,0],'rubber',scope);k.rod([0,.72,0],[0,1.4,0],.018,'brass',scope);k.cyl(.2,.03,[0,1.41,0],'brass',scope);const leaves=[-1,1].map(()=>{const leaf=k.group('leaf',scope);leaf.position.set(0,.74,0);k.box([.012,.36,.1],[0,-.18,0],'gold',leaf);return leaf;});
  const fitted=k.instrument([-2.6,BENCH,-.3],'q','q','Charge');k.tube([[-2.1,.5,.15],[-1.7,.25,.35],[-1.2,1.1,.2],[-1.08,1.5,.06]],.02,'rose');
  return(p,v)=>{const d=p.r*U;right.g.position.x=-1+d;left.halo.scale.setScalar(.8+p.q*.14);right.halo.scale.setScalar(.8+p.q*.14);plus.forEach((s,i)=>s.visible=i<p.q);leaves.forEach((leaf,i)=>leaf.rotation.z=(i?1:-1)*(.08+.72*Math.sqrt(p.q/10)));fitted.userData.setText(p.q+' µC');const length=clamp(.12+.16*Math.log10(1+v[0]*100),.12,.85);push[0].position.set(-1,1.92,0);push[1].position.set(-1+d,1.92,0);push.forEach(a=>a.scale.x=length);tag.position.set(-1+d/2,2.25,0);tag.userData.setText?.('r = '+p.r+' m');};
 },
 induction(k,c){
  const e=equipment(k),Y=1.1;k.box([1.7,.1,1.3],[0,BENCH+.05,0],'darkWood');for(const x of [-.62,.62]){const disc=k.lathe([[.5,-.04],[.84,-.04],[.84,.04],[.5,.04],[.5,-.04]],'navy',[x,Y,0]);disc.rotation.z=Math.PI/2;k.box([.1,.5,.7],[x,BENCH+.28,0],'darkWood');}
  const former=k.mesh(new THREE.CylinderGeometry(.5,.5,1.2,40,1,true),k.own(new THREE.MeshStandardMaterial({color:'#e6dcc4',roughness:.8,side:THREE.DoubleSide})),[0,Y,0]);former.rotation.z=Math.PI/2;
  // The winding gets thicker with the number of turns, as on real demonstration coils.
  const layers=[0,1,2].map(i=>{const s=k.spring([-.57,Y,0],[.57,Y,0],.535+i*.055,26);s.material=k.mats.copper;return s;});layers.forEach(s=>k.pick(s,'n','Coil turns'));
  const magnet=k.group('bar-magnet');k.box([.85,.32,.32],[-.425,0,0],'rose',magnet);k.box([.85,.32,.32],[.425,0,0],'blue',magnet);k.print('N',[-.6,0,.165],[.24,.24],magnet,{color:'#fff'});k.print('S',[.6,0,.165],[.24,.24],magnet,{color:'#fff'});magnet.position.set(0,Y,0);k.pick(magnet,'b','Magnetic field');const guide=k.rod([-3,Y,0],[3,Y,0],.02,'glass');
  const meter=e.dialMeter([2.15,.9],'mA',1,k.root,1.1,-1);e.lead([.5,BENCH+.14,.55],meter.terminals[0],'rose',.4);e.lead([-.5,BENCH+.14,.55],meter.terminals[1],'dark',.75);k.knob([-2.1,.36,1.3],'t','Change time').userData.caption?.('Δt');k.root.userData.readoutAt=[2.2,BENCH,-1.5];
  return(p,v,t)=>{const w=1/Math.max(.1,p.t);magnet.position.x=Math.sin(t*w)*1.9-.1;layers.forEach((s,i)=>s.visible=p.n>i*170);const inside=Math.exp(-((magnet.position.x/.9)**2)),swing=Math.cos(t*w)*inside*clamp(.15+.28*Math.log10(1+v[0]*10));meter.set(swing);};
 },
 photoelectric(k,c){
  const e=equipment(k),Y=1.5;k.box([3.1,.12,1.1],[0,BENCH+.06,0],'darkWood');for(const x of [-.8,.8]){k.cyl(.05,.75,[x,.5,0],'metal');k.ring(.1,.03,[x,.85,0],'rubber');}
  const bulb=k.lathe([[0,-1.35],[.14,-1.33],[.2,-1.2],[.34,-1.08],[.62,-.9],[.68,-.6],[.68,.6],[.62,.9],[.34,1.08],[.2,1.2],[.14,1.33],[0,1.35]],'glass',[0,Y,0]);bulb.rotation.z=Math.PI/2;for(const x of [-1,1]){k.cyl(.16,.3,[x*1.38,Y,0],'brass').rotation.z=Math.PI/2;k.rod([x*.85,Y,0],[x*1.3,Y,0],.03,'metal');}
  const cathode=k.own(new THREE.MeshStandardMaterial({color:'#b9a26a',metalness:.9,roughness:.35})),plate=k.cyl(.45,.05,[-.82,Y,0],cathode);plate.rotation.z=Math.PI/2;k.pick(plate,'w','Work function');k.ring(.42,.035,[.82,Y,0],'metal',k.root,'x');
  const lamp=k.group('lamp');lamp.position.set(-1.5,2.95,.55);lamp.rotation.z=-.95;const housing=k.cyl(.27,.85,[0,0,0],'navy',lamp);housing.rotation.z=Math.PI/2;for(let i=0;i<5;i++)k.ring(.275,.02,[-.32+i*.1,0,0],'steel',lamp,'x');k.cyl(.2,.1,[.47,0,0],'brass',lamp).rotation.z=Math.PI/2;k.pick(lamp,'f','Light frequency');k.rod([-1.9,BENCH,.55],[-1.9,2.75,.55],.035,'metal');k.cyl(.3,.07,[-1.9,BENCH+.04,.55],'iron');
  const light=k.own(new THREE.MeshBasicMaterial({color:'#8a35ff',transparent:true,opacity:.5,toneMapped:false,depthWrite:false})),from=[-1.2,2.55,.5],beam=k.rod(from,[-.78,Y,.08],.05,light);beam.castShadow=false;
  const electrons=Array.from({length:14},()=>k.ball(.036,[0,Y,0],'cyan')),meter=e.dialMeter([2.15,.35],'eV',50);e.lead([1.4,.25,.5],meter.terminals[0],'rose',.25);k.root.userData.readoutAt=[2.3,BENCH,-1.5];
  return(p,v,t)=>{light.color.set(lightColour(p.f));light.opacity=p.f>7.9||p.f<4?.3:.75;cathode.color.setHSL(.08+.06*(p.w-1)/4,.5-.09*p.w,.62);meter.set(v[0]);electrons.forEach((b,i)=>{b.visible=v[0]>0;const q=(t*(.25+Math.sqrt(v[0])*.35)+i/14)%1;b.position.set(-.78+q*1.58,Y+Math.sin(i*4)*.3*(1-q*.3),Math.cos(i*4)*.3);});};
 },
 buoyancy(k,c){
  const X=.3,tank=k.vessel([X,BENCH,0],1.05,2.25,.82,'#5fb4d6');k.stand(-1.55,3.9,0,k.root,1.95);k.pick(tank.group,'rho','Fluid density');
  const dynamo=k.group('spring-balance');dynamo.position.set(X,3.35,0);k.cyl(.11,.75,[0,0,0],'glass',dynamo);k.cyl(.12,.12,[0,.4,0],'enamel',dynamo);const rider=k.cyl(.085,.06,[0,0,0],'rose',dynamo);k.scale([0,-.02,.112],[.13,.6],{from:10,to:0,major:-2,minor:5,parent:dynamo,background:'#fdfbf2'});k.ring(.05,.013,[0,.5,0],'steel',dynamo,'z');
  const load=k.pick(k.box([.65,.65,.65],[X,1.25,0],'steel'),'v','Body volume'),cord=k.rod([X,1.7,0],[X,3,0],.01,'thread');const up=k.arrow([0,0,0],[0,1,0],'blue'),down=k.arrow([0,0,0],[0,-1,0],'rose'),tag=k.text('',[-.95,2.6,.6],.17);const surface=BENCH+.047+2.2*.82;k.root.userData.readoutAt=[2.55,BENCH,-.9];
  const words={float:{kk:'қалқиды',ru:'всплывает',en:'floats'},sink:{kk:'батады',ru:'тонет',en:'sinks'},hover:{kk:'жүзіп тұрады',ru:'висит в воде',en:'hovers'}};
  return(p)=>{const s=Math.cbrt(p.v)*.15,density=1000*p.m/p.v,floats=density<p.rho-1e-6,equal=Math.abs(density-p.rho)<1e-6;load.scale.setScalar(s/.65);load.material=solidFor(k,density/1000);tank.liquid.material.opacity=.4+.35*c.norm(p,'rho');
   const y=floats?surface+s*(.5-density/p.rho):Math.max(BENCH+.1+s/2,surface-s/2-.35);load.position.y=y;cord.visible=!floats;cord.userData.endpoints([X,y+s/2,0],[X,2.95,0]);const weight=p.m*.00981,lift=Math.min(weight,p.rho*p.v*1e-6*9.81),pull=floats?0:weight-lift;rider.position.y=.27-clamp(pull/10)*.55;
   up.position.set(X-s*.25,y,s/2+.06);down.position.set(X+s*.25,y,s/2+.06);up.scale.y=.12+lift*.09;down.scale.y=.12+weight*.09;tag.userData.setText?.(words[equal?'hover':floats?'float':'sink'][c.lang]);};
 },
 circuits(k,c){
  const e=equipment(k),H=.42;k.instrument([-2.75,BENCH,-.1],'DC','u','Source voltage');const supply=k.root.children.at(-1);k.box([4.3,.07,2.9],[.8,BENCH+.04,.3],'darkWood');
  const resistors=[0,1].map(i=>{const g=k.group('resistor-'+i);k.box([.95,.05,.42],[0,-.24,0],'white',g);for(const x of [-.4,.4]){k.cyl(.06,.24,[x,-.12,0],'brass',g);}const body=k.lathe([[0,-.3],[.1,-.3],[.135,-.26],[.135,-.17],[.11,-.13],[.11,.13],[.135,.17],[.135,.26],[.1,.3],[0,.3]],k.material('#d8c39b',{roughness:.55}),[0,0,0],g);body.rotation.z=Math.PI/2;k.rod([-.5,0,0],[.5,0,0],.018,'metal',g);[['gold',-.2],[i?'blue':'rose',-.05],['navy',.06],['gold',.2]].forEach(([m,x])=>k.cyl(Math.abs(x)>.15?.138:.113,.05,[x,0,0],m,g).rotation.z=Math.PI/2);const tag=k.text('R',[0,.42,0],.14,'',g);k.pick(g,'r'+(i+1),'Resistance '+(i+1));return {g,tag};});
  const cables=Array.from({length:12},(_,i)=>k.rod([0,0,0],[1,0,0],.026,i<6?'rose':'dark'));const sw=k.group('knife-switch');sw.position.set(-.75,BENCH+.07,1.35);k.box([.75,.08,.42],[0,.04,0],'white',sw);const blade=k.group('blade',sw);blade.position.set(-.25,.12,0);k.box([.55,.03,.08],[.27,0,0],'copper',blade);k.ball(.06,[.6,.02,0],'rubber',blade);k.pick(sw,'mode','Series / parallel',{toggle:true});const mode=k.text('',[-.75,.72,1.35],.14);
  k.root.userData.readoutAt=[2.9,BENCH,-1.75];
  return(p)=>{
    supply.userData.setText?.(p.u+' V');resistors.forEach((r,i)=>r.tag.userData.setText?.('R'+'₁₂'[i]+' = '+p['r'+(i+1)]+' Ω'));mode.userData.setText?.((p.mode?{kk:'параллель',ru:'параллельно',en:'parallel'}:{kk:'тізбектей',ru:'последовательно',en:'series'})[c.lang]);
    const a=[.2,H,p.mode?-.65:0],b=[p.mode?.2:1.8,H,p.mode?.65:0];resistors[0].g.position.set(...a);resistors[1].g.position.set(...b);
    const al=[a[0]-.5,a[1],a[2]],ar=[a[0]+.5,a[1],a[2]],bl=[b[0]-.5,b[1],b[2]],br=[b[0]+.5,b[1],b[2]],left=[-1.15,H,0],right=[2.6,H,0],P=[-2.9,H-.14,.42],M=[-3.17,H-.14,.42];
    const pairs=p.mode?
      [[P,left],[left,[-1.15,H,-.65]],[[-1.15,H,-.65],al],[left,[-1.15,H,.65]],[[-1.15,H,.65],bl],[ar,[2.6,H,-.65]],[[2.6,H,-.65],right],[br,[2.6,H,.65]],[[2.6,H,.65],right],[right,[2.6,H,1.05]],[[2.6,H,1.05],[-3.17,H,1.05]],[[-3.17,H,1.05],M]]:
      [[P,left],[left,al],[ar,bl],[br,right],[right,[2.6,H,1.05]],[[2.6,H,1.05],[-3.17,H,1.05]],[[-3.17,H,1.05],M]];
    cables.forEach((wire,i)=>{wire.visible=i<pairs.length;if(pairs[i])wire.userData.endpoints(...pairs[i]);});blade.rotation.z=p.mode?0:.6;
  };
 },
 heatmix(k,c){
  const e=equipment(k),hot=k.vessel([-2.35,BENCH,.1],.58,1.5,.6,'#dff0f2'),cold=k.vessel([-.85,BENCH,.1],.58,1.5,.6,'#a8d3f0');k.pick(hot.group,'m1','Hot water mass');k.pick(cold.group,'m2','Cold water mass');
  const X=1.25;const shell=new THREE.CylinderGeometry(.98,.94,1.75,48,1,true,-.75,tau-1.5),steel=k.own(new THREE.MeshStandardMaterial({color:'#c9ced3',metalness:1,roughness:.3,side:THREE.DoubleSide}));k.mesh(shell,steel,[X,BENCH+.9,0]);k.cyl(.96,.06,[X,BENCH+.03,0],'navy');const mixCup=k.vessel([X,BENCH+.07,0],.76,1.65,.7,'#c4dfe8');k.ring(.97,.03,[X,BENCH+1.77,0],'steel');
  const probe=e.thermometer([X-.2,BENCH+.35,0],2.3),stir=k.group('stirrer');stir.position.set(X+.25,BENCH+.25,0);k.rod([0,0,0],[0,2.1,0],.022,'metal',stir);k.ring(.2,.018,[0,0,0],'metal',stir);k.box([.14,.22,.06],[0,2.15,0],'darkWood',stir);k.pick(stir,'t2','Cold water temperature');
  const probes=[e.thermometer([-2.2,BENCH+.1,.1],1.8),e.thermometer([-.7,BENCH+.1,.1],1.8)];k.pick(probes[0].group,'t1','Hot water temperature');const tags=[[-2.35,.6],[-.85,.6],[X,1]].map(([x,z])=>k.text('',[x,2.45,z*.4],.15));const steam=Array.from({length:8},()=>{const m=k.ball(.11,[0,0,0],k.material('#ffffff',{transparent:true,opacity:.14,depthWrite:false,roughness:1}));m.castShadow=false;return m;});k.root.userData.readoutAt=[2.95,BENCH,-1.2];
  return(p,v,t)=>{hot.set(.2+c.norm(p,'m1')*.65);cold.set(.2+c.norm(p,'m2')*.65);mixCup.set(clamp((p.m1+p.m2)/4.3,.15,.93));mixCup.liquid.material.color.setHSL(.55-clamp((v[0]-5)/85)*.5,.45,.72);probes[0].set(p.t1/100);probes[1].set(p.t2/100);probe.set(v[0]/100);stir.position.y=BENCH+.3+Math.sin(t*4)*.12;tags[0].userData.setText?.(p.t1+' °C');tags[1].userData.setText?.(p.t2+' °C');tags[2].userData.setText?.('T = '+v[0].toFixed(1)+' °C');tags[2].position.y=3.05;steam.forEach((m,i)=>{const q=(t*.25+i/8)%1;m.visible=p.t1>55;m.position.set(-2.35+Math.sin(i*2+t*.4)*.25,1.5+q*.9,.1+Math.cos(i*1.7)*.2);m.scale.setScalar(.5+q*1.3);});};
 },
 lens(k,c){
  const Y=1.5,e=equipment(k),top=e.track(-3.1,3.1,null);k.scale([0,BENCH+.12,.338],[6.2,.11],{from:0,to:100,major:10,minor:10,vertical:false});
  const rider=()=>{const g=k.group('optical-carriage');k.box([.3,.16,.74],[0,top+.05,0],'navy',g);k.cyl(.035,.5,[0,top+.3,0],'metal',g);k.cyl(.04,.1,[0,top+.07,.42],'brass',g).rotation.x=Math.PI/2;return g;};
  rider();const lens=k.pick(k.ball(.65,[0,Y,0],'glass'),'f','Focal length');lens.scale.set(.16,1.25,1.25);k.ring(.83,.05,[0,Y,0],'navy',k.root,'x');
  const object=rider();k.pick(object,'d','Object distance');const wax=k.cyl(.07,1,[0,0,0],'paper',object),glow=k.own(new THREE.MeshBasicMaterial({color:'#ffb43c',toneMapped:false})),core=k.own(new THREE.MeshBasicMaterial({color:'#fff3c4',toneMapped:false})),tongue=[[0,0],[.05,.03],[.065,.09],[.04,.18],[.012,.27],[0,.3]],flame=k.lathe(tongue,glow,[0,0,0],object,20);flame.castShadow=false;
  const screen=rider();k.box([.05,2.3,1.7],[0,Y,0],'paper',screen);k.box([.07,2.38,.06],[0,Y,.87],'navy',screen);k.box([.07,2.38,.06],[0,Y,-.87],'navy',screen);
  // The image on the screen is the same candle, inverted and resized by the magnification.
  const image=k.group('inverted-image',screen);const ghost=k.own(new THREE.MeshBasicMaterial({color:'#b9a78a'}));k.box([.01,1,.1],[0,.5,0],ghost,image);const spot=k.lathe(tongue,glow,[0,1,0],image,20);spot.scale.set(.3,1,1);
  const ray=k.own(new THREE.MeshBasicMaterial({color:'#ff9a1f',toneMapped:false})),ray2=k.own(new THREE.MeshBasicMaterial({color:'#e23b56',toneMapped:false})),rays=Array.from({length:4},(_,i)=>{const r=k.rod([0,1,0],[1,1,0],.011,i<2?ray:ray2);r.castShadow=false;return r;});const axis=k.rod([-3,Y,0],[3,Y,0],.005,'steel');const focus=[-1,1].map(s=>k.ball(.04,[s,Y,0],'rose'));const tag=k.text('F',[0,0,0],.13);k.root.userData.readoutAt=[2.4,BENCH,-1.9];
  return(p,v)=>{const s=2.7/Math.max(p.d,v[0],30),height=.85/Math.max(1,v[1]),ox=-p.d*s,ix=v[0]*s,oy=Y+height;object.position.x=ox;const iy=Y-height*v[1];
   wax.scale.y=Math.max(.01,oy-.16-.72);wax.position.set(0,oy-.16-wax.scale.y/2,0);flame.position.y=oy-.2;flame.scale.setScalar(.7);
   screen.position.x=ix;image.position.set(-.035,Y,0);const size=height*v[1];image.scale.set(1,-size,Math.max(.1,v[1]*.8));spot.scale.set(.3,.25/Math.max(.2,size)*Math.min(1,v[1]),1);spot.position.y=.72;lens.scale.x=.3/Math.sqrt(p.f/5);focus.forEach((b,i)=>b.position.x=(i?1:-1)*p.f*s);tag.position.set(p.f*s,Y-.25,.1);
   rays[0].userData.endpoints([ox,oy,0],[0,oy,0]);rays[1].userData.endpoints([0,oy,0],[ix,iy,0]);rays[2].userData.endpoints([ox,oy,0],[0,Y,0]);rays[3].userData.endpoints([0,Y,0],[ix,iy,0]);};
 },
 capacitor(k,c){
  const e=equipment(k),supply=k.instrument([-2.35,BENCH,-.2],'DC','u','Source voltage'),[plus,minus]=supplyPorts(-2.35,-.2);k.box([1.9,.09,1.3],[0,BENCH+.05,0],'darkWood');
  const plates=[-1,1].map(side=>{const g=k.group('capacitor-plate');k.cyl(.04,.75,[0,.5,0],'glass',g);k.box([.2,.08,.4],[0,BENCH+.13,0],'navy',g);const disc=k.cyl(.68,.05,[0,1.5,0],'metal',g);disc.rotation.z=Math.PI/2;k.cyl(.07,.12,[side*.07,1.5,0],'brass',g).rotation.z=Math.PI/2;k.pick(g,'c','Capacitance');return g;});
  const res=k.group('resistor');res.position.set(-1.1,.34,1);const body=k.cyl(.11,.55,[0,0,0],k.material('#d8c39b',{roughness:.55}),res);body.rotation.z=Math.PI/2;k.rod([-.5,0,0],[.5,0,0],.02,'metal',res);['rose','navy','gold'].forEach((m,i)=>k.cyl(.113,.05,[-.15+i*.14,0,0],m,res).rotation.z=Math.PI/2);k.box([.9,.06,.35],[0,-.2,0],'white',res);for(const x of [-.38,.38])k.cyl(.045,.2,[x,-.1,0],'brass',res);k.pick(res,'r','Resistance');
  k.tube([plus,[plus[0],.2,.7],[-1.9,.3,1],[-1.55,.34,1]],.024,'rose');const wireA=k.tube([[-.6,.34,1],[-.35,.35,.7],[-.45,1.1,.25],[-.28,1.5,0]],.024,'rose');const meter=e.dialMeter([1.85,.55],'V',24);k.tube([[.28,1.5,0],[.7,1.1,.4],[.9,.2,.9],meter.terminals[0]],.024,'dark');e.lead(meter.terminals[0],minus,'dark',.9);
  const signs=Array.from({length:16},(_,i)=>k.text(i<8?'+':'−',[0,0,0],.1,i<8?'#c81e3a':'#1e4fb0'));k.root.userData.readoutAt=[2.5,BENCH,-1.5];
  return(p,v)=>{const gap=.1+.2*(1-c.norm(p,'c'));plates.forEach((g,i)=>g.position.x=(i?1:-1)*gap);signs.forEach((b,i)=>{const side=i<8?-1:1,n=i%8,a=n/8*tau;b.visible=n<8*v[0]/p.u;b.position.set(side*(gap+.09),1.5+Math.sin(a)*.48,Math.cos(a)*.48);});supply.userData.setText(p.u+' V');meter.set(v[0]);};
 },
 decay(k,c){
  const e=equipment(k);k.box([2.9,.1,2.9],[-.7,BENCH+.05,0],'navy');k.box([2.7,.04,2.7],[-.7,BENCH+.11,0],'paper');const atoms=Array.from({length:100},(_,i)=>k.ball(.105,[-1.87+(i%10)*.26,BENCH+.23,-1.17+Math.floor(i/10)*.26],'gold'));
  const hot=k.own(new THREE.MeshStandardMaterial({color:'#8fd14a',emissive:'#3fae1b',emissiveIntensity:.55,roughness:.35})),spent=k.material('#8b8f94',{roughness:.7,metalness:.1});
  // Geiger counter with a handheld tube aimed at the sample.
  const counter=k.instrument([2.1,BENCH,.55],'N','half','Half-life');const tube=k.group('geiger-tube');tube.position.set(.85,.85,-.1);tube.rotation.z=.35;k.cyl(.13,.95,[0,0,0],'metal',tube).rotation.z=Math.PI/2;k.cyl(.135,.05,[-.48,0,0],'brass',tube).rotation.z=Math.PI/2;k.tube([[1.3,1.02,-.1],[1.7,1.2,0],[1.9,.95,.3],[1.7,.3,1.05]],.03,'rubber');k.box([.2,.5,.3],[.95,.35,-.1],'navy');k.root.userData.readoutAt=[2.2,BENCH,-1.35];
  const order=Array.from({length:100},(_,i)=>(i*37+11)%100);const sparks=Array.from({length:8},()=>k.ball(.03,[0,0,0],hot));
  return(p,v,t)=>{const fraction=v[0]/p.n;atoms.forEach((b,i)=>{const live=order[i]/100<fraction;b.material=live?hot:spent;b.scale.setScalar(live?1:.8);});sparks.forEach((s,i)=>{const q=(t*1.3+i/8)%1;s.visible=t>0&&i<8*fraction;s.position.set(mix(-1.2+(i%4)*.4,.4,q),mix(.35,.72,q),mix((i-4)*.25,-.1,q));});counter.userData.setText('N = '+v[0].toFixed(0));};
 }
};
