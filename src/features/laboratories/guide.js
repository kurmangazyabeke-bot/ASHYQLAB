import { text,unitText,formatNumber } from './i18n.js';
import { models } from './models.js';
import { guideContent } from './guide-content.js';
import { practicalActive } from './practical.js';
import { weighingActive,serialDilutionActive } from './chemistry-protocol.js';
import { assessedSamples,assessmentConditions } from './measurement-data.js';
import { dynamicModels } from './run-engine.js';
import { timedApparatus } from './execution.js';
import { chemistryDuration } from './chemistry.js';
import { esc } from './ui.js';

const index=lang=>Math.max(0,['kk','ru','en'].indexOf(lang));
const say=(lang,kk,ru,en)=>text({kk,ru,en},lang);
/** Which quantities this particular lesson changes and which it keeps the same. */
export function lessonFactors(lab){
  const controls=models[lab.model].controls,varied=controls.filter(c=>new Set(lab.presets.map(p=>p.parameters[c.key])).size>1);
  return {varied,fixed:controls.filter(c=>!varied.includes(c))};
}
export function lessonGuide(lab,lang){
  const copy=guideContent[lab.model],i=index(lang),{varied,fixed}=lessonFactors(lab),names=list=>list.map(c=>'«'+text(c.label,lang).replace(/^[01]:.*$/,c.key.toUpperCase())+'»').join(', ');
  const change=!varied.length?say(lang,'Шарттар тұрақты, уақыт өзгереді.','Условия постоянны, меняется время.','Conditions stay the same while time passes.'):
    say(lang,'Өзгертеміз: ','Меняем: ','We change: ')+names(varied)+'.'+(fixed.length?' '+say(lang,'Өзгертпейміз: ','Не трогаем: ','We keep: ')+names(fixed)+'.':'');
  return {question:text(lab.investigation,lang),use:copy.use[i],why:copy.why[i],change};
}
export function guideMarkup(lab,definition,lang,formula){
  const g=lessonGuide(lab,lang),card=(n,title,body)=>`<div class="guide-card"><h2><i>${n}</i>${title}</h2>${body}</div>`;
  return `<section class="panel lesson-guide" aria-label="${say(lang,'Тәжірибе туралы','Об этом опыте','About this experiment')}"><div class="guide-cards">
    ${card('?',say(lang,'Нені анықтаймыз','Что выясняем','What we find out'),`<p class="research-question">${esc(g.question)}</p>`)}
    ${card('★',say(lang,'Бұл не үшін керек','Зачем это нужно','What it is for'),`<p>${esc(g.use)}</p>`)}
    ${card('!',say(lang,'Неге дәл осылай','Почему именно так','Why this way'),`<p>${esc(g.why)}</p>`)}
  </div><details class="guide-theory"><summary>${say(lang,'Формула және түсіндірме','Формула и объяснение','Formula and explanation')}</summary><p>${esc(text(definition.explanation,lang))}</p><pre class="formula">${esc(formula)}</pre></details></section>`;
}
/** Ready predictions so a pupil can start with one tap and then edit the sentence. */
export function predictions(lab,lang){
  const {varied}=lessonFactors(lab),output=models[lab.model].outputs[0];if(varied.length!==1||varied[0].options)return [];
  const x=text(varied[0].label,lang),y=text(output.label,lang);
  return [['↗',say(lang,'артады','увеличится','will increase')],['↘',say(lang,'кемиді','уменьшится','will decrease')],['→',say(lang,'өзгермейді','не изменится','will stay the same')]]
    .map(([arrow,verb])=>({label:arrow+' '+verb,text:say(lang,`«${x}» артса, «${y}» ${verb}.`,`Если увеличить «${x}», то «${y}» ${verb}.`,`If “${x}” goes up, “${y}” ${verb}.`)}));
}
export const coachMarkup=lang=>`<div class="lab-coach" id="lab-coach" role="status"><span class="coach-step" id="coach-step"></span><div class="coach-copy"><strong id="coach-title"></strong><p id="coach-why"></p></div><button type="button" class="primary" id="coach-action"></button></div>`;
const same=(a,b)=>Object.keys(b).every(key=>Math.abs(a[key]-b[key])<1e-6);
/** The single next thing to do, why it matters, and the control that does it. */
export function nextAction(lab,state,{running=false}={},lang='ru'){
  const s=(kk,ru,en)=>say(lang,kk,ru,en),done=assessmentConditions(lab,state);
  if(state.completed)return {step:5,title:s('Жұмыс аяқталды','Работа завершена','Work completed'),why:s('Есепті жүктеп алыңыз немесе келесі тәжірибеге өтіңіз.','Скачайте отчёт или переходите к следующему опыту.','Download the report or go to the next experiment.'),label:s('Есепті жүктеу','Скачать отчёт','Download report'),target:'#download',kind:'click'};
  if(state.hypothesis.trim().length<10)return {step:1,title:s('Алдымен болжам жасаңыз','Сначала предположите, что получится','First predict what will happen'),why:s('Болжам болмаса, кез келген нәтиже «солай болуы керек» сияқты көрінеді. Қателесу қалыпты.','Без прогноза любой результат кажется очевидным. Ошибиться не страшно.','Without a prediction any result looks obvious. Being wrong is fine.'),label:s('Болжам жазу','Сделать прогноз','Make a prediction'),target:'#hypothesis',kind:'focus'};
  if(done<3){
    const count=` · ${done}/3`;
    if(running)return {step:2,title:s('Қондырғыны бақылаңыз','Наблюдайте за установкой','Watch the apparatus')+count,why:s('Қай бөлік өзгереді, ал қайсысы өзгермейді?','Что меняется, а что остаётся прежним?','What changes and what stays the same?')};
    if(state.executionMode==='demonstration')return {step:2,title:s('Енді өзіңіз жасап көріңіз','Теперь сделайте сами','Now do it yourself')+count,why:s('Көрсетілім тек таныстырады. Есепке өз өлшемдеріңіз ғана кіреді.','Демонстрация только знакомит. В зачёт идут ваши измерения.','The demonstration is a preview. Only your own measurements count.'),label:s('«Зерттеу» режимі','Режим «Исследование»','Investigation mode'),target:'#execution-mode',kind:'manual'};
    if(practicalActive(lab,state)||weighingActive(lab,state)||serialDilutionActive(lab,state)){
      const panel=weighingActive(lab,state)?'#weighing-panel':serialDilutionActive(lab,state)?'#dilution-panel':'#practical-panel';
      return {step:2,title:s('Аспаппен өлшеп, есептеңіз','Измерьте прибором и посчитайте','Measure with the instrument and calculate')+count,why:s('Мұнда дайын жауап жоқ: шаманы нағыз зертханадағыдай көрсеткіштен табасыз.','Здесь нет готового ответа: вы находите величину по показаниям, как в настоящей лаборатории.','There is no ready answer here: you find it from readings, as in a real laboratory.'),label:s('Өлшеуге өту','К измерению','Go to measuring'),target:panel,kind:'scroll'};
    }
    const recorded=assessedSamples(state),timed=dynamicModels.has(lab.model);
    const next=lab.presets.findIndex(p=>!recorded.some(sample=>same(sample.parameters,p.parameters)&&(!timed||p.time===undefined||Math.abs(sample.time-p.time)<1e-6)));
    const preset=lab.presets[next],{varied}=lessonFactors(lab);
    if(preset&&(!same(state.parameters,preset.parameters)||!state.started)){
      const letter=String.fromCharCode(65+next);
      return {step:2,title:`${s('Шартты орнатыңыз','Поставьте условие','Set condition')} ${letter}: ${text(preset.name,lang).replace(/^[ABC] · /,'')}${count}`,why:varied.length===1?s(`Тек «${text(varied[0].label,lang)}» өзгереді. Сонда нәтижеге не әсер еткені анық болады.`,`Меняется только «${text(varied[0].label,lang)}». Тогда ясно, что именно повлияло на результат.`,`Only “${text(varied[0].label,lang)}” changes, so it is clear what caused the result.`):lessonGuide(lab,lang).change,label:s('Орнату','Поставить','Set it')+' '+letter,target:`[data-scenario="${next}"]`,kind:'click'};
    }
    const needsRun=!timed&&state.time===0&&(timedApparatus.has(lab.model)||chemistryDuration(lab,state.parameters)!==null);
    if(needsRun)return {step:2,title:s('Тәжірибені іске қосыңыз','Запустите опыт','Run the experiment')+count,why:s('Өлшемді процесс көрінгеннен кейін жазамыз.','Показания записываем после того, как увидели процесс.','We record readings after seeing the process.'),label:s('Іске қосу','Запустить','Run'),target:'#run',kind:'click'};
    return {step:2,title:s('Көрсеткішті журналға жазыңыз','Запишите показания в журнал','Record the reading')+count,why:s('Үш өлшем керек: екі нүктеден кездейсоқтықты заңдылықтан ажырату қиын.','Нужно три измерения: по двум точкам закономерность не отличить от случайности.','Three readings are needed: two points cannot tell a pattern from chance.'),label:s('Өлшемді жазу','Записать','Record'),target:'#record',kind:'click'};
  }
  if(!state.quiz.passed)return {step:3,title:s('Үш сұраққа жауап беріңіз','Ответьте на три вопроса','Answer three questions'),why:s('Бұл заңдылықты түсінгеніңізді тексереді. Қондырғыны қайта қолдануға болады.','Так вы проверите, что поняли закономерность. Установкой можно пользоваться.','This checks that you understood the pattern. You may use the apparatus.'),label:s('Сұрақтарға өту','К вопросам','Go to questions'),target:'#comprehension',kind:'scroll'};
  if(state.conclusion.trim().length<10)return {step:4,title:s('Қорытынды жазыңыз','Напишите вывод','Write your conclusion'),why:s('Болжаммен салыстырыңыз: не расталды, не расталмады және неге?','Сравните с прогнозом: что подтвердилось, что нет и почему?','Compare with your prediction: what was confirmed, what was not, and why?'),label:s('Қорытынды жазу','Написать вывод','Write it'),target:'#conclusion',kind:'focus'};
  return {step:5,title:s('Жұмысты аяқтаңыз','Завершите работу','Finish the work'),why:s('Нәтиже сақталады және мұғалімге көрінеді.','Результат сохранится и будет виден учителю.','The result is saved and visible to your teacher.'),label:s('Аяқтау','Завершить','Finish'),target:'#finish',kind:'click'};
}
/** Sentence opener built from the pupil's own first and last readings. */
export function conclusionHint(lab,state,lang){
  const samples=assessedSamples(state),{varied}=lessonFactors(lab);if(samples.length<2||varied.length!==1||varied[0].options)return '';
  const c=varied[0],o=models[lab.model].outputs[state.yIndex||0],a=samples[0],b=samples.at(-1),n=v=>formatNumber(Number(v.toPrecision(4)),lang),x=text(c.label,lang),y=text(o.label,lang),ux=unitText(c.unit,lang),uy=unitText(o.unit,lang);
  if(a.parameters[c.key]===b.parameters[c.key])return '';
  return say(lang,`Мысалы: «${x}» ${n(a.parameters[c.key])} → ${n(b.parameters[c.key])} ${ux} болғанда, «${y}» ${n(a.values[state.yIndex||0])} → ${n(b.values[state.yIndex||0])} ${uy} болды, себебі…`,`Например: когда «${x}» изменилась с ${n(a.parameters[c.key])} до ${n(b.parameters[c.key])} ${ux}, «${y}» изменилась с ${n(a.values[state.yIndex||0])} до ${n(b.values[state.yIndex||0])} ${uy}, потому что…`,`For example: when “${x}” went from ${n(a.parameters[c.key])} to ${n(b.parameters[c.key])} ${ux}, “${y}” went from ${n(a.values[state.yIndex||0])} to ${n(b.values[state.yIndex||0])} ${uy}, because…`);
}
export function syncCoach(lab,state,running,lang){
  const root=document.querySelector('#lab-coach');if(!root)return;const next=nextAction(lab,state,{running},lang),button=root.querySelector('#coach-action');
  root.querySelector('#coach-step').textContent=say(lang,`${next.step}/5-қадам`,`Шаг ${next.step} из 5`,`Step ${next.step} of 5`);
  const title=root.querySelector('#coach-title'),why=root.querySelector('#coach-why');if(title.textContent!==next.title)title.textContent=next.title;if(why.textContent!==next.why)why.textContent=next.why;
  button.hidden=!next.label;button.textContent=next.label||'';
  const field=document.querySelector('#conclusion'),hint=conclusionHint(lab,state,lang);if(field&&hint)field.placeholder=hint;
}
export function runCoachAction(lab,state,running,lang){
  const next=nextAction(lab,state,{running},lang),element=next.target&&document.querySelector(next.target);if(!element)return;
  if(next.kind==='click')element.click();
  else if(next.kind==='manual'){element.value='manual';element.dispatchEvent(new Event('change',{bubbles:true}));}
  else{element.scrollIntoView({block:'center',behavior:'smooth'});if(next.kind==='focus')element.focus({preventScroll:true});}
}
