import { THREE,clamp,mix } from './kit.js';
import { BENCH } from './room.js';
const tau=Math.PI*2;
/** School whiteboard with a printed coordinate grid, standing behind the model. */
export function gridBoard(k,{w=5.9,h=3.6,y=1.95,z=-.09,step=.5,origin=[0,1.75]}={}){
  k.root.userData.readoutAt=[2.2,BENCH,1.35];
  k.box([w+.16,h+.16,.06],[0,y,z-.05],'metal');
  k.picture((x,W,H)=>{const s=W/w,cx=W/2+origin[0]*s,cy=H/2-(origin[1]-y)*s;x.fillStyle='#fdfdfb';x.fillRect(0,0,W,H);
    for(let n=-40;n<=40;n++){x.strokeStyle=n%2?'#e3ebf1':'#bfd0dc';x.lineWidth=n%2?1.5:2.5;const q=n*step/2*s;x.beginPath();x.moveTo(cx+q,0);x.lineTo(cx+q,H);x.moveTo(0,cy+q);x.lineTo(W,cy+q);x.stroke();}
    x.strokeStyle='#26313b';x.lineWidth=5;x.beginPath();x.moveTo(0,cy);x.lineTo(W,cy);x.moveTo(cx,H);x.lineTo(cx,0);x.stroke();
    x.fillStyle='#26313b';x.beginPath();x.moveTo(W,cy);x.lineTo(W-24,cy-11);x.lineTo(W-24,cy+11);x.moveTo(cx,0);x.lineTo(cx-11,24);x.lineTo(cx+11,24);x.fill();x.font='italic 600 40px Georgia';x.fillText('x',W-52,cy-20);x.fillText('y',cx+20,46);},[0,y,z],[w,h],k.root,{px:1024});
  for(const s of [-1,1]){k.box([.09,Math.max(.12,y-h/2),.09],[s*(w/2-.4),(y-h/2)/2+.04,z-.05],'steel');k.box([.14,.06,1],[s*(w/2-.4),.11,z],'navy');}
  k.box([1.3,.05,.16],[w/2-1.1,y-h/2-.02,z+.07],'metal');for(const [i,c]of ['rose','blue'].entries()){const pen=k.cyl(.03,.42,[w/2-1.35+i*.5,y-h/2+.04,z+.08],c);pen.rotation.z=Math.PI/2;}
}
/** Squared cutting mat lying on the bench. */
function squaredMat(k,step,w=5.4,d=3.4){k.box([w,.025,d],[0,BENCH+.013,0],'#1f5c4b');k.picture((x,W,H)=>{const s=W/w;x.fillStyle='#256b58';x.fillRect(0,0,W,H);x.strokeStyle='#9fd3bd';for(let n=-40;n<=40;n++){x.lineWidth=n%5?1.2:2.8;const q=n*step*s;x.beginPath();x.moveTo(W/2+q,0);x.lineTo(W/2+q,H);x.moveTo(0,H/2+q);x.lineTo(W,H/2+q);x.stroke();}},[0,BENCH+.028,0],[w,d],k.root,{rotate:[-Math.PI/2,0,0],px:1024});}
function bars(k,count,color='blue'){return Array.from({length:count},(_,i)=>k.box([.25,1,.5],[-2.3+i*4.6/Math.max(1,count-1),.8,0],color));}
function graphBuilder(k,c,kind){
  k.plate();gridBoard(k);const segments=Array.from({length:40},()=>k.rod([0,0,0],[0,1,0],.026,'blue'));const tangent=k.pick(k.rod([-1,1,0],[1,1,0],.035,'rose'),kind==='derivative'?'h':kind==='regression'?'w':'x','Adjust graph');const point=k.pick(k.ball(.11,[0,1,0],'gold'),kind==='regression'?'b':'x','Probe position');
  const data=kind==='regression'?[1,2,3,4].map(x=>{const point=k.ball(.085,[0,0,0],'gold');point.name='observation-'+x;return point;}):[];
  const slabs=kind==='integral'?bars(k,50,'cyan'):[];k.text({linear:'y = ax + b',quadratic:'y = a(x − h)²',derivative:'secant → tangent',integral:'∫ x² dx',regression:'MSE · adjustable fit'}[kind],[0,3.85,0],.22);
  return(p,v)=>{
    const f=x=>kind==='linear'?p.a*x+p.b:kind==='quadratic'?p.a*(x-p.h)**2:kind==='regression'?p.w*x+p.b:x*x;
    const xRange=kind==='integral'?Math.max(1,p.b):5,yMax=Math.max(kind==='regression'?9:5,...Array.from({length:41},(_,i)=>Math.abs(f((i/40*2-1)*xRange))));
    const map=(x,y)=>[x/xRange*2.45,1.75+y/yMax*1.4,0];
    data.forEach((point,i)=>point.position.set(...map(i+1,2*(i+1)+1)));
    segments.forEach((line,i)=>{const x1=(i/40*2-1)*xRange,x2=((i+1)/40*2-1)*xRange;line.userData.endpoints(map(x1,f(x1)),map(x2,f(x2)));});
    const x=p.x??2.5,slope=kind==='derivative'?v[0]:kind==='linear'?p.a:kind==='regression'?p.w:kind==='integral'?2*x:2*p.a*(x-p.h);
    point.position.set(...map(x,f(x)));tangent.userData.endpoints(map(x-1,f(x)-slope),map(x+1,f(x)+slope));tangent.visible=kind!=='integral';point.visible=kind!=='integral';
    slabs.forEach((b,i)=>{b.visible=i<p.n;if(i>=p.n)return;const xx=i*p.b/p.n,height=f(xx)/yMax*1.4;b.scale.set((p.b/p.n/xRange*2.45)/.25,Math.max(.001,height),1);b.position.set(xx/xRange*2.45+.5*p.b/p.n/xRange*2.45,1.75+height/2,0);});
  };
}
/**
 * One scale for all ready-made trials of a lab, so sizes stay comparable and fill the bench.
 * It only shrinks when a pupil sets something larger than any of those trials.
 */
