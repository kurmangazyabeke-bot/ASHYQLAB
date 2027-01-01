import { THREE,clamp,mix,palette } from './kit.js';
import { practicalActive } from '../practical.js';
const tau=Math.PI*2;
export const physicsBuilders={
 density(k,c){
  const {box,cyl,rod,vessel,pick,text}=k;k.plate();
  box([2,.22,1.6],[-1.6,.2,0],'navy');cyl(.65,.12,[-1.6,.48,0],'metal');rod([-1.6,.3,-.4],[-1.6,.48,0]);const sample=pick(box([.7,.7,.7],[-1.6,.9,0],'gold'),'m','Mass');
  const cup=vessel([1.2,.18,0],.68,2.3,.5);pick(cup.group,'v','Displacement volume');text('m / V',[-.1,3.15,0],.24);return(p)=>{sample.scale.setScalar(Math.cbrt(p.v)*.12);cup.set(.18+c.norm(p,'v')*.67);};
 },
 lever(k,c){
  k.plate();k.mesh(new THREE.ConeGeometry(.4,1.2,4),'navy',[0,.9,0]);const arm=k.group('torque-beam');arm.position.y=1.5;k.box([5,.12,.28],[0,0,0],'metal',arm);for(let i=-10;i<=10;i++)k.box([.016,.045,.3],[i*.23,.04,0],'navy',arm);
  const left=k.group('left-weight',arm),right=k.group('counterweight',arm);for(const g of[left,right]){k.rod([0,0,0],[0,-.65,0],.018,'metal',g);k.cyl(.3,.28,[0,-.8,0],'gold',g);}k.pick(left,'l','Load arm');k.pick(right,'r','Force arm');k.pick(left.children[1],'m','Load mass');const balanceLabel=k.text('M₁ = M₂',[0,2.3,0],.22);
  const leftLabel=k.text('200 g',[0,-1.08,.3],.12,'#314768',left),rightLabel=k.text('400 g',[0,-1.08,.3],.12,'#314768',right);
  return(p,v,t,state)=>{const manual=practicalActive(c.lab,state),mass=manual?state.practical.counterMass:v[0];left.position.x=-p.l*.046;right.position.x=p.r*.046;leftLabel.userData.setText?.(p.m+' g');rightLabel.userData.setText?.(Number(mass.toFixed(1))+' g');const difference=p.m*p.l-mass*p.r;arm.rotation.z=manual?clamp(difference/Math.max(1,p.m*p.l+mass*p.r)*.35,-.18,.18):0;left.rotation.z=right.rotation.z=-arm.rotation.z;balanceLabel.userData.setText?.(Math.abs(difference)<1e-7?'M₁ = M₂':difference>0?'M₁ > M₂':'M₁ < M₂');arm.userData.balance={leftMoment:p.m*p.l,rightMoment:mass*p.r,angle:arm.rotation.z};};
 },
 spring(k,c){
  k.plate();k.stand(-1,3.6);const spring=k.spring([.1,1.7,0],[.1,3.5,0],.22,14);const weight=k.pick(k.cyl(.36,.5,[.1,1.3,0],'gold'),'f','Pull force');k.knob([-1.5,.3,1.2],'f','Force');k.rod([1,.55,0],[1,3.6,0],.025);for(let cm=0;cm<=110;cm+=5){const y=3.5-cm*.025;k.rod([cm%20===0?.86:.93,y,0],[1.1,y,0],.009);if(cm%20===0)k.text(cm,[1.35,y,0],.1);}k.text('cm',[1.35,3.8,0],.13);k.pick(spring,'k','Spring stiffness');const pointer=k.rod([.4,3.25,0],[1.05,3.25,0],.025,'rose');pointer.name='spring-length-pointer';
  return(p,v)=>{const length=(10+v[0])*.025;spring.scale.y=length/1.8;spring.position.y=3.5-length;weight.position.y=3.5-length-.3;weight.visible=p.f>0;pointer.userData.endpoints([.4,3.5-length,0],[1.05,3.5-length,0]);pointer.userData.lengthCM=10+v[0];};
 },
 ohm(k,c){
  k.plate();k.instrument([-1.9,.15,0],'DC · V','u','Voltage');const resistor=k.group('ceramic-resistor');resistor.position.set(.7,.65,.1);const body=k.pick(k.cyl(.24,1.1,[0,0,0],'gold',resistor),'r','Resistance');body.rotation.z=Math.PI/2;for(let i=0;i<4;i++)k.ring(.242,.025,[-.35+i*.23,0,0],['rose','navy','blue','gold'][i],resistor,'x');
  k.tube([[-1.5,.35,.4],[-1.1,.2,1],[.1,.2,1],[.1,.65,.1]],.025,'rose');k.tube([[1.3,.65,.1],[2,.2,1.1],[-2.2,.2,1.1],[-2.2,.35,.4]],.025,'blue');const heat=k.ball(.33,[.7,.65,.1],k.material('#ff784d',{transparent:true,opacity:.08}));heat.scale.set(2,.8,1);k.text(c.bp.ordinal===1?'P = UI':'I = U/R',[.4,2.1,0],.23);
  return(p,v,t)=>{heat.material.opacity=clamp(v[1]/25,.02,.55);};
 },
 heat(k,c){
  k.plate();k.box([1.9,.3,1.7],[0,.3,0],'navy');const cup=k.vessel([0,.48,0],.7,1.9,.7);const coil=k.spring([0,.55,0],[0,.85,0],.44,6);k.pick(cup.group,'m','Water mass');k.pick(coil,'d','Temperature change');k.rod([.46,.7,.1],[.46,2.9,.1],.035,'metal');const red=k.cyl(.018,1,[.46,1.5,.1],'rose');k.text('Q = mcΔT',[0,3.25,0],.22);return(p)=>{cup.set(.25+c.norm(p,'m')*.55);red.scale.y=.3+c.norm(p,'d')*1.4;red.position.y=1+red.scale.y/2;coil.traverse(o=>{if(o.material?.emissive)o.material.emissive.setRGB(c.norm(p,'d')*.7,.08,.01);});};
 },
 optics(k,c){
  k.plate();k.box([3.1,.12,2.5],[0,.2,0],'navy');const basin=k.box([2.7,.8,2.1],[0,.65,0],k.material('#6bcbdc',{transparent:true,opacity:.25,depthWrite:false}));k.pick(basin,'n','Refractive index');const source=k.group('laser-source');k.box([.7,.3,.4],[0,0,0],'navy',source);const incoming=k.rod([0,0,0],[0,-1.3,0],.025,'rose',source);source.position.y=2;k.pick(source,'a','Incidence angle');const refracted=k.rod([0,.95,0],[0,.15,0],.023,'gold');k.text('n₁ sin α = n₂ sin β',[0,3,0],.2);
  return(p,v)=>{const a=p.a*Math.PI/180,b=Math.asin(Math.sin(a)/p.n);source.position.set(-Math.sin(a)*1.3,1+Math.cos(a)*1.3,0);source.rotation.z=a;refracted.userData.endpoints([0,1,0],[Math.sin(b)*.8,1-Math.cos(b)*.8,0]);};
 },
 newton(k,c){
  k.plate([0,0,0],[7,.16,3]);for(const z of[-.45,.45])k.rod([-3,.4,z],[3,.4,z],.05,'metal');const cart=k.group('dynamics-cart');k.box([.9,.25,.9],[0,.67,0],'blue',cart);for(const x of[-.31,.31])for(const z of[-.5,.5]){const wheel=k.cyl(.16,.12,[x,.49,z],'navy',cart);wheel.rotation.x=Math.PI/2;}k.pick(cart,'m','Cart mass');const gear=k.gear([2.7,.75,0]);k.pick(gear,'f','Driving force');k.rod([-2.9,.71,0],[2.8,.71,0],.012);const label=k.text('F = ma · 0…5 m',[0,2.4,0],.2);
  return(p,v,t)=>{cart.position.x=-2.4+Math.min(5,v[2])*.96;cart.visible=v[2]<=5+1e-8;cart.scale.y=.7+c.norm(p,'m')*.65;gear.rotation.z=-Math.min(t,Math.sqrt(10*p.m/p.f))*p.f*.2;label.userData.setText?.(v[2]>5+1e-8?'s > 5 m · '+({kk:'өлшеу жолынан тыс',ru:'вне измерительной дорожки',en:'outside measured track'}[c.lang]):`F = ma · s=${v[2].toFixed(2)} m`);};
 },
 pendulum(k,c){
  k.plate();k.stand(-1.6,3.7);k.rod([-.35,3.7,0],[.5,3.7,0]);const pivot=k.group('pendulum-pivot');pivot.position.y=3.65;const cord=k.rod([0,0,0],[0,-2,0],.015,'navy',pivot),bob=k.pick(k.ball(.16,[0,-2,0],'gold',pivot),'l','Pendulum length');k.text('T = 2π√(L/g)',[1.5,2.6,0],.18);const counter=k.text('N = 0',[1.5,2.1,0],.2);return(p,v,t)=>{const length=p.l*1.2;cord.userData.endpoints([0,0,0],[0,-length,0]);bob.position.y=-length;pivot.rotation.z=Math.sin(t*tau/v[0])*Math.PI/18;const cycles=Math.floor(t/v[0]+1e-7);counter.userData.setText?.('N = '+cycles+' / t = '+t.toFixed(2)+' s');k.root.userData.observation={cycles,elapsed:t};};
 },
 waves(k,c){
  k.plate([0,0,0],[7,.16,3]);const balls=Array.from({length:101},(_,i)=>k.ball(i%20?.05:.09,[-3+i*.06,1.4,0],i%20?'cyan':'rose'));const generator=k.gear([-3.1,1.4,0]);k.pick(generator,'f','Oscillator frequency');const slider=k.pick(k.box([.15,.8,.4],[3.1,.6,0],'navy'),'l','Wavelength');k.text('v = fλ',[0,2.7,0],.22);return(p,v,t)=>{balls.forEach((b,i)=>b.position.y=1.4+.5*Math.sin(i*.06/p.l*tau-t*p.f*tau));generator.rotation.z=t*p.f*tau;slider.position.x=1.7+c.norm(p,'l')*1.4;};
 },
 gas(k,c){
  k.plate();const chamber=k.vessel([0,.2,0],.9,2.9,.001);chamber.liquid.visible=false;const piston=k.pick(k.cyl(.87,.14,[0,2,0],'metal'),'v','Gas volume');const shaft=k.rod([0,2,0],[0,3.5,0],.06);const particles=Array.from({length:45},(_,i)=>k.ball(.045,[0,1,0],i%2?'rose':'blue'));k.text('pV = nRT',[0,4,0],.23);
  const chemistry=c.lab.subject==='chemistry';
  const gauge=chemistry?k.text('p',[1.58,2.24,.85],.15):null;
  const volume=chemistry?k.text('V',[1.22,1.85,.87],.14):null;
  if(chemistry){
    k.box([1.55,.93,.12],[1.61,2.07,.61],'white');
    for(let i=0;i<=10;i++){
      const y=.9+i*.21;
      k.rod([.94,y,.38],[1.05+(i%5===0?.13:0),y,.38],.01,'navy');
    }
  }
  return(p,v,t)=>{
    const h=.6+c.norm(p,'v')*2.1;piston.position.y=h+.3;
    shaft.userData.endpoints([0,h+.3,0],[0,h+1.5,0]);
    particles.forEach((b,i)=>{
      b.visible=i<(chemistry?p.n*20:10+p.n*17);
      b.position.set(Math.sin(i*7+t*p.t*.004)*.71,.35+(Math.sin(i*3.1+t*p.t*.006)+1)/2*(h-.15),Math.cos(i*4+t*p.t*.003)*.71);
    });
    gauge?.userData.setText?.('p = '+v[0].toFixed(1)+' kPa');
    volume?.userData.setText?.('V = '+p.v+' L');
  };
 },
 coulomb(k,c){
  k.plate();const left=k.pick(k.ball(.4,[-1,1.3,0],'rose'),'q','Charge');const right=k.pick(k.ball(.4,[1,1.3,0],'blue'),'r','Separation');k.rod([-1,.15,0],[-1,1,0]);const support=k.rod([1,.15,0],[1,1,0]);k.text('+',[-1,1.35,.41],.3,'#fff');const rings=Array.from({length:5},(_,i)=>{const r=k.ring(.65+i*.22,.012,[-1,1.3,0],'gold',k.root,'z');r.rotation.y=i*.55;return r;});k.text('F ∝ q₁q₂ / r²',[0,3,0],.22);return(p)=>{const x=.1+p.r;right.position.x=x;support.position.x=x;rings.forEach(r=>r.scale.setScalar(.6+p.q*.07));left.scale.setScalar(.8+p.q*.035);};
 },
 induction(k,c){
  k.plate();const coil=k.spring([-.6,1,0],[.6,1,0],.55,18);k.pick(coil,'n','Coil turns');const magnet=k.group('bar-magnet');k.box([.55,.4,.4],[-.275,0,0],'rose',magnet);k.box([.55,.4,.4],[.275,0,0],'blue',magnet);magnet.position.set(0,1,0);k.pick(magnet,'b','Magnetic field');k.instrument([1.5,.2,.3],'ε · V','t','Change time');k.text('ε = N ΔΦ/Δt',[0,2.8,0],.21);return(p,v,t)=>{magnet.position.x=Math.sin(t/Math.max(.1,p.t))*1.8;coil.scale.set(1,.6+p.n/400,.6+p.n/400);};
 },
 photoelectric(k,c){
  k.plate();k.cyl(.7,2.6,[0,1.1,0],'glass').rotation.z=Math.PI/2;const plate=k.pick(k.box([.05,1,.9],[-.9,1.1,0],'gold'),'w','Work function');k.box([.05,1,.9],[.9,1.1,0],'metal');const lamp=k.pick(k.box([.7,.55,.6],[-2.2,1.5,0],'navy'),'f','Light frequency');k.rod([-1.8,1.5,0],[-.95,1.15,0],.035,'purple');const electrons=Array.from({length:12},()=>k.ball(.04,[0,1.1,0],'cyan'));k.text('Eₖ = hf − W',[0,2.75,0],.22);return(p,v,t)=>{electrons.forEach((e,i)=>{e.visible=v[0]>0;e.position.set(-.8+((t*(.5+v[0])+i*.14)%1.6),1.1+Math.sin(i*4)*.3,Math.cos(i*4)*.25);});};
 },
 buoyancy(k,c){
  k.plate();k.stand(-1.7,3.5);const tank=k.vessel([.2,.2,0],1,2.2,.86);const load=k.pick(k.box([.65,.65,.65],[.2,1.25,0],'gold'),'v','Displaced volume');k.rod([-.45,3.5,0],[.2,3.5,0]);const cord=k.rod([.2,1.7,0],[.2,3.5,0],.018);k.arrow([1.7,1,0],[1.7,1.8,0],'cyan');k.arrow([2.1,1.8,0],[2.1,1,0],'rose');k.pick(tank.group,'rho','Fluid density');k.text('Fᴀ = ρgV',[0,4,0],.24);return(p)=>{const size=Math.cbrt(p.v)*.15;load.scale.setScalar(size/.65);load.material.color.setRGB(.7,.45+p.m/2500,.2);};
 },
 circuits(k,c){
  k.plate([0,0,0],[7,.16,4]);k.instrument([-2.3,.2,0],'DC','u','Source voltage');const resistors=[];
  for(let i=0;i<2;i++){const g=k.group('resistor-'+i),body=k.cyl(.2,.85,[0,0,0],i?'gold':'rose',g);body.rotation.z=Math.PI/2;for(let band=0;band<4;band++)k.ring(.203,.018,[-.3+band*.2,0,0],band%2?'navy':'metal',g,'x');k.pick(g,'r'+(i+1),'Resistance '+(i+1));resistors.push(g);}
  const cables=Array.from({length:12},(_,i)=>k.rod([0,0,0],[1,0,0],.027,i<6?'rose':'blue'));
  const switcher=k.pick(k.gear([-.8,.35,1],.22),'mode','Series / parallel',{toggle:true});k.text('R₁ · R₂',[.5,2.2,0],.24);
  return(p)=>{
    const a=[.2,.75,p.mode?-.65:0],b=[p.mode?.2:1.8,.75,p.mode?.65:0];resistors[0].position.set(...a);resistors[1].position.set(...b);
    const al=[a[0]-.5,a[1],a[2]],ar=[a[0]+.5,a[1],a[2]],bl=[b[0]-.5,b[1],b[2]],br=[b[0]+.5,b[1],b[2]],left=[-1.15,.75,p.mode?0:-.2],right=[2.6,.75,p.mode?0:.2];
    const pairs=p.mode?
      [[[-2,.5,.35],left],[left,[-1.15,.75,-.65]],[[-1.15,.75,-.65],al],[left,[-1.15,.75,.65]],[[-1.15,.75,.65],bl],[ar,[2.6,.75,-.65]],[[2.6,.75,-.65],right],[br,[2.6,.75,.65]],[[2.6,.75,.65],right],[right,[2.6,.75,1.3]],[[2.6,.75,1.3],[-2.5,.75,1.3]],[[-2.5,.75,1.3],[-2.5,.5,.35]]]:
      [[[-2,.5,.35],left],[left,al],[ar,bl],[br,right],[right,[2.6,.75,1.3]],[[2.6,.75,1.3],[-2.5,.75,1.3]],[[-2.5,.75,1.3],[-2.5,.5,.35]]];
    cables.forEach((wire,i)=>{wire.visible=i<pairs.length;if(pairs[i])wire.userData.endpoints(...pairs[i]);});switcher.rotation.z=p.mode?Math.PI/2:0;
  };
 },
 heatmix(k,c){
  k.plate([0,0,0],[7,.16,3.8]);const hot=k.vessel([-2,.2,0],.55,1.6,.6,'rose'),cold=k.vessel([-.5,.2,0],.55,1.6,.6,'blue'),mixCup=k.vessel([1.5,.2,0],.8,2,.7,'purple');k.pick(hot.group,'m1','Hot water mass');k.pick(cold.group,'m2','Cold water mass');k.ring(.85,.1,[1.5,1.9,0],'metal');k.rod([1.5,1.3,0],[1.5,2.8,0]);k.text('m₁cΔT₁ + m₂cΔT₂ = 0',[0,3.2,0],.2);return(p,v)=>{hot.set(.2+c.norm(p,'m1')*.65);cold.set(.2+c.norm(p,'m2')*.65);mixCup.liquid.material.color.setHSL(.65-clamp((v[0]-5)/85)*.65,.7,.55);};
 },
 lens(k,c){
  k.plate([0,0,0],[7,.16,3]);for(const z of[-.3,.3])k.rod([-3,.35,z],[3,.35,z],.045);const lens=k.pick(k.ball(.65,[0,1.5,0],'glass'),'f','Focal length');lens.scale.set(.16,1.6,1);k.rod([0,.3,0],[0,.85,0],.045);
  const object=k.group('object-carriage'),stem=k.rod([0,1.5,0],[0,2.1,0],.035,'gold',object);k.pick(object,'d','Object distance');const screen=k.box([.08,2.2,1.3],[2,1.5,0],'white');const image=k.rod([2,1.5,0],[2,.9,0],.04,'blue');
  const rays=Array.from({length:4},(_,i)=>k.rod([0,1,0],[1,1,0],.012,i<2?'gold':'rose'));k.rod([-3,1.5,0],[3,1.5,0],.006,'metal');k.text('1/f = 1/d + 1/q',[0,3.1,0],.21);
  return(p,v)=>{const s=2.7/Math.max(p.d,v[0],30),height=.85/Math.max(1,v[1]),ox=-p.d*s,ix=v[0]*s,oy=1.5+height,iy=1.5-height*v[1];object.position.x=ox;stem.userData.endpoints([0,1.5,0],[0,oy,0]);screen.position.x=ix;image.userData.endpoints([ix-.06,1.5,0],[ix-.06,iy,0]);lens.scale.x=.28/Math.sqrt(p.f/5);rays[0].userData.endpoints([ox,oy,0],[0,oy,0]);rays[1].userData.endpoints([0,oy,0],[ix,iy,0]);rays[2].userData.endpoints([ox,oy,0],[0,1.5,0]);rays[3].userData.endpoints([0,1.5,0],[ix,iy,0]);};
 },
 capacitor(k,c){
  k.plate();k.instrument([-1.9,.2,0],'DC','u','Source voltage');const plates=[];for(const x of[-.16,.16])plates.push(k.pick(k.box([.06,1.4,1.1],[x,1.05,0],'metal'),'c','Capacitance'));k.tube([[-1.5,.4,.35],[-1,.3,1],[-.16,.3,1],[-.16,1,0]],.025,'rose');k.tube([[.16,1,0],[1.5,.3,1],[-2,.3,1],[-2,.4,.35]],.025,'blue');const charge=Array.from({length:16},(_,i)=>k.ball(.045,[i<8?-.2:.2,.5+(i%8)*.15,.57],i<8?'rose':'blue'));k.text('Uc = U(1 − e⁻ᵗ/RC)',[0,2.8,0],.2);return(p,v)=>{charge.forEach((b,i)=>{b.visible=i%8<8*v[0]/p.u;});plates.forEach((m,i)=>m.position.x=(i?1:-1)*(.11+.2*(1-c.norm(p,'c'))));};
 },
 decay(k,c){
  k.plate();const atoms=Array.from({length:100},(_,i)=>k.ball(.09,[-2+(i%10)*.43,.3+Math.floor(i/10)*.22,((i*7)%5)*.3-.6],i%2?'gold':'rose'));k.instrument([2,.2,0],'N(t)','half','Half-life');k.text('N = N₀ · 2⁻ᵗ⁄ᵀ',[0,3.3,0],.22);return(p,v,t)=>{const fraction=v[0]/p.n;atoms.forEach((b,i)=>{b.scale.setScalar(i/100<fraction?1:.4);b.material=(i/100<fraction?k.mats.gold:k.mats.metal);b.position.z=((i*7)%5)*.3-.6+(i/100>=fraction?Math.min(1,t*.04):0);});};
 }
};
