import { THREE,clamp } from './kit.js';
import { BENCH } from './room.js';
const tau=Math.PI*2;
/** Ready-made pieces of school equipment, shared by the experiments. All of them stand at bench height. */
export function equipment(k){
  /** Electronic balance with a steel pan. Returns the height where a sample rests. */
  function balance(x,z=0){
    const g=k.group('electronic-balance');g.position.set(x,BENCH,z);
    k.box([1.5,.2,1.6],[0,.14,0],'white',g);k.box([1.5,.05,1.6],[0,.04,0],'navy',g);
    k.cyl(.12,.1,[0,.28,-.15],'steel',g);k.cyl(.6,.035,[0,.34,-.15],'metal',g);k.ring(.6,.014,[0,.355,-.15],'metal',g);
    const slope=k.box([1.3,.03,.34],[0,.235,.62],'dark',g);slope.rotation.x=.28;
    const display=k.print('0 g',[-.2,.262,.62],[.72,.2],g,{color:'#16241c',background:'#b9ccb0',rotate:[-Math.PI/2+.28,0,0]});
    for(const bx of [.32,.5])k.cyl(.05,.03,[bx,.262,.62],'rubber',g);
    return {group:g,top:BENCH+.358,z:z-.15,show:value=>display.userData.setText?.(value)};
  }
  /** Tall measuring cylinder on a plastic foot, graduated in millilitres. */
  function measuringCylinder(x,z,r,h,max){
    const g=k.group('measuring-cylinder');g.position.set(x,BENCH,z);
    const foot=k.mesh(new THREE.CylinderGeometry(r*1.55,r*1.7,.1,6),'enamel',[0,.05,0],g);foot.rotation.y=.3;k.cyl(r*.9,.08,[0,.13,0],'enamel',g,r*.75);
    const glass=k.lathe([[0,.16],[r-.03,.16],[r,.2],[r,h-.03],[r+.05,h],[r+.03,h+.01],[r-.035,h-.03],[r-.035,.22],[0,.2]],'glass',[0,0,0],g);glass.renderOrder=2;
    const liquid=k.mesh(new THREE.CylinderGeometry(r-.04,r-.04,1,40),k.liquidOf('#a9d8e6',.55),[0,.7,0],g,'liquid');liquid.renderOrder=1;liquid.castShadow=false;
    const ring=k.ring(r-.045,.011,[0,1,0],liquid.material,g);
    const marks=k.scale([0,.22+(h-.4)/2,r*1.01],[r*.95,h-.4],{from:0,to:max,major:max/5,minor:10,parent:g,background:'',ink:'#1d4f74'});marks.renderOrder=3;
    return {group:g,base:BENCH+.22,height:h-.4,set(fraction){const y=Math.max(.01,(h-.4)*clamp(fraction));liquid.scale.y=y;liquid.position.y=.22+y/2;ring.position.y=.22+y;}};
  }
  /** Brass calibration weight with a hook; the origin is the hook. */
  function weight(parent,mat='brass'){
    const g=k.group('weight',parent);k.ring(.055,.013,[0,-.05,0],'steel',g,'z');k.rod([0,-.1,0],[0,-.22,0],.02,'steel',g);
    const body=k.lathe([[0,0],[.96,0],[1,.05],[1,.92],[.94,1],[.34,1],[.24,1.04],[.2,1.12],[0,1.12]],mat,[0,0,0],g,40);
    return {group:g,body,set(r,h){body.scale.set(r,h,r);body.position.y=-.2-h*1.1;}};
  }
  /** Moving-coil dial meter in a bakelite case. */
  function dialMeter([x,z],unit,max,parent=k.root,size=1,min=0){
    const g=k.group('dial-meter-'+unit,parent);g.position.set(x,BENCH,z);g.scale.setScalar(size);
    k.box([1.15,1.05,.5],[0,.56,0],'rubber',g);k.box([1,.68,.03],[0,.7,.26],'paper',g);
    k.picture((c,w,h)=>{c.fillStyle='#fbfaf4';c.fillRect(0,0,w,h);c.strokeStyle=c.fillStyle='#1c2126';c.lineWidth=4;c.beginPath();c.arc(w/2,h*1.02,h*.78,Math.PI*1.2,Math.PI*1.8);c.stroke();
      c.font=`600 ${h*.1}px Arial`;c.textAlign='center';for(let i=0;i<=20;i++){const a=Math.PI*(1.2+.6*i/20),r=h*.78,l=i%5?.05:.1;c.beginPath();c.moveTo(w/2+Math.cos(a)*r,h*1.02+Math.sin(a)*r);c.lineTo(w/2+Math.cos(a)*(r+h*l),h*1.02+Math.sin(a)*(r+h*l));c.stroke();if(i%5===0)c.fillText(String(Number((min+(max-min)*i/20).toFixed(2))),w/2+Math.cos(a)*h*.64,h*1.02+Math.sin(a)*h*.64);}
      c.font=`700 ${h*.2}px Arial`;c.fillText(unit,w/2,h*.66);},[0,.7,.28],[.96,.64],g);
    const needle=k.group('needle',g);needle.position.set(0,.4,.3);k.box([.012,.44,.01],[0,.24,0],'rose',needle);k.cyl(.05,.04,[0,0,0],'rubber',needle).rotation.x=Math.PI/2;
    ['rose','dark'].forEach((color,i)=>{k.cyl(.055,.12,[i?.3:-.3,.2,.3],color,g).rotation.x=Math.PI/2;});
    const s=size;
    return {group:g,terminals:[[x-.3*s,BENCH+.2*s,z+.36*s],[x+.3*s,BENCH+.2*s,z+.36*s]],set:value=>{needle.rotation.z=-(clamp((value-min)/(max-min),-.05,1.04)-.5)*.6*Math.PI;}};
  }
  /** Flexible lead with plugs, resting on the bench between two terminals. */
  function lead(a,b,color='rose',slack=.55,parent=k.root){
    const y=BENCH+.03,mid=(t,lift)=>[a[0]+(b[0]-a[0])*t,lift,a[2]+(b[2]-a[2])*t+slack];
    return k.tube([a,[a[0],a[1],a[2]+.16],mid(.16,y+.03),mid(.5,y),mid(.84,y+.03),[b[0],b[1],b[2]+.16],b],.024,color,parent);
  }
  /** Glass thermometer; `set` takes a fraction of its range. */
  function thermometer([x,y,z],length=2,parent=k.root){
    const g=k.group('thermometer',parent);g.position.set(x,y,z);k.cyl(.045,length,[0,length/2,0],'glass',g);k.ball(.055,[0,.02,0],'rose',g);
    k.box([.05,length*.86,.008],[0,length*.53,-.02],'paper',g);const column=k.cyl(.014,1,[0,.5,0],'rose',g);k.ball(.045,[0,length,0],'glass',g);
    return {group:g,set(f){const h=.06+clamp(f)*length*.84;column.scale.y=h;column.position.y=h/2;}};
  }
  /** Wooden mounting board with rubber feet. */
  function board(x,z,w,d,mat='darkWood'){k.box([w,.09,d],[x,BENCH+.065,z],mat);for(const i of [-1,1])for(const j of [-1,1])k.cyl(.05,.03,[x+i*(w/2-.12),BENCH+.012,z+j*(d/2-.12)],'rubber');return BENCH+.11;}
  /** Steam or gas bubbles rising along a column. */
  function bubbles(count,r=.03,mat='glass'){return Array.from({length:count},()=>{const b=k.ball(r,[0,0,0],mat);b.castShadow=false;return b;});}
  /** Aluminium dynamics trolley with four wheels, origin on the track surface. */
  function trolley(color='blue',parent=k.root){
    const g=k.group('dynamics-cart',parent);k.box([.92,.12,.6],[0,.24,0],color,g);k.box([.8,.03,.5],[0,.315,0],'metal',g);
    for(const x of [-.3,.3])for(const z of [-.27,.27]){const w=k.cyl(.11,.06,[x,.12,z],'rubber',g);w.rotation.x=Math.PI/2;k.cyl(.05,.075,[x,.12,z],'metal',g).rotation.x=Math.PI/2;}
    for(const x of [-.47,.47])k.cyl(.05,.07,[x,.24,0],'rubber',g).rotation.z=Math.PI/2;
    return g;
  }
  /** Extruded aluminium rail with a printed ruler on its front edge. */
  function track(x0,x1,range,{z=0,y=BENCH+.18,unit=''}={}){
    const w=x1-x0,cx=(x0+x1)/2;k.box([w,.12,.66],[cx,y-.06,z],'metal');for(const dz of [-.27,.27])k.box([w,.03,.05],[cx,y+.005,z+dz],'steel');
    for(const x of [x0+.3,x1-.3]){k.box([.5,.07,.95],[x,y-.14,z],'navy');}
    if(range)k.scale([cx,y-.06,z+.338],[w,.11],{...range,vertical:false,unit});
    return y+.02;
  }
  /** Magnifying glass on a stand: what is inside it is drawn far larger than life. */
  function magnifier([x,y,z],r){
    const g=k.group('magnifier');g.position.set(x,y,z);k.ring(r,.05,[0,0,0],'brass',g,'z');k.ring(r*.97,.02,[0,0,.05],'steel',g,'z');
    const pane=k.cyl(r*.97,.015,[0,0,-.04],'glass',g);pane.rotation.x=Math.PI/2;pane.castShadow=false;
    k.rod([0,-r,0],[0,BENCH+.1-y,0],.045,'steel',g);k.cyl(.42,.09,[0,BENCH+.05-y,0],'iron',g);return g;
  }
  /** Garden pea: smooth, or wrinkled like the recessive seeds Mendel counted. */
  const peaGeometry=(r,wrinkled)=>{const g=new THREE.SphereGeometry(r,28,20);if(!wrinkled)return g;const p=g.attributes.position,q=new THREE.Vector3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);const n=q.clone().divideScalar(r);q.multiplyScalar(.93+.07*Math.sin(n.x*9+n.y*4)*Math.cos(n.y*8-n.z*6)-.05*Math.abs(Math.sin(n.z*11+n.x*3)));p.setXYZ(i,q.x,q.y,q.z);}g.computeVertexNormals();return g;};
  /** Test tube, origin at its base. */
  function tube(x,y,z,r,h,color,parent=k.root){
    const g=k.group('test-tube',parent);g.position.set(x,y,z);const liquid=k.cyl(r*.86,h*.55,[0,h*.3,0],k.liquidOf(color,.85),g);liquid.castShadow=false;
    const shell=k.lathe([[0,0],[r*.6,.03],[r,r*.8],[r,h-.03],[r*1.15,h]],'glass',[0,0,0],g,24);shell.renderOrder=2;return {group:g,liquid};
  }
  const spin=tau;
  return {balance,measuringCylinder,weight,dialMeter,lead,thermometer,board,bubbles,trolley,track,magnifier,peaGeometry,tube,spin};
}
/** Plausible colour of a solid by its density in g/cm³: wood, plastic, aluminium, steel, brass, lead. */
export function solidFor(k,density){
  const m=k.mats;return density<.95?m.wood:density<2?m.rose:density<4.5?m.metal:density<8.1?m.steel:density<9?m.brass:density<10?m.copper:m.navy;
}
/** Approximate colour of light by frequency in units of 10^14 Hz; outside 4–7.9 the beam is invisible and only hinted at. */
export function lightColour(f){
  if(f<4)return '#5a1414';if(f>7.9)return '#8f7bff';
  const stops=[[4,'#ff2a1f'],[4.8,'#ff7a1a'],[5.2,'#ffe02e'],[5.7,'#3ee052'],[6.3,'#25c8ff'],[6.8,'#3558ff'],[7.9,'#8a35ff']];
  for(let i=1;i<stops.length;i++)if(f<=stops[i][0]){const [a,ca]=stops[i-1],[b,cb]=stops[i];return '#'+new THREE.Color(ca).lerp(new THREE.Color(cb),(f-a)/(b-a)).getHexString();}
  return '#8a35ff';
}
