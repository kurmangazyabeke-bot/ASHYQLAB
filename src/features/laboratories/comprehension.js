import { formatNumber,text,tr,unitText,formulaText } from './i18n.js';
import { models,parametersFor,calculate } from './models.js';
import { observationEnd } from './execution.js';
import { dynamicModels } from './run-engine.js';
import { chemistryDuration } from './chemistry.js';

/*
 * Every investigation ends with the same three checks, built from its own model:
 *   1. predict the direction of a change, 2. read or calculate a value under a condition
 *      that is not among the ready-made trials, 3. transfer the relationship.
 * Answers come from the same equations as the apparatus, so they cannot drift apart from it.
 */
const isSwitch=c=>!!c.options||c.step===1&&c.max-c.min===1;
const snap=(c,v)=>Number((c.min+Math.round((Math.min(c.max,Math.max(c.min,v))-c.min)/c.step)*c.step).toFixed(5));
const same=(a,b)=>Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
const readable=v=>Number.isFinite(v)&&(v===0||Math.abs(v)>=.01&&Math.abs(v)<1e6);
const outputName=(definition,i,lang)=>text(definition.outputs[i].label,lang);
const amount=(c,v,lang)=>{if(c.options)return text(c.options[v],lang);const unit=unitText(c.unit,lang);return formatNumber(v,lang).replace('-','−')+(unit?(/^[°%×]$/.test(unit)?'':/^10/.test(unit)?'·':' ')+unit:'');};
const factors=[.25,.5,1,2,4];

