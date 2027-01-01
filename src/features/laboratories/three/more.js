import { clamp,THREE } from './kit.js';
import { text } from '../i18n.js';
import { BENCH } from './room.js';
import { equipment } from './equipment.js';
import { flight,genotypes,impact,metals,phases,qualitative,saltSolutions,testReagents,testSamples } from '../more-models.js';

/** Arrow along +x or +y whose length follows a value. */
function vector(k,origin,axis,color){
  const pivot=k.group('force-arrow');pivot.position.set(...origin);if(axis==='y')pivot.rotation.z=Math.PI/2;
  const shaft=k.cyl(.035,1,[.5,0,0],color,pivot);shaft.rotation.z=Math.PI/2;
  const head=k.mesh(new THREE.ConeGeometry(.1,.24,16),color,[1,0,0],pivot);head.rotation.z=-Math.PI/2;
  return length=>{const size=Math.abs(length);pivot.visible=size>.02;shaft.scale.y=Math.max(.01,size);shaft.position.x=length/2;head.position.x=length;head.rotation.z=length<0?Math.PI/2:-Math.PI/2;};
}
function wheels(k,parent,half=.28,depth=.34){for(const x of [-half,half])for(const z of [-depth,depth])k.cyl(.11,.07,[x,.1,z],'navy',parent).rotation.x=Math.PI/2;}
const liquidColours={MgSO4:'#dcecf7',ZnSO4:'#e3edf6',FeSO4:'#bfe3b4',CuSO4:'#3f9be8',AgNO3:'#e8eef3'};
const solutionColour=Object.values(liquidColours);
const metalColour=['#c9d0d6','#9fb0bf','#7c7f86','#c87941','#eef1f4'];