function benchScale(c,size,target){
  const largest=Math.max(...(c.lab.presets||[]).map(trial=>size(trial.parameters)),size(c.lab.initial||{})||0);
  return p=>target/Math.max(largest,size(p));
}
export const mathematicsBuilders={
 count(k,c){
  k.plate();for(const x of [-2.72,2.72]){k.box([.16,2.6,.2],[x,1.42,0],'wood');k.box([.2,.1,1],[x,.13,0],'darkWood');}for(const y of [.2,2.65])k.box([5.6,.14,.18],[0,y,0],'wood');const beads=[];for(let row=0;row<2;row++){k.rod([-2.6,.9+row*.9,0],[2.6,.9+row*.9,0],.03,'metal');for(let i=0;i<20;i++){const b=k.pick(k.ball(.105,[-2.35+i*.245,.9+row*.9,0],row?'rose':'blue'),row?'b':'a',row?'Second number':'First number');b.scale.z=.6;beads.push(b);}}k.text('a + b · a − b',[0,3,0],.23);return(p)=>beads.forEach((b,i)=>{const index=i%20,n=i<20?p.a:p.b;b.position.x=index<n?-2.35+index*.245:2.35-(19-index)*.09;b.scale.setScalar(index<n?1:.65);});
 },
 multiply(k,c){
  k.plate();squaredMat(k,.29,3.8,3.8);const fit=benchScale(c,q=>Math.max(q.a,q.b),2.6);const blocks=[];for(let x=0;x<12;x++)for(let z=0;z<12;z++)blocks.push(k.pick(k.box([.23,.23,.23],[(x-5.5)*.29,.35,(z-5.5)*.29],x%2?'wood':'darkWood'),x%2?'a':'b','Groups and items'));
  k.text('a × b',[0,2.5,0],.26);return(p)=>blocks.forEach((b,i)=>{b.visible=Math.floor(i/12)<p.a&&i%12<p.b;const s=Math.min(.55,fit(p));b.scale.setScalar(s/.29);b.position.set((i%12-(p.b-1)/2)*s,.11+.115*s/.29,(Math.floor(i/12)-(p.a-1)/2)*s);});
 },
 fraction(k,c){
  k.plate();let lastD=-1;const slices=Array.from({length:12},()=>k.mesh(new THREE.CylinderGeometry(1.4,1.4,.18,24,1,false,0,tau/12),'gold',[0,.65,0]));k.cyl(1.72,.06,[0,.13,0],'white');k.cyl(1.5,.3,[0,.29,0],'white',k.root,1.55);const numerator=k.pick(k.cyl(.3,.16,[2.2,.17,.6],'rose'),'n','Numerator'),denominator=k.pick(k.gear([-2.3,.5,0],.3),'d','Denominator');k.text('n / d',[0,3.5,0],.27);return(p)=>{slices.forEach((s,i)=>{s.visible=i<Math.max(p.d,p.n);s.rotation.y=-(i%p.d)/p.d*tau;s.position.y=.55+Math.floor(i/p.d)*.2;if(lastD!==p.d)k.replaceGeometry(s,new THREE.CylinderGeometry(1.4,1.4,.18,Math.max(3,Math.ceil(48/p.d)),1,false,0,tau/p.d-.018));s.material=i<p.n?k.mats.gold:k.mats.paper;});lastD=p.d;numerator.rotation.y=p.n/p.d*tau;denominator.rotation.z=p.d*.2;};
 },
 ratio(k,c){
  k.plate();k.mesh(new THREE.ConeGeometry(.4,1,4),'darkWood',[0,.65,0]);const beam=k.group('proportion-beam');beam.position.y=1.3;k.box([4,.1,.24],[0,0,0],'wood',beam);const a=k.pick(k.cyl(.6,.7,[-1.6,-.6,0],'blue',beam),'p','Percent');const b=k.pick(k.cyl(.6,.7,[1.6,-.6,0],'gold',beam),'a','Base quantity');for(const x of[-1.6,1.6])k.rod([x,0,0],[x,-.25,0],.015,'metal',beam);k.text('part + remainder = whole',[0,3,0],.2);return(p,v)=>{a.scale.y=.2+v[0]/160;b.scale.y=.2+v[1]/160;beam.rotation.z=(p.p-50)/50*.18;};
 },
 numberline(k,c){
  k.plate([0,0,0],[7,.16,3]);k.box([6.5,.5,.12],[0,.5,-.1],'wood');k.box([6.7,.1,.5],[0,.13,-.1],'darkWood');k.scale([0,.5,-.035],[6,.44],{from:0,to:30,major:5,minor:5,vertical:false});const start=k.pick(k.box([.07,.62,.3],[-1,.62,0],'blue'),'a','Starting number');const end=k.pick(k.box([.07,.62,.3],[1,.62,0],'rose'),'b','Number of steps');const jump=k.rod([0,1.6,0],[1,1.6,0],.04,'gold');k.text('a + b',[0,2.6,0],.24);return(p)=>{const x=-3+p.a*.2;start.position.x=x;end.position.x=x+p.b*.2;jump.userData.endpoints([x,1,0],[x+p.b*.2,1,0]);};
 },
 clock(k,c){
  k.plate();const face=k.cyl(1.4,.15,[0,1.8,0],'white');face.rotation.x=Math.PI/2;k.ring(1.42,.06,[0,1.8,0],'navy',k.root,'z');k.picture((x,w)=>{const m=w/2;x.fillStyle='#fdfcf7';x.beginPath();x.arc(m,m,m,0,tau);x.fill();x.fillStyle=x.strokeStyle='#1c2126';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<60;i++){const a=i/60*tau;x.lineWidth=i%5?4:10;x.beginPath();x.moveTo(m+Math.sin(a)*m*.96,m-Math.cos(a)*m*.96);x.lineTo(m+Math.sin(a)*m*(i%5?.91:.87),m-Math.cos(a)*m*(i%5?.91:.87));x.stroke();}x.font='700 '+m*.19+'px Arial';for(let i=1;i<=12;i++){const a=i/12*tau;x.fillText(i,m+Math.sin(a)*m*.72,m-Math.cos(a)*m*.72);}},[0,1.8,.085],[2.72,2.72],k.root,{px:1024});k.box([1.5,.34,.6],[0,.25,0],'darkWood');const hour=k.group('hour-hand');hour.position.set(0,1.8,.2);k.pick(k.box([.08,.7,.04],[0,.35,0],'rose',hour),'h','Hours');const minute=k.group('minute-hand');minute.position.set(0,1.8,.24);k.pick(k.box([.05,1.05,.035],[0,.525,0],'blue',minute),'m','Minutes');k.ball(.1,[0,1.8,.28],'gold');return(p)=>{hour.rotation.z=-(p.h+p.m/60)/12*tau;minute.rotation.z=-p.m/60*tau;};
 },
 perimeter(k,c){
  k.plate();squaredMat(k,.24,5,3);const sides=Array.from({length:4},(_,i)=>k.pick(k.rod([0,.6,0],[1,.6,0],.045,i%2?'blue':'rose'),i%2?'b':'a','Side length'));k.text('P = 2(a + b)',[0,2.8,0],.24);return(p)=>{const a=p.a*.12,b=p.b*.12;const pts=[[-a,.16,-b],[a,.16,-b],[a,.16,b],[-a,.16,b]];sides.forEach((s,i)=>s.userData.endpoints(pts[i],pts[(i+1)%4]));};
 },
 cuboid(k,c){
  k.plate();const body=k.pick(k.box([1,1,1],[0,1.2,0],k.liquidOf('#6fb3dc',.38)),'h','Height');const ribs=[];for(let i=0;i<12;i++)ribs.push(k.rod([0,0,0],[1,1,1],.025,'blue'));k.text('V = a · b · h',[0,3.8,0],.24);const fit=benchScale(c,q=>Math.max(8,q.a||0,q.b||0,q.h||0),2.6);return(p)=>{const s=fit(p),a=p.a*s,b=p.b*s,h=p.h*s;body.scale.set(a,h,b);body.position.y=.3+h/2;const pts=[[-a/2,.3,-b/2],[a/2,.3,-b/2],[a/2,.3,b/2],[-a/2,.3,b/2],[-a/2,h+.3,-b/2],[a/2,h+.3,-b/2],[a/2,h+.3,b/2],[-a/2,h+.3,b/2]],edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];edges.forEach(([a,b],i)=>ribs[i].userData.endpoints(pts[a],pts[b]));};
 },
 scale(k,c){
  k.plate();gridBoard(k,{w:6.4,h:3.2,y:1.95,origin:[-1.6,.45]});const groups=[];for(const x of[-1.6,1.3]){const g=k.group('similarity-frame');g.position.set(x,.45,0);for(const [a,b] of [[[0,0,0],[1,0,0]],[[1,0,0],[0,1.3,0]],[[0,1.3,0],[0,0,0]]])k.rod(a,b,.04,x<0?'blue':'rose',g);groups.push(g);}k.pick(groups[0],'a','Original side');k.pick(groups[1],'k','Scale factor');k.text('L₂/L₁ = k · S₂/S₁ = k²',[0,3.3,0],.21);const fit=benchScale(c,q=>q.a*Math.max(1,q.k),1.75);return(p)=>{const base=p.a*fit(p);groups[0].scale.setScalar(base);groups[1].scale.setScalar(base*p.k);};
 },
 triangle(k,c){
  k.plate();gridBoard(k,{h:3.6,y:2,origin:[0,.4]});const lines=Array.from({length:3},(_,i)=>k.pick(k.rod([0,0,0],[1,1,0],.055,['rose','blue','gold'][i]),i?'b':'a','Hinge angle'));const joints=Array.from({length:3},()=>k.ball(.1,[0,0,0],'metal'));k.text('α + β + γ = 180°',[0,3.4,0],.24);return(p)=>{const a=p.a*Math.PI/180,b=p.b*Math.PI/180,side=3*Math.sin(b)/Math.sin(Math.PI-a-b);const pts=[[-1.5,.4,0],[1.5,.4,0],[-1.5+side*Math.cos(a),.4+side*Math.sin(a),0]],bounds=Math.max(3,...pts.map(v=>Math.abs(v[1])));const s=2.7/bounds;pts.forEach(point=>{point[0]*=s;point[1]*=s;});lines.forEach((m,i)=>m.userData.endpoints(pts[i],pts[(i+1)%3]));joints.forEach((m,i)=>m.position.set(...pts[i]));};
 },
 pythagoras(k,c){
  k.plate([0,0,0],[7,.16,5]);squaredMat(k,.25,6,5);const squares=[k.pick(k.box([1,.12,1],[-1,.5,0],'blue'),'a','First leg'),k.pick(k.box([1,.15,1],[1,.5,0],'rose'),'b','Second leg'),k.box([1,.15,1],[0,.5,1.4],'gold')],triangle=Array.from({length:3},()=>k.rod([0,.52,0],[1,.52,0],.035,'navy'));k.text('a² + b² = c²',[0,3.1,0],.26);const fit=benchScale(c,q=>q.a+q.b,3.1);return(p,v)=>{const s=fit(p),a=p.a*s,b=p.b*s,cc=v[0]*s;squares[0].scale.set(a,1,a);squares[1].scale.set(b,1,b);squares[2].scale.set(cc,1,cc);squares[0].position.set(a/2,.5,-a/2);squares[1].position.set(-b/2,.5,b/2);squares[2].position.set((a+b)/2,.5,(a+b)/2);squares[2].rotation.y=Math.atan2(-b,-a);const points=[[0,.52,0],[a,.52,0],[0,.52,b]];triangle.forEach((side,i)=>side.userData.endpoints(points[i],points[(i+1)%3]));};
 },
 circle(k,c){
  k.plate();squaredMat(k,.3,3.6,3);let lastAngle=-1;const disk=k.pick(k.cyl(1.3,.14,[0,.18,0],'wood'),'r','Radius');const sector=k.pick(k.mesh(new THREE.CylinderGeometry(1.3,1.3,.2,48,1,false,0,Math.PI/2),'blue',[0,.24,0]),'a','Sector angle');k.text('S = πr² · α/360',[0,2.8,0],.24);const fit=benchScale(c,q=>q.r,1.15);return(p)=>{const r=p.r*fit(p);disk.scale.set(r,1,r);sector.scale.set(r,1,r);if(lastAngle!==p.a)k.replaceGeometry(sector,new THREE.CylinderGeometry(1.3,1.3,.2,48,1,false,0,p.a/360*tau));lastAngle=p.a;};
 },
 trig(k,c){
  k.plate();gridBoard(k,{h:3.9,y:2.1,origin:[0,2]});const fit=benchScale(c,q=>q.r,1.55),ring=k.ring(1,.025,[0,2,0],'metal',k.root,'z');ring.name='trig-circle';
  const arm=k.pick(k.rod([0,2,0],[1,2,0],.035,'blue'),'a','Rotation angle'),sine=k.rod([1,2,0],[1,3,0],.027,'rose'),cosine=k.rod([0,2,0],[1,2,0],.027,'gold');
  const point=k.pick(k.ball(.09,[1,2,0],'cyan'),'r','Radius');point.name='trig-point';const label=k.text('r=1',[0,4.1,0],.2);
  return(p,v)=>{const unit=k.root.userData.unitScale=fit(p),radius=p.r*unit,x=v[1]*unit,y=2+v[0]*unit;ring.scale.setScalar(radius);arm.userData.endpoints([0,2,0],[x,y,0]);sine.userData.endpoints([x,2,0],[x,y,0]);cosine.userData.endpoints([0,2,0],[x,2,0]);point.position.set(x,y,0);label.userData.setText?.(`r=${p.r} · x=${v[1].toFixed(2)} · y=${v[0].toFixed(2)}`);};
 },
 vector(k,c){
  k.plate();gridBoard(k,{h:3.5,y:2,step:.26,origin:[0,1.9]});const xrail=k.rod([-2.5,.5,0],[2.5,.5,0],.035,'metal');const yrail=k.rod([0,.5,0],[0,3.4,0],.035,'metal');const xcar=k.pick(k.box([.3,.2,.4],[0,.6,0],'blue'),'x','x component');const ycar=k.pick(k.box([.3,.3,.3],[0,1.5,0],'rose'),'y','y component');const diagonal=k.rod([0,.6,0],[1,1,0],.055,'cyan');k.text('|v| = √(x² + y²)',[0,3.9,0],.22);return(p)=>{const x=p.x*.26,y=1.9+p.y*.17;xcar.position.x=x;ycar.position.set(x,y,0);yrail.userData.endpoints([x,.6,0],[x,y,0]);diagonal.userData.endpoints([0,1.9,0],[x,y,0]);};
 },
 solid(k,c){
  k.plate();k.cyl(1.3,.3,[0,.23,0],'darkWood');const fit=benchScale(c,q=>Math.max(q.r*1.1,q.h*.55),1.25);const cylinder=k.pick(k.cyl(1,2,[0,1.4,0],'glass'),'r','Radius');const height=k.pick(k.rod([1.3,.4,0],[1.3,2.4,0],.035,'rose'),'h','Height');const top=k.cyl(1,.03,[0,2.4,0],'metal'),bottom=k.cyl(.97,2,[0,1.4,0],k.liquidOf('#4ea6cf',.6));k.text('V = πr²h',[0,3.9,0],.25);return(p)=>{const s=fit(p),r=p.r*s,h=p.h*s;cylinder.scale.set(r,h/2,r);cylinder.position.y=.4+h/2;top.scale.set(r,1,r);bottom.scale.set(r,h/2,r);bottom.position.y=.4+h/2;top.position.y=.4+h;height.userData.endpoints([r+.2,.4,0],[r+.2,.4+h,0]);};
 },
 cone(k,c){
  k.plate();k.cyl(1.35,.28,[0,.22,0],'darkWood');const fit=benchScale(c,q=>Math.max(q.r*1.1,q.h*.55),1.25);const cone=k.pick(k.mesh(new THREE.ConeGeometry(1,2,48),'glass',[0,1.4,0]),'h','Height');const base=k.pick(k.cyl(1,.05,[0,.4,0],'blue'),'r','Radius');const axis=k.rod([0,.4,0],[0,2.4,0],.015,'rose');k.text('V = ⅓πr²h',[0,3.9,0],.25);return(p)=>{const s=fit(p),r=p.r*s,h=p.h*s;cone.scale.set(r,h/2,r);cone.position.y=.4+h/2;base.scale.set(r,1,r);axis.userData.endpoints([0,.4,0],[0,.4+h,0]);};
 },
 sphere(k,c){
  k.plate();k.lathe([[0,0],[.75,0],[.78,.06],[.5,.14],[.42,.24],[.46,.3]],'darkWood',[0,BENCH,0]);const sphere=k.pick(k.ball(1.25,[0,1.7,0],'glass'),'r','Radius');const section=k.pick(k.cyl(1.25,.035,[0,1.7,0],'rose'),'d','Section offset');k.text('Ssection = π(r² − z²)',[0,3.9,0],.22);const fit=benchScale(c,q=>q.r,1.15);return(p)=>{const r=p.r*fit(p);sphere.scale.setScalar(r);const sr=r*Math.sqrt(Math.max(.00001,1-p.d*p.d));section.scale.set(sr,1,sr);section.position.y=1.7+p.d*r*1.25;};
 },
 probability(k,c){
  k.plate();k.cyl(1.2,2,[0,1.55,0],'glass').rotation.z=Math.PI/2;for(const x of [-1,1]){k.ring(1.2,.05,[x,1.55,0],'brass',k.root,'x');k.box([.1,1.5,.16],[x*1.22,.85,0],'wood');k.box([.2,.1,1.5],[x*1.22,.13,0],'wood');k.cyl(.09,.3,[x*1.15,1.55,0],'brass').rotation.z=Math.PI/2;}k.box([2.5,.08,.3],[0,.14,0],'wood');const balls=Array.from({length:20},(_,i)=>k.pick(k.ball(.15,[(i%5-2)*.33,.66+Math.floor(i/5)*.3,Math.sin(i*3)*.5],'blue'),i%2?'n':'p','Outcome selection'));k.text('P = favourable / total',[0,3,0],.22);return(p,v,t)=>balls.forEach((m,i)=>{m.visible=i<p.n;m.material=i<Math.min(p.p,p.n)?k.mats.rose:k.mats.blue;m.position.z=Math.sin(i*3+t*.4)*.5;});
 },
 statistics(k,c){
  k.plate();k.box([5.6,.12,1],[0,.2,0],'darkWood');const columns=bars(k,4,'wood');columns.forEach((b,i)=>k.pick(b,'abcd'[i],'Measurement '+'ABCD'[i]));const mean=k.rod([-2.8,1,0],[2.8,1,0],.035,'gold'),median=k.rod([-2.8,1,0],[2.8,1,0],.022,'rose');k.text('mean · median · range',[0,3.8,0],.22);return(p,v)=>{columns.forEach((b,i)=>{const h=p['abcd'[i]]/16;b.scale.y=Math.max(.005,h);b.position.y=.3+h/2;});mean.position.y=.3+v[0]/16;median.position.y=.3+v[1]/16;};
 },
 linear:(k,c)=>graphBuilder(k,c,'linear'),quadratic:(k,c)=>graphBuilder(k,c,'quadratic'),derivative:(k,c)=>graphBuilder(k,c,'derivative'),integral:(k,c)=>graphBuilder(k,c,'integral'),regression:(k,c)=>graphBuilder(k,c,'regression')
};