function timeFor(lab,p){
  if(!dynamicModels.has(lab.model))return 0;
  const wanted=lab.presets.find(x=>x.time!==undefined)?.time??lab.observationTime??(lab.model==='capacitor'?1:10);
  return Math.min(observationEnd(lab,p),wanted);
}
const build={};
function questionsFor(lab){
  if(build[lab.id])return build[lab.id];
  const definition=models[lab.model],controls=definition.controls,base={...parametersFor(lab),...lab.presets[0].parameters};
  // Chemistry trials are compared when the process has finished; other timed trials at one shared moment.
  const process=chemistryDuration(lab,base)!==null,time=process?null:Math.min(...lab.presets.map(p=>timeFor(lab,p.parameters)));
  const values=p=>calculate(lab,p,process?chemistryDuration(lab,p):time);
  const changing=controls.filter(c=>!isSwitch(c)&&new Set(lab.presets.map(p=>p.parameters[c.key])).size>1);
  const list=[];

  const comparison=(output,avoidTie=false)=>{
    const results=lab.presets.map(p=>values(p.parameters)[output]),best=Math.max(...results),winners=results.filter(v=>same(v,best)).length;
    if(winners!==1&&winners!==results.length||avoidTie&&winners!==1)return null;
    return {kind:'comparison',output,answer:winners===1?results.findIndex(v=>same(v,best)):results.length};
  };
  // 1. Direction of change
  for(const c of changing){
    const all=lab.presets.map(p=>p.parameters[c.key]),from=Math.min(...all),to=Math.max(...all);
    // Around an optimum the two ends can tie: then ask about the rising half only.
    const middle=all.find(v=>v!==from&&v!==to),at=v=>values({...base,[c.key]:v})[0];
    const peak=middle!==undefined&&same(at(from),at(to))&&!same(at(from),at(middle));
    if(peak){list.push({kind:'direction',control:c,output:0,from,to:middle,answer:at(middle)>at(from)?0:1});break;}
    const a=at(from),b=at(to);
    if(!Number.isFinite(a)||!Number.isFinite(b))continue;
    list.push({kind:'direction',control:c,output:0,from,to,answer:same(a,b)?2:b>a?0:1});break;
  }
  if(!list.length)for(let i=0;i<definition.outputs.length&&!list.length;i++){const q=comparison(i);if(q)list.push(q);}

  // 2. A value under a new condition
  const used=new Set(lab.presets.map(p=>JSON.stringify(controls.map(c=>p.parameters[c.key]))));
  const field=changing[0]||controls[0],middle=lab.presets[Math.min(1,lab.presets.length-1)].parameters,candidates=[];
  const [low,high]=[Math.min(...lab.presets.map(p=>p.parameters[field.key])),Math.max(...lab.presets.map(p=>p.parameters[field.key]))];
  for(const v of [low+(high-low)*.75,low+(high-low)*.25,(low+high)/2,high+field.step,low-field.step,field.min,field.max])candidates.push({...base,...middle,[field.key]:snap(field,v)});
  for(const c of controls)candidates.push({...base,...middle,[c.key]:snap(c,middle[c.key]+c.step)},{...base,...middle,[c.key]:snap(c,middle[c.key]-c.step)});
  for(const c of controls)if(c.options)for(let v=0;v<=c.max;v++)candidates.push({...base,[c.key]:v});
  for(const c of controls)candidates.push({...base,[c.key]:isSwitch(c)?(base[c.key]+1)%(c.max+1):base[c.key]});
  search:for(const strict of [true,false])for(const output of definition.outputs.keys())for(const p of candidates){
    const answer=values(p)[output];
    if(strict&&used.has(JSON.stringify(controls.map(c=>p[c.key])))||!readable(answer)||strict&&answer===0)continue;
    list.push({kind:'value',parameters:p,process,time:!process&&dynamicModels.has(lab.model)?time:null,output,answer});break search;
  }

  // 3. Transfer: proportionality where the model has it, otherwise the strongest trial
  transfer:for(const output of [...definition.outputs.keys()].reverse())for(const c of [...changing,...controls.filter(c=>!changing.includes(c)&&!isSwitch(c))]){
    if(!c||c.min<0)continue;
    const unit=Math.max(c.step,(c.max-c.min)/20),points=[snap(c,c.min+unit*2),snap(c,c.min+unit*5),snap(c,(c.min+c.max)/2*.8)].filter(v=>v>0&&v*2<=c.max&&same(snap(c,v*2),v*2));
    if(new Set(points).size<2)continue;
    const ratios=points.map(v=>values({...base,[c.key]:v*2})[output]/values({...base,[c.key]:v})[output]);
    const factor=factors.find(f=>ratios.every(r=>Math.abs(r-f)<1e-6));
    if(factor!==undefined&&factor!==1){list.push({kind:'scaling',control:c,output,answer:factors.indexOf(factor)});break transfer;}
  }
  if(list.length<3)for(let i=definition.outputs.length-1;i>=0&&list.length<3;i--){const q=comparison(i);if(q&&!(list[0].kind==='comparison'&&list[0].output===i))list.push(q);}
  if(list.length<3){
    const first=list.find(q=>q.kind==='value');
    for(const p of candidates){const answer=values(p)[first.output];if(readable(answer)&&!same(answer,first.answer)){list.push({...first,parameters:p,answer});break;}}
  }
  return build[lab.id]=list;
}

const copy=(kk,ru,en,lang)=>text(tr(kk,ru,en),lang);
const directions=lang=>[copy('артады','увеличится','increases',lang),copy('азаяды','уменьшится','decreases',lang),copy('өзгермейді','не изменится','does not change',lang)];
const scaling=lang=>[copy('4 есе азаяды','уменьшится в 4 раза','becomes 4 times smaller',lang),copy('2 есе азаяды','уменьшится в 2 раза','is halved',lang),copy('өзгермейді','не изменится','does not change',lang),copy('2 есе артады','увеличится в 2 раза','doubles',lang),copy('4 есе артады','увеличится в 4 раза','becomes 4 times larger',lang)];

