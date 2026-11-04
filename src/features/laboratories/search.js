import { labs,subjects } from './catalog.js';
const normalize=value=>String(value).normalize('NFKC').toLowerCase().replace(/(grade|класс|сынып)(?=\d)/gu,'$1 ').replace(/(\d+)(?=класс|сынып|grade)/gu,'$1 ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const index=labs.map(lab=>({lab,title:normalize(Object.values(lab.title).join(' ')),subject:normalize(Object.values(subjects[lab.subject].name).join(' ')),detail:normalize(Object.values(lab.investigation||{}).join(' '))}));
const gradeWords=new Set(['класс','классы','сынып','сыныптар','grade','grades']);
const subjectWords=new Set(index.flatMap(row=>row.subject.split(' ')).filter(word=>word.length>2));
const titleRelevance=(title,token)=>title.split(' ').includes(token)?12:title.split(' ').some(word=>word.startsWith(token))?8:title.includes(token)?4:0;
export function searchLabs(query){
  const words=normalize(query).split(/\s+/).filter(Boolean);
  let gradeIndex=-1;
  for(let i=0;i<words.length;i++)if(gradeWords.has(words[i])){
    const adjacent=[i-1,i+1].find(j=>/^\d+$/.test(words[j]||''));
    if(adjacent!==undefined){if(Number(words[adjacent])<1||Number(words[adjacent])>11)return [];gradeIndex=adjacent;break;}
  }
  const numbers=words.map((word,i)=>/^(?:[1-9]|1[01])$/.test(word)?i:-1).filter(i=>i>=0);
  if(gradeIndex<0&&numbers.length===1&&(words.length===1||words.some(word=>subjectWords.has(word))))gradeIndex=numbers[0];
  const tokens=words.map((word,i)=>({word,grade:i===gradeIndex})).filter(t=>!gradeWords.has(t.word));
  if(!tokens.length)return labs;
  const found=[];
  for(const row of index){let score=0,match=true;
    for(const {word:token,grade} of tokens){
      if(grade){if(row.lab.grade!==Number(token)){match=false;break;}score+=2;}
      else if(row.title.includes(token))score+=titleRelevance(row.title,token);
      else if(row.subject.includes(token))score+=3;
      else if(row.detail.includes(token))score++;
      else{match=false;break;}
    }
    if(match)found.push({...row,score});
  }
  return found.sort((a,b)=>b.score-a.score||a.lab.grade-b.lab.grade||a.lab.id.localeCompare(b.lab.id)).map(r=>r.lab);
}