export const moreBuilders={
  friction(k,c){
    k.plate([0,0,0],[7,.16,3.6]);const surface=k.box([6.2,.05,1.5],[0,.11,0],'darkWood');
    const block=k.group('friction-block'),body=k.pick(k.box([.9,.6,.8],[0,.3,0],'wood',block),'m','Mass');block.position.y=.14;
    const pull=vector(k,[.5,.35,0],'x','green'),hold=vector(k,[-.5,.12,0],'x','rose');
    const meter=k.pick(k.group('dynamometer'),'f','Pulling force');k.cyl(.13,.95,[0,0,0],'glass',meter).rotation.z=Math.PI/2;k.cyl(.14,.16,[.5,0,0],'enamel',meter).rotation.z=Math.PI/2;k.scale([0,0,.135],[.85,.16],{from:0,to:40,major:10,minor:5,vertical:false,parent:meter});k.ring(.09,.018,[.7,0,0],'steel',meter,'z');k.rod([-.9,0,0],[-.47,0,0],.014,'steel',meter);k.pick(meter,'f','Pulling force');k.pick(surface,'mu','Surface');
    const moving=k.group('moving-set');moving.add(block,meter);for(const g of k.root.children.filter(x=>x.name==='force-arrow'))moving.add(g);
    const top=k.text('F',[0,2.5,0],.2),state=k.text('',[0,2.05,0],.2);
    return(p,v,t)=>{
      body.scale.setScalar(.7+c.norm(p,'m')*.7);body.position.y=.3*body.scale.y;pull(p.f*.06);hold(-v[0]*.06);meter.position.set(1.4+p.f*.06,.5,0);
      moving.position.x=-1.6+Math.min(2.6,.5*v[2]*t*t);surface.scale.y=.6+c.norm(p,'mu')*2;
      top.userData.setText?.(`F = ${p.f} N · Fₜ = ${v[0].toFixed(1)} N`);state.userData.setText?.(text(v[2]>0?{kk:'білеуше жылжиды',ru:'брусок движется',en:'the block moves'}:{kk:'білеуше тұр',ru:'брусок стоит',en:'the block stays'},c.lang));
    };
  },
  fluidPressure(k,c){
    k.plate();const tank=k.vessel([0,.1,0],1.25,3.6,.94,'cyan');k.pick(tank.liquid,'rho','Liquid density');
    const sensor=k.pick(k.group('pressure-sensor'),'h','Depth');k.cyl(.24,.13,[0,0,0],'metal',sensor);k.cyl(.19,.02,[0,-.075,0],'rubber',sensor);k.cyl(.07,.16,[0,.12,0],'brass',sensor);k.pick(sensor,'h','Depth');
    const cable=k.rod([0,3,0],[0,4.2,0],.02,'navy');k.box([.36,3.5,.06],[1.62,1.85,-.03],'wood');k.box([.6,.1,.5],[1.62,BENCH+.05,-.03],'darkWood');k.scale([1.62,1.85,.005],[.3,3.2],{from:10,to:0,major:-1,minor:5,unit:' m'});k.stand(-1.75,4.15,0,k.root,1.9);
    const label=k.text('p = ρgh',[0,4.45,0],.22);
    return(p,v)=>{const y=3.45-p.h*.32;sensor.position.y=y;cable.userData.endpoints([0,y,0],[0,4.2,0]);tank.liquid.material.opacity=.35+c.norm(p,'rho')*.45;label.userData.setText?.(`p = ρgh = ${v[0].toFixed(1)} kPa`);};
  },
  freeFall(k,c){
    k.plate([0,0,0],[4.6,.16,3]);k.box([1.3,.1,1.2],[-.95,BENCH+.05,0],'iron');k.cyl(.05,4.5,[-1,2.35,0],'metal');k.box([.36,4.1,.05],[-1.4,2.2,0],'wood');k.scale([-1.4,2.2,.028],[.3,4],{from:0,to:20,major:5,minor:5,unit:' m'});k.cyl(.55,.06,[.2,BENCH+.03,0],'rubber');
    const arm=k.pick(k.box([1.3,.09,.2],[-.4,1,0],'enamel'),'h','Height'),ball=k.pick(k.ball(.2,[.2,1,0],'metal'),'m','Mass');const label=k.text('t',[.3,4.9,0],.2);
    return(p,v,t)=>{const top=.2+p.h*.2;arm.position.y=top+.18;ball.scale.setScalar(.6+c.norm(p,'m')*.9);ball.position.y=Math.max(.2,top-.5*9.81*t*t*.2);label.userData.setText?.(t>=v[0]-1e-6?`t = ${v[0].toFixed(2)} s · v = ${v[1].toFixed(1)} m/s`:`t = ${t.toFixed(2)} s`);};
  },
  projectile(k,c){
    k.plate([0,0,0],[7.4,.16,3.6]);const scale=6/20.4,dots=Array.from({length:40},()=>k.ball(.035,[0,0,0],'cyan'));
    const barrel=k.pick(k.group('launcher'),'a','Launch angle');barrel.position.set(-3.2,.25,0);k.cyl(.13,.8,[.3,0,0],'enamel',barrel).rotation.z=Math.PI/2;k.cyl(.15,.07,[.68,0,0],'brass',barrel).rotation.z=Math.PI/2;k.cyl(.1,.12,[-.14,0,0],'steel',barrel).rotation.z=Math.PI/2;k.box([.75,.1,.9],[-3.2,BENCH+.05,0],'iron');k.pick(barrel,'a','Launch angle');k.knob([-3.2,.36,1.1],'v','Launch speed');const target=k.group('target');[['rose',.34],['paper',.25],['rose',.16],['paper',.07]].forEach(([mat,r],i)=>k.cyl(r,.02,[0,.012+i*.008,0],mat,target));k.rod([0,0,-.36],[0,.62,-.36],.018,'steel',target);k.box([.26,.16,.015],[.13,.54,-.36],'rose',target);
    k.box([6.1,.03,.3],[-.2,BENCH+.02,.75],'wood');k.scale([-3.2+10*scale,BENCH+.04,.75],[20*scale,.26],{from:0,to:20,major:5,minor:5,unit:' m',vertical:false,rotate:[-Math.PI/2,0,0]});const ball=k.ball(.11,[0,0,0],'rose'),label=k.text('L',[0,3.6,0],.2);
    return(p,v,t)=>{
      // Long throws are drawn at a smaller scale only when they would leave the bench.
      const s=Math.min(scale,6.4/Math.max(1,v[0]),3/Math.max(1,v[1])),full=flight(p).time,a=p.a*Math.PI/180,at=x=>[-3.2+p.v*Math.cos(a)*x*s,.25+(p.v*Math.sin(a)*x-4.905*x*x)*s,0];
      dots.forEach((d,i)=>d.position.set(...at(full*i/39)));target.position.set(at(full)[0],BENCH,0);ball.position.set(...at(Math.min(t,full)));barrel.rotation.z=a;label.userData.setText?.(`L = ${v[0].toFixed(1)} m · H = ${v[1].toFixed(1)} m`);
    };
  },
  collision(k,c){
    k.plate([0,0,0],[7.6,.16,3.6]);const rail=equipment(k).track(-3.7,3.7,{from:0,to:7,major:1,minor:10},{y:BENCH+.16});
    const carts=['rose','blue'].map((color,i)=>{const g=k.group('trolley-'+(i+1));k.box([.94,.08,.5],[0,.17,0],'metal',g);const body=k.box([.8,.34,.5],[0,.36,0],color,g);k.pick(body,i?'m2':'m1','Mass');wheels(k,g,.3,.27);g.position.y=BENCH+.17;return {g,body};});
    const speeds=[vector(k,[0,1.25,0],'x','rose'),vector(k,[0,1.25,0],'x','blue')],arrows=k.root.children.filter(x=>x.name==='force-arrow');
    const label=k.text('p',[0,2.4,0],.2);
    return(p,v,t)=>{
      const [u1,u2]=impact(p),pace=.9,contact=1.7/(p.v*pace),after=Math.max(0,t-contact),before=Math.min(t,contact);
      const x1=clamp(-2.5+p.v*pace*before+u1*pace*after,-3.2,2.35),x2=clamp(u2*pace*after,0,3.2);
      carts[0].g.position.x=after&&!p.e?x2-.8:x1;carts[1].g.position.x=x2;carts.forEach((cart,i)=>{const m=i?p.m2:p.m1;cart.body.scale.y=.6+m*.35;cart.body.position.y=.19+.17*cart.body.scale.y;});
      arrows.forEach((arrow,i)=>arrow.position.x=carts[i].g.position.x);speeds[0]((after?u1:p.v)*.25);speeds[1]((after?u2:0)*.25);
      label.userData.setText?.(`m₁v = ${(p.m1*p.v).toFixed(1)} · m₁u₁ + m₂u₂ = ${v[2].toFixed(1)}`);
    };
  },
  energyTrack(k,c){
    k.plate([0,0,0],[7.4,.16,3.6]);const unit=.62,shape=x=>x*x*.5*1.0;const points=Array.from({length:33},(_,i)=>{const x=-2.5+i*5/32;return [x-1,.2+shape(x)*unit*1.6,0];});
    for(const z of [-.22,.22])k.tube(points.map(([x,y])=>[x,y,z]),.03,'metal');for(const i of [2,8,24,30])k.rod([points[i][0],.1,0],[points[i][0],points[i][1],0],.03,'navy');
    const cart=k.group('energy-cart');k.box([.46,.16,.34],[0,.2,0],'rose',cart);k.box([.2,.1,.28],[-.05,.32,0],'dark',cart);wheels(k,cart,.15,.2);k.pick(cart,'h','Current height');
    const flag=k.pick(k.box([.35,.16,.03],[0,0,0],'green'),'h0','Starting height');k.cyl(.36,.12,[2.6,BENCH+.06,.2],'darkWood');const gauge=k.cyl(.2,2.5,[2.6,1.5,.2],'glass');gauge.renderOrder=2;const bars=['rose','blue'].map(color=>k.cyl(.165,1,[2.6,.6,.2],color));k.scale([2.9,1.48,.2],[.16,2.4],{from:0,to:100,major:25,minor:5,unit:' %'});const tags=['Eₖ','Eₚ'].map(value=>k.text(value,[2.2,1,.3],.14));const label=k.text('E',[0,4.1,0],.2);
    const place=h=>{const x=-Math.sqrt(h/(.5*1.6*1.0)/1);return [x-1,.2+h*unit];};
    return(p,v)=>{const h=Math.min(p.h,p.h0),[x,y]=place(h),[fx,fy]=place(p.h0);cart.position.set(x,y,0);cart.rotation.z=-Math.atan(Math.abs(x+1)*1.0*unit*1.6);flag.position.set(fx-.2,fy+.35,0);const total=v[0]+v[1];let base=.28;bars.forEach((bar,i)=>{const height=Math.max(.01,2.4*v[i]/total);bar.scale.y=height;bar.position.y=base+height/2;tags[i].position.y=base+height/2;tags[i].visible=height>.12;base+=height;});label.userData.setText?.(`Eₖ + Eₚ = ${total.toFixed(1)} J`);};
  },
  metalActivity(k,c){
    k.plate();const beaker=k.vessel([0,.15,0],1,2.1,.72);k.pick(beaker.liquid,'s','Salt solution');const liquid=beaker.liquid;liquid.material=k.material('#3f9be8',{transparent:true,opacity:.55,roughness:.2,metalness:.02}).clone();
    const strip=k.pick(k.box([.5,2.1,.12],[0,1.65,0],'metal'),'a','Metal');strip.material=strip.material.clone();strip.material.metalness=.45;
    const deposit=Array.from({length:60},(_,i)=>k.ball(.055,[(i*37%48)/100-.24,.72+(i*53%96)/100,i%2?.08:-.08],'gold'));const coat=deposit[0].material.clone();coat.metalness=.3;deposit.forEach(d=>d.material=coat);
    const label=k.text('',[0,3.3,0],.22),note=k.text('',[0,2.95,0],.17);
    return(p,v,t)=>{strip.material.color.set(metalColour[p.a]);liquid.material.color.set(solutionColour[p.s]);coat.color.set(p.s===3?'#b4552d':p.s===4?'#b9c0c7':metalColour[p.s]);deposit.forEach((d,i)=>d.visible=v[0]===1&&i<(t>0?Math.min(60,12+t*16):60));label.userData.setText?.(`${metals[p.a]} + ${saltSolutions[p.s]}`);note.userData.setText?.(text(v[0]?{kk:'реакция жүреді',ru:'реакция идёт',en:'reaction occurs'}:{kk:'реакция жүрмейді',ru:'реакция не идёт',en:'no reaction'},c.lang));};
  },
  qualitative(k,c){
    k.plate();k.box([3.6,.07,.16],[0,1.75,.3],'wood');k.box([3.6,.07,.16],[0,1.75,-.3],'wood');k.box([3.6,.1,.7],[0,.28,0],'wood');for(const x of [-1.72,1.72])k.box([.1,1.72,.72],[x,.94,0],'wood');
    const tubes=testSamples.map((name,i)=>{const x=-1.2+i*.8,tube=k.vessel([x,.35,0],.24,1.9,.55,'cyan');tube.liquid.material=k.material('#9fd0ee',{transparent:true,opacity:.62,roughness:.2,metalness:.02}).clone();k.pick(tube.group,'s','Sample');k.text(name,[x,.1,.75],.14);return tube;});
    const dropper=k.group('dropper');k.cyl(.07,.7,[0,0,0],'glass',dropper);k.ball(.14,[0,.45,0],'rose',dropper);k.pick(dropper,'r','Reagent');
    const grains=Array.from({length:34},(_,i)=>k.ball(.068,[0,0,0],'white'));const solid=grains[0].material.clone();solid.metalness=0;grains.forEach(g=>g.material=solid);const bubbles=Array.from({length:14},()=>k.ball(.05,[0,0,0],'white'));const cloud=k.cyl(.215,.62,[0,.72,0],solid);const label=k.text('',[0,3.55,0],.21);
    return(p,v,t)=>{const x=-1.2+p.s*.8,[precipitate,gas,colour]=qualitative(p);dropper.position.set(x,2.75,0);solid.color.set({white:'#ffffff',paleYellow:'#f3ecb0',yellow:'#f2cf3a'}[colour]||'#ffffff');
      cloud.visible=precipitate===1;cloud.position.x=x;
      tubes.forEach((tube,i)=>tube.liquid.visible=!(i===p.s&&precipitate));
      grains.forEach((g,i)=>{g.visible=precipitate===1;const a=i*2.4,r=.17*Math.sqrt((i%11)/11);g.position.set(x+Math.cos(a)*r,.45+Math.floor(i/11)*.08,Math.sin(a)*r);});
      bubbles.forEach((b,i)=>{b.visible=gas===1;b.position.set(x+Math.sin(i*5)*.14,.45+((i*.13+t*.5)%1.1),Math.cos(i*3)*.14);});label.userData.setText?.(`${testSamples[p.s]} + ${testReagents[p.r]}`);};
  },
  mitosis(k,c){
    k.plate([0,0,0],[6.4,.16,3.6]);const membrane=k.material('#9bd6bc',{transparent:true,opacity:.2,roughness:.4,metalness:0,depthWrite:false});
    const cells=[0,1].map(()=>k.mesh(new THREE.SphereGeometry(1.35,32,20),membrane,[0,1.9,0]));k.pick(cells[0],'p','Cell stage');
    const count=16,colors=['rose','blue','gold','purple'],bars=Array.from({length:count*2},(_,i)=>k.mesh(new THREE.CapsuleGeometry(.055,.36,4,12),colors[Math.floor(i/2)%4],[0,0,0]));k.pick(bars[0],'n','Chromosome number');
    k.cyl(.8,.12,[0,BENCH+.07,0],'darkWood');k.ring(.55,.045,[0,.66,0],'steel');for(const a of[0,2.1,4.2])k.rod([Math.cos(a)*.55,.15,Math.sin(a)*.55],[Math.cos(a)*.55,.66,Math.sin(a)*.55],.03,'steel');const envelopes=[0,1].map(()=>k.mesh(new THREE.SphereGeometry(1.02,32,20),k.material('#b79be0',{transparent:true,opacity:.16,roughness:.5,metalness:0,depthWrite:false}),[0,1.9,0]));const poles=[-1,1].map(()=>k.ball(.08,[0,1.9,0],'navy')),fibres=Array.from({length:8},()=>k.rod([0,0,0],[1,0,0],.008,'metal'));const label=k.text('',[0,3.85,0],.2),sum=k.text('',[0,3.5,0],.18);
    return(p,v)=>{
      const shown=Math.min(count,p.n),double=p.p!==0&&p.p!==4,split=p.p>=3,gap=p.p===4?1.5:p.p===3?.85:0;
      envelopes.forEach((shell,i)=>{shell.visible=p.p===0||p.p===1?i===0:p.p===4;shell.position.x=p.p===4?(i?1.5:-1.5):0;shell.scale.setScalar(p.p===4?.72:1);});cells[1].visible=p.p===4;cells.forEach((cell,i)=>{cell.position.x=p.p===4?(i?1.5:-1.5):0;cell.scale.set(p.p===3?1.35:p.p===4?.86:1,p.p===4?.86:1,p.p===4?.86:1);});
      bars.forEach((bar,i)=>{const n=Math.floor(i/2),second=i%2===1;bar.visible=n<shown&&(!second||double||p.p===4);
        const row=(n-(shown-1)/2)*Math.min(.24,2/shown);
        if(p.p<2){const a=n*2.4,r=.85*Math.sqrt((n+.5)/shown);bar.position.set(Math.cos(a)*r,1.9+Math.sin(a)*r,Math.sin(n*4)*.3);bar.rotation.z=n+(double?(second?.38:-.38):0);}
        else if(p.p===2){bar.position.set(second?.03:-.03,1.9+row,0);bar.rotation.z=second?-.42:.42;}
        else{bar.position.set((second?1:-1)*gap,1.9+row,0);bar.rotation.z=(second?-1:1)*(p.p===3?1.1:.5);}});
      const spindle=p.p===2||p.p===3;poles.forEach((pole,i)=>{pole.visible=spindle;pole.position.x=(i?1:-1)*(p.p===3?1.6:1.2);});fibres.forEach((f,i)=>{f.visible=spindle;const side=i%2?1:-1;f.userData.endpoints([side*(p.p===3?1.6:1.2),1.9,0],[split?side*gap:0,1.9+(Math.floor(i/2)-1.5)*.45,0]);});
      label.userData.setText?.(text(phases[p.p],c.lang));sum.userData.setText?.(text({kk:`хромосома: ${v[0]} · ДНҚ: ${v[1]}`,ru:`хромосом: ${v[0]} · ДНК: ${v[1]}`,en:`chromosomes: ${v[0]} · DNA: ${v[1]}`},c.lang));
    };
  },
  dna(k,c){
    k.plate([0,0,0],[6.4,.16,3.6]);const pairs=20,rise=.27,base={A:'green',T:'rose',G:'gold',C:'blue'};
    for(const x of [-1.9,1.9]){k.cyl(.34,.07,[x,BENCH+.04,0],'darkWood');k.rod([x,.1,0],[x,1.9,0],.035,'metal');}
    const rungs=Array.from({length:pairs},(_,i)=>{const a=i*.55,x=-2.6+i*rise,y=Math.cos(a)*.75,z=Math.sin(a)*.75;return [k.rod([x,1.9+y,z],[x,1.9,0],.055,'green'),k.rod([x,1.9,0],[x,1.9-y,-z],.055,'rose')];});
    for(const side of [1,-1])k.tube(Array.from({length:60},(_,i)=>{const n=i*(pairs-1)/59,a=n*.55;return [-2.6+n*rise,1.9+side*Math.cos(a)*.78,side*Math.sin(a)*.78];}),.07,'metal');
    k.pick(rungs[0][0],'a','Adenine');k.pick(rungs[pairs-1][0],'n','Length');Object.entries(base).forEach(([name,color],i)=>{k.ball(.1,[-1.5+i*1,.45,.9],color);k.text(name,[-1.25+i*1,.45,.9],.17);});const label=k.text('',[0,3.3,0],.21);
    return(p)=>{const at=Math.round(pairs*p.a/50);rungs.forEach(([left,right],i)=>{const isAT=(i*7)%pairs<at,flip=i%2;left.material=k.mats[isAT?(flip?'rose':'green'):(flip?'blue':'gold')];right.material=k.mats[isAT?(flip?'green':'rose'):(flip?'gold':'blue')];});label.userData.setText?.(`A = T = ${p.a}% · G = C = ${50-p.a}%`);};
  },
  dihybrid(k,c){
    k.root.userData.readoutAt=[3.5,BENCH,-.9];    k.plate([0,0,0],[6,.16,4.6]);const shade=['green','gold','blue','rose'],cells=Array.from({length:16},(_,i)=>k.box([.62,.1,.62],[-1.05+(i%4)*.7,.3,-1.05+Math.floor(i/4)*.7],'green'));k.pick(cells[0],'f','First parent');k.pick(cells[15],'m','Second parent');
    const e=equipment(k),forms=[e.peaGeometry(.21,false),e.peaGeometry(.21,true)],pea=['#e3bd3b','#e3bd3b','#5f9a3a','#5f9a3a'].map(color=>k.material(color,{roughness:.5,metalness:0}));k.box([3.1,.1,3.1],[0,BENCH+.1,0],'darkWood');const seeds=cells.map(cell=>k.mesh(forms[0],pea[0],[cell.position.x,.54,cell.position.z])),cols=Array.from({length:4},(_,i)=>k.text('AB',[-1.05+i*.7,.55,-1.75],.15)),rows=Array.from({length:4},(_,i)=>k.text('AB',[-1.8,.55,-1.05+i*.7],.15));
    shade.forEach((_,i)=>{k.mesh(forms[i%2],pea[i],[1.85,.3,-.9+i*.55]);k.geometries.add(forms[1]);k.text(['A_B_','A_bb','aaB_','aabb'][i],[2.3,.35,-.9+i*.55],.15);});const label=k.text('',[0,2.2,0],.22);
    const gametes=g=>[0,1,2,3].map(i=>g[i>>1]+g[2+(i&1)]);
    return(p)=>{const a=gametes(genotypes[p.f]),b=gametes(genotypes[p.m]);cols.forEach((t,i)=>t.userData.setText?.(a[i]));rows.forEach((t,i)=>t.userData.setText?.(b[i]));cells.forEach((cell,i)=>{const g=a[i%4]+b[Math.floor(i/4)],n=(g.includes('A')?0:2)+(g.includes('B')?0:1);cell.material=n%2?k.mats.wood:k.mats.paper;seeds[i].material=pea[n];seeds[i].geometry=forms[n%2];seeds[i].userData.phenotype=n;});label.userData.setText?.(genotypes[p.f]+' × '+genotypes[p.m]);};
  },
};