/** Localized questions: {label, options?, unit?, hint}. */
export function comprehensionQuestions(lab,lang){
  const definition=models[lab.model];
  return questionsFor(lab).map(q=>{
    const name=`«${outputName(definition,q.output,lang)}»`;
    if(q.kind==='direction'){
      const label=`«${text(q.control.label,lang)}»`,a=amount(q.control,q.from,lang),b=amount(q.control,q.to,lang);
      return {label:copy(`${label} ${a} мәнінен ${b} мәніне дейін артты, қалған шарттар бұрынғыдай. ${name} қалай өзгереді?`,`${label} меняется от ${a} до ${b}, остальные условия прежние. Что произойдёт с величиной ${name}?`,`${label} goes from ${a} to ${b} with everything else unchanged. What happens to ${name}?`,lang),options:directions(lang),
        hint:copy('Шеткі екі шартты орнатып, көрсеткіштерді салыстырыңыз.','Установите два крайних условия и сравните показания.','Set the two extreme conditions and compare the readings.',lang)};
    }
    if(q.kind==='value'){
      const conditions=definition.controls.map(c=>`${text(c.label,lang)} = ${amount(c,q.parameters[c.key],lang)}`);
      if(q.time!==null)conditions.push(`t = ${formatNumber(q.time,lang)} ${unitText('s',lang)}`);
      const end=q.process?copy(' Процесс аяқталғандағы мәнді алыңыз.',' Берите значение в конце процесса.',' Use the value when the process has finished.',lang):'';
      return {label:copy(`Жаңа шарт: ${conditions.join('; ')}. ${name} мәнін есептеңіз немесе өлшеңіз.`,`Новое условие: ${conditions.join('; ')}. Вычислите или измерьте величину ${name}.`,`New condition: ${conditions.join('; ')}. Calculate or measure ${name}.`,lang)+end,unit:unitText(definition.outputs[q.output].unit,lang),
        hint:copy(`Формуланы қолданыңыз: ${formulaText(definition.formula,lang)}. Бірліктерді тексеріңіз.`,`Используйте формулу: ${formulaText(definition.formula,lang)}. Проверьте единицы измерения.`,`Use the formula: ${formulaText(definition.formula,lang)}. Check the units.`,lang)};
    }
    if(q.kind==='scaling'){
      const label=`«${text(q.control.label,lang)}»`;
      return {label:copy(`Басқа ештеңе өзгермей, ${label} екі есе артса, ${name} қалай өзгереді?`,`Если увеличить ${label} вдвое, а остальное не менять, то величина ${name}…`,`If ${label} doubles and nothing else changes, ${name}…`,lang),options:scaling(lang),
        hint:copy(`Формулада осы шаманың дәрежесіне қараңыз: ${formulaText(definition.formula,lang)}.`,`Посмотрите, в какой степени эта величина входит в формулу: ${formulaText(definition.formula,lang)}.`,`Look at the power of this quantity in the formula: ${formulaText(definition.formula,lang)}.`,lang)};
    }
    return {label:copy(`Дайын шарттардың қайсысында ${name} ең үлкен?`,`При каком из готовых условий величина ${name} наибольшая?`,`Which ready-made condition gives the largest ${name}?`,lang),options:[...lab.presets.map((p,i)=>`${'ABCDEFGH'[i]} · ${text(p.name,lang).replace(/^[ABC] · /,'')}`),copy('Барлығында бірдей','Везде одинаково','Equal in all of them',lang)],
      hint:copy('Әр шартты орнатып, кестедегі мәндерді салыстырыңыз.','Установите каждое условие и сравните значения в таблице.','Set each condition and compare the values in the table.',lang)};
  });
}

/** One boolean per question. Number answers accept 3% so that a careful instrument reading also counts. */
export function checkComprehension(lab,answers=[]){
  return questionsFor(lab).map((q,i)=>{
    const raw=answers[i];if(raw===undefined||raw===null||String(raw).trim()==='')return false;
    const value=Number(String(raw).replace(/\s/g,'').replace('−','-').replace(',','.'));
    if(!Number.isFinite(value))return false;
    return q.kind==='value'?Math.abs(value-q.answer)<=Math.max(.0051,Math.abs(q.answer)*.03):value===q.answer;
  });
}
export const correctComprehension=lab=>questionsFor(lab).map(q=>q.answer);
export const cleanAnswers=raw=>Array.isArray(raw)?raw.slice(0,3).map(v=>typeof v==='string'?v.slice(0,40):''):[];
