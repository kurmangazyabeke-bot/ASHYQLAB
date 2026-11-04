import { THREE,palette } from './kit.js';
import { text } from '../i18n.js';
export function buildLanguage(k,c){
  const {lab,bp}=c,q=lab.challenge,items=q.type==='sequence'?q.answer:q.options;
  let sourceShelves=[];
  k.plate([0,0,0],[7,.16,4.6]);
  const tokens=items.map((word,id)=>{
    const g=k.group('word-'+id),width=Math.min(2.3,Math.max(.65,String(word).length*.115+.3));
    const body=k.box([width,.32,.52],[0,0,0],['blue','purple','cyan','rose','gold'][id%5],g);
    const label=k.text(word,[0,.29,.07],.2,'#18243c',g);if(label.scale.x>width*.96)label.scale.multiplyScalar(width*.96/label.scale.x);
    if(label.material){label.material.depthTest=false;label.renderOrder=4;}
    k.pick(g,null,word,{token:id});return {g,body,width};
  });
  if(q.type==='sequence'){
    sourceShelves=Array.from({length:3},(_,i)=>k.box([5.7,.07,.72],[0,.48+i*.85,1.3],'white'));
    for(const x of[-2.85,2.85])k.rod([x,.3,1.3],[x,2.3,1.3],.025,'metal');
    if(bp.variant===0){
      // Word wagons lock onto a sentence railway.
      for(const z of[-.35,.35])k.rod([-3,.5,z],[3,.5,z],.035,'metal');
      for(let i=0;i<12;i++)k.box([.12,.04,.9],[-2.8+i*.5,.47,0],'navy');
    }else if(bp.variant===1){
      // A sentence bridge: each selected word becomes a structural span.
      for(const x of[-2.8,2.8]){k.box([.22,1.3,.6],[x,.7,0],'navy');k.rod([x,1.4,0],[x,2.1,0],.025);}
      k.tube([[-2.8,2.1,0],[-1.4,1.1,0],[1.4,1.1,0],[2.8,2.1,0]],.025,'gold');
    }else{
      // A syntax hub with mechanical links to its ordered word modules.
      k.cyl(.65,.25,[0,.6,0],'navy');k.ring(1.9,.025,[0,.7,0],'metal');for(let i=0;i<8;i++){const a=i/8*Math.PI*2;k.rod([0,.65,0],[Math.cos(a)*2,.65,Math.sin(a)*1.4],.018,'metal');}
    }
  }else if(q.type==='classify'){
    if(bp.variant===0){
    // Selected words pass from a conveyor into a sorting magazine.
    k.box([5.8,.15,.9],[0,.4,1.2],'navy');for(let i=0;i<15;i++){const roller=k.cyl(.11,.85,[-2.7+i*.38,.5,1.2],'metal');roller.rotation.x=Math.PI/2;}
    for(const x of[-1.5,1.5]){k.box([2.4,.14,1.3],[x,.4,-1],'white');k.box([2.4,.65,.07],[x,.7,-1.65],x<0?'blue':'rose');k.text(x<0?'SELECTED':'AVAILABLE',[x,1.3,-1.3],.15);}
    const picker=k.gear([0,2.4,0],.28);k.rod([0,2.4,0],[1.3,2.4,0],.045);k.rod([1.3,2.4,0],[1.3,1.9,0],.035);k.updates.push((p,v,t)=>picker.rotation.z=t*.15);
    }else if(bp.variant===1){
      // A branching classification tree with a separate rack for selected words.
      k.rod([0,.3,0],[0,2.5,0],.07,'metal');
      for(const side of[-1,1]){k.rod([0,1.3,0],[side*2.3,2.5,0],.05,side<0?'blue':'rose');for(let i=0;i<4;i++)k.box([.8,.08,.75],[side*(.8+i%2*1.2),.6+Math.floor(i/2)*.9,0],side<0?'blue':'rose');}
    }else{
      // An elevator sorter: words leave the feed rack for a vertical magazine.
      for(const x of[-.3,.3])k.rod([x,.3,0],[x,3,0],.05,'metal');
      const elevator=k.box([1.1,.13,.9],[0,.8,0],'gold');
      for(const x of[-2,2]){k.box([1.8,2.8,.12],[x,1.6,-.3],'navy');for(let i=0;i<4;i++)k.box([1.9,.09,.9],[x,.5+i*.65,0],'metal');}
      k.updates.push((p,v,t,state)=>elevator.position.y=.6+(state.answer?.length||0)*.2);
    }
  }else{
    if(bp.variant===0){
    // A rotary answer lock rather than a flat multiple-choice card.
    k.cyl(1.6,.25,[0,.5,0],'navy');k.ring(1.65,.04,[0,.65,0],'gold');const hub=k.gear([0,1.15,0],.35);hub.rotation.x=Math.PI/2;
    for(let i=0;i<items.length;i++){const a=i/items.length*Math.PI*2;k.rod([0,.75,0],[Math.cos(a)*1.8,.75,Math.sin(a)*1.3],.035,'metal');}
    }else if(bp.variant===1){
      // Pull-out answer volumes in a two-level library cabinet.
      k.box([5.5,2.4,.13],[0,1.5,-.8],'navy');
      for(const y of[.4,1.5,2.65])k.box([5.5,.1,1.3],[0,y,-.2],'white');
      for(const x of[-2.7,0,2.7])k.box([.09,2.25,1.3],[x,1.5,-.2],'metal');
      tokens.forEach(({body,g})=>{body.scale.y=2.4;g.children.filter(o=>o.isSprite).forEach(label=>label.position.y=.5);});
    }else{
      // Answer gates: selecting a gate moves its answer module onto the bridge.
      for(let i=0;i<items.length;i++){const x=(i-(items.length-1)/2)*Math.min(1.5,5/Math.max(1,items.length-1));k.box([.8,.14,1.3],[x,.35,0],'navy');for(const side of[-1,1])k.rod([x+side*.36,.4,-.2],[x+side*.36,1.8,-.2],.035,'metal');k.rod([x-.36,1.8,-.2],[x+.36,1.8,-.2],.035,'metal');}
    }
  }
  const title={sequence:{kk:'СӨЙЛЕМ КОНСТРУКТОРЫ',ru:'КОНСТРУКТОР ПРЕДЛОЖЕНИЯ',en:'WORD ASSEMBLY'},classify:{kk:'СӨЗ СҰРЫПТАҒЫШ',ru:'СОРТИРОВЩИК СЛОВ',en:'WORD SORTER'},choice:{kk:'ЖАУАП МЕХАНИЗМІ',ru:'МЕХАНИЗМ ОТВЕТА',en:'ANSWER LOCK'}};
  k.text(text(title[q.type],c.lang),[0,3.3,0],.2);
  return(p,v,t,state={answer:[],passed:false})=>{
    const answer=state.answer||[],unselected=items.map((_,i)=>i).filter(i=>!answer.includes(i));
    function rack(ids,selected){
      const rows=[[]];let width=0;
      for(const id of ids){const w=tokens[id].width;if(width+w+.14>5.6&&rows.at(-1).length){rows.push([]);width=0;}rows.at(-1).push(id);width+=w+.14;}
      if(!selected)sourceShelves.forEach((s,i)=>s.visible=i<rows.length&&ids.length>0);
      rows.forEach((row,r)=>{const total=row.reduce((sum,id)=>sum+tokens[id].width+.14,0)-.14;let x=-total/2;for(const id of row){const token=tokens[id];token.g.position.set(x+token.width/2,selected?(bp.variant===1?1.05:.85):.7+r*.85,selected?-.4-r*.7:1.3);x+=token.width+.14;}});
    }
    if(q.type==='sequence'){rack(answer,true);rack(unselected,false);}
    tokens.forEach(({g,body},id)=>{
      const selected=answer.includes(id),index=selected?answer.indexOf(id):unselected.indexOf(id),count=selected?answer.length:unselected.length;
      if(q.type==='sequence'){
        if(bp.variant===2&&selected){const a=index/Math.max(1,count)*Math.PI*2;g.position.set(Math.cos(a)*2,.95,Math.sin(a)*1.1-.4);}
      }else if(q.type==='classify'){
        if(bp.variant===0)g.position.set(selected?-2+(index%3)*.7:-2.5+(index%5)*1.15,.8+Math.floor(index/(selected?3:5))*.55,selected?-1:1.2);
        else if(bp.variant===1)g.position.set((selected?-1:1)*(.85+index%2*1.2),.8+Math.floor(index/2)*.7,.1);
        else g.position.set(selected?2:-2,.7+index%4*.65,Math.floor(index/4)*.65+.1);
      }else if(bp.variant===0){const a=id/items.length*Math.PI*2;g.position.set(Math.cos(a)*1.8,selected?1.35:.85,Math.sin(a)*1.25);}
      else if(bp.variant===1)g.position.set((id%2?1:-1)*1.35,.95+Math.floor(id/2)*1.05,selected?1.05:-.1);
      else g.position.set((id-(items.length-1)/2)*Math.min(1.5,5/Math.max(1,items.length-1)),selected?1.6:.9,selected?.8:0);
      body.material=state.passed?k.mats.green:selected?k.mats.gold:k.mats[['blue','purple','cyan','rose'][id%4]];
    });
  };
}
