if(new URLSearchParams(location.search).get('subject')==='history')location.replace('history.html');
import { labs, subjects } from './catalog.js';
import { models, parametersFor, calculate } from './models.js';
import { words, text, unitText, setNumberLanguage, controlValue } from './i18n.js';
import { drawPlot, format } from './scene.js';
import { mountLabViewer } from './three/viewer.js';
import { sceneMarkup } from './three/markup.js';
import { renderCatalogPage } from './catalog-controller.js';
import { profiles } from './profiles.js';
import { u } from './ui.js';
import { experimentMarkup,consoleMarkup } from './experiment-ui.js';
import { buildReport } from './report.js';
import { icon } from './icons.js';
import { dynamicModels,createRun,advanceRun } from './run-engine.js';
import { chemistryDuration, chemistryObservables, isElectrolysis } from './chemistry.js';
import { chemistryPlotMarkup, renderChemistryPlot } from './chemistry-plot.js';
import { dilutionFactors, fixedChemistryControls, isWeighingLab, mixtureTargets, serialDilutionActive, weighingActive, weighingCopy, weighingInstruction, weighingState } from './chemistry-protocol.js';
import { checkComprehension,cleanAnswers,comprehensionQuestions } from './comprehension.js';
import { syncCoach,runCoachAction } from './guide.js';
import { checkChemistryAnswer } from './chemistry-checks.js';
import { timedApparatus,timeLimit,stepDuration,observationEnd } from './execution.js';
import { measurement,restoreMeasurements,assessedSamples,assessmentConditions,sourceName } from './measurement-data.js';
import { languageAssessment } from './language-feedback.js';
import { observationText } from './observation-text.js';
import { practicalState,practicalActive,hiddenParameter,pendulumDuration,capturePractical,checkPractical,practicalReadings,practicalMeasurement,titrationSamples,titrationStarts,updateTitrationSeries } from './practical.js';
import { practicalMessage,syncPracticalUI } from './practical-ui.js';
import { mountPlatformHeader,updatePlatformHeader } from './platform-header.js';
mountPlatformHeader('laboratories');

const $ = selector => document.querySelector(selector);
const main = $('#main');
const STORAGE = 'ashyq-laboratories-v1';
const storageKey=()=>window.AshyqAuth?.currentUser?.id?STORAGE+':'+window.AshyqAuth.currentUser.id:STORAGE;
let cloudOwner=null;
const languages = ['kk','ru','en'];
let lang='kk',book={},storageAvailable=true,storageWarned=false,favorites=new Set(),disposeCatalog=null;
try {
  lang=localStorage.getItem('vsh-lang')||'kk';
  try{const ids=JSON.parse(localStorage.getItem('ashyq-favorite-labs')||'[]');if(Array.isArray(ids))favorites=new Set(ids.filter(id=>labs.some(lab=>lab.id===id)));}catch{}
  let saved={};try{saved=JSON.parse(localStorage.getItem(storageKey())||'{}');}catch{}
  if(saved&&typeof saved==='object'&&!Array.isArray(saved))book=saved;
} catch {storageAvailable=false;}
if(!languages.includes(lang))lang='kk';
let route={},activeLab=null,state=null,running=false,lastFrame=0,frame=0,noticeTimer,saveTimer;
let activeViewer=null;
const viewerStates=new Map();
const dirtyLabs=new Set();
let experimentRun=null;
const t=key=>text(words[key],lang);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=(subject='',grade='',id='')=>{
  const params=new URLSearchParams();if(subject)params.set('subject',subject);if(grade)params.set('grade',grade);if(id)params.set('lab',id);
  return `laboratories.html${params.size?'?'+params:''}`;
};
const titleFor=lab=>text(lab.title,lang);
const gradeText=grade=>lang==='en'?`Grade ${grade}`:`${grade} ${t('grade')}`;
const minText=minutes=>`${minutes} ${lang==='kk'?'мин':lang==='ru'?'мин':'min'}`;

function notify(message){
  if(document.fullscreenElement?.contains($('#result-message'))){setResult(message);return;}
  $('#notice').textContent=message;$('#notice').classList.add('visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').classList.remove('visible'),4500);
}
function safeSet(key,value){try{localStorage.setItem(key,value);storageAvailable=true;return true;}catch{storageAvailable=false;if(!storageWarned){notify(t('storageError'));storageWarned=true;}return false;}}
function flush(){
  clearTimeout(saveTimer);if(!dirtyLabs.size)return;
  let latest={};try{const stored=JSON.parse(localStorage.getItem(storageKey())||'{}');if(stored&&typeof stored==='object'&&!Array.isArray(stored))latest=stored;}catch{}
  for(const id of dirtyLabs){latest[id]=book[id];if(window.AshyqAuth?.isLoggedIn())sendRecord(id,book[id]);}
  if(safeSet(storageKey(),JSON.stringify(latest))){book=latest;dirtyLabs.clear();}
}
// The server repeats the completion checks. If it disagrees, the lab must not stay marked as finished here.
async function sendRecord(id,record){
  const result=await window.AshyqAuth.saveRecord('lab:'+id,record);
  if(result?.verified!==false||book[id]!==record||!record.completed)return;
  record.completed=false;if(state===record)updateStatus();
  let stored;try{stored=JSON.parse(localStorage.getItem(storageKey())||'{}');}catch{stored={};}
  if(stored?.[id]){stored[id].completed=false;safeSet(storageKey(),JSON.stringify(stored));}
  const parts={notes:{kk:'болжам мен қорытынды',ru:'гипотезу и вывод',en:'the hypothesis and conclusion'},measurements:{kk:'үш түрлі өлшем',ru:'три разных измерения',en:'three different measurements'},questions:{kk:'үш сұрақтың жауабы',ru:'ответы на три вопроса',en:'the three answers'}};
  const list=result.missing.map(key=>text(parts[key],lang)).join(', ');
  notify(text({kk:`Сервер жұмысты растамады. Тексеріңіз: ${list}. Бетті жаңартып, өлшемдерді қайталаңыз.`,ru:`Сервер не подтвердил работу. Проверьте ${list}. Обновите страницу и повторите измерения.`,en:`The server could not confirm this work. Check ${list}. Reload the page and repeat the measurements.`},lang));
}
function save(){if(activeLab&&state){book[activeLab.id]=state;dirtyLabs.add(activeLab.id);}clearTimeout(saveTimer);saveTimer=setTimeout(flush,250);}
window.addEventListener('pagehide',event=>{save();flush();if(!event.persisted)activeViewer?.dispose();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){running=false;lastFrame=0;if(state&&activeLab?.model!=='language')updateRunButton();save();flush();}});

function cleanParameters(lab,raw){
  const defaults=parametersFor(lab);
  for(const control of models[lab.model].controls){const value=raw?.[control.key];if(typeof value==='number'&&Number.isFinite(value)&&value>=control.min&&value<=control.max){defaults[control.key]=Math.min(control.max,Math.max(control.min,Number((Math.round((value-control.min)/control.step)*control.step+control.min).toFixed(5))));}}
  return defaults;
}
function loadState(lab){
  const raw=book[lab.id]||{};
  const result={hypothesis:typeof raw.hypothesis==='string'?raw.hypothesis.slice(0,5000):'',conclusion:typeof raw.conclusion==='string'?raw.conclusion.slice(0,5000):'',completed:raw.completed===true,started:raw.started===true,time:Number.isFinite(raw.time)?Math.max(0,Math.min(60,raw.time)):0,samples:[],attempts:Number.isSafeInteger(raw.attempts)?Math.max(0,raw.attempts):0,answer:[],passed:false};
  result.speed=[.5,1,2,4].includes(raw.speed)?raw.speed:1;result.executionMode=raw.executionMode==='demonstration'?'demonstration':'manual';
  result.practical=practicalState(raw.practical);
  if(isWeighingLab(lab))result.weighing=weighingState(raw.weighing);
  if(lab.id==='chemistry-9-4')result.mixtureTarget=mixtureTargets.includes(raw.mixtureTarget)?raw.mixtureTarget:10;
  if(lab.id==='chemistry-11-3')result.electrolysisReference=lab.presets[raw.electrolysisReference]?raw.electrolysisReference:0;
  result.time=Number.isFinite(raw.time)?Math.max(0,Math.min(timeLimit(lab),raw.time)):0;
  if(lab.model==='language'){
    const available=lab.challenge.type==='sequence'?lab.challenge.answer:lab.challenge.options;
    result.answer=Array.isArray(raw.answer)?raw.answer.filter(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<available.length):[];
    result.answer=[...new Set(result.answer)];
    if(lab.challenge.type==='choice')result.answer=result.answer.slice(0,1);
    result.passed=raw.passed===true&&correctAnswer(lab,result.answer);
    result.completed=result.completed&&result.passed;
  }else{
    const answers=cleanAnswers(raw.quiz?.answers);
    result.quiz={answers,passed:answers.length===3&&checkComprehension(lab,answers).every(Boolean)};
    result.parameters=cleanParameters(lab,raw.parameters);
    Object.assign(result.parameters,fixedChemistryControls(lab,result));
    if(serialDilutionActive(lab,result)&&!dilutionFactors.includes(result.parameters.d))result.parameters.d=1;
    result.practical.verified=raw.practical?.verified===true&&checkPractical(lab,result.parameters,result.practical).passed;
    result.xKey=models[lab.model].controls.some(c=>c.key===raw.xKey)?raw.xKey:(models[lab.model].controls.find(c=>new Set(lab.presets.map(p=>p.parameters[c.key])).size>1)||models[lab.model].controls[0]).key;
    if(dynamicModels.has(lab.model)&&raw.xKey==='time')result.xKey='time';
    result.yIndex=Number.isInteger(raw.yIndex)&&raw.yIndex>=0&&raw.yIndex<models[lab.model].outputs.length?raw.yIndex:0;
    const restored=restoreMeasurements(lab,raw.samples);result.samples=restored.samples;
    result.archivedSamples=[...(Array.isArray(raw.archivedSamples)?raw.archivedSamples:[]),...restored.archived];
    result.completed=result.completed&&assessmentConditions(lab,result)>=3;
  }
  if(result.hypothesis.trim().length<10||result.conclusion.trim().length<10)result.completed=false;
  return result;
}
function conditionKey(lab,sample,provenance=true){return JSON.stringify([sample.parameters,dynamicModels.has(lab.model)?sample.time:0,provenance?[sample.source||'legacy',sample.protocol||'']:'']);}

function applyHeader(){
  setNumberLanguage(lang);
  document.documentElement.lang=lang;
  updatePlatformHeader(lang);

  document.querySelectorAll('[data-lang]').forEach(button=>{button.classList.toggle('active',button.dataset.lang===lang);button.setAttribute('aria-pressed',String(button.dataset.lang===lang));});
}
document.querySelectorAll('[data-lang]').forEach(button=>button.addEventListener('click',()=>{lang=button.dataset.lang;safeSet('vsh-lang',lang);applyHeader();render();}));

function readRoute(){
  const params=new URLSearchParams(location.search);const subject=params.get('subject')||'',grade=params.get('grade')||'',id=params.get('lab')||'';
  route={subject,grade,id};
  const invalidSubject=subject&&!Object.hasOwn(subjects,subject);
  const validGrades=subject&&!invalidSubject?subjects[subject].grades:Array.from({length:11},(_,i)=>i+1);
  const invalidGrade=grade&&(!/^([1-9]|1[01])$/.test(grade)||!validGrades.includes(Number(grade)));
  const lab=id?labs.find(l=>l.id===id):null;
  const invalidLab=id&&(!lab||(subject&&lab.subject!==subject)||(grade&&lab.grade!==Number(grade)));
  return {invalid:invalidSubject||invalidGrade||invalidLab,lab};
}
function references(){return `<p class="reference">${t('sources')}: <a href="https://adilet.zan.kz/rus/docs/V2200029767" target="_blank" rel="noopener">ҚР №399</a> · <a href="https://openstax.org/subjects/science" target="_blank" rel="noopener">OpenStax</a> · <a href="https://learnenglish.britishcouncil.org/grammar" target="_blank" rel="noopener">British Council</a></p>`;}

function render(){
  if(activeLab&&activeViewer?.getView)viewerStates.set(activeLab.id,activeViewer.getView());
  activeViewer?.dispose();activeViewer=null;
  disposeCatalog?.();disposeCatalog=null;
  cancelAnimationFrame(frame);running=false;lastFrame=0;
  if(activeLab&&state){book[activeLab.id]=state;dirtyLabs.add(activeLab.id);}
  const result=readRoute();
  if(result.invalid){activeLab=null;state=null;main.innerHTML=`<div class="empty"><h1>${t('invalid')}</h1><a class="card-open" href="laboratories.html">← ${t('catalog')}</a></div>`;document.title=`${t('invalid')} — AshyqLab`;return;}
  activeLab=result.lab;
  if(experimentRun?.lab.id!==activeLab?.id)experimentRun=null;
  document.documentElement.style.setProperty('--subject',profiles[route.subject||activeLab?.subject]?.color||'#29966a');
  if(activeLab){state=loadState(activeLab);book[activeLab.id]=state;renderExperiment();}
  else{state=null;renderCatalog();}
}

function renderCatalog(){
  disposeCatalog=renderCatalogPage({lang,route,subjects,labs,book,favorites,t,gradeText,
    onNavigate:href=>{history.pushState({},'',href);render();},
    onFavoritesChange:next=>{favorites=new Set(next);safeSet('ashyq-favorite-labs',JSON.stringify([...favorites]));window.AshyqAuth?.saveRecord('favorites',[...favorites]);},
  });
}

function renderExperiment(){
  const lab=activeLab,subject=subjects[lab.subject],definition=models[lab.model];
  document.title=titleFor(lab)+' — '+gradeText(lab.grade)+' — AshyqLab';
  main.innerHTML=experimentMarkup({lab,subject,lang,state,labs,definition,t,gradeText,simulationMarkup,dataMarkup,equipmentFor,languageMarkup})+references();
  for(const key of ['hypothesis','conclusion'])$('#'+key).addEventListener('input',event=>{state[key]=event.target.value;state.completed=false;updateStatus();save();});
  document.querySelectorAll('[data-prediction]').forEach(button=>button.addEventListener('click',()=>{const field=$('#hypothesis');field.value=button.dataset.prediction+' '+text({kk:'Себебі ',ru:'Потому что ',en:'Because '},lang);field.dispatchEvent(new Event('input'));field.focus();}));
  $('#coach-action')?.addEventListener('click',()=>runCoachAction(activeLab,state,running,lang));
  $('#finish').addEventListener('click',finish);$('#download').addEventListener('click',downloadReport);
  document.querySelectorAll('.lab-tab').forEach(link=>link.addEventListener('click',()=>{document.querySelectorAll('.lab-tab').forEach(tab=>tab.classList.toggle('active',tab===link));}));
  if(lab.model==='language')bindLanguage();else bindSimulation();
  updateStatus();
}

function equipmentFor(family){
  const items={
    buoyancy:['Батыру ыдысы · жүк · күш датчигі','Погружной бак · груз · датчик силы','Immersion tank · weight · force sensor'],
    circuits:['Қуат көзі · екі резистор · ауыстырғыш','Источник · два резистора · переключатель','Power supply · two resistors · switch'],
    diffusion:['Диффузия камерасы · бөлшектер · таймер','Камера диффузии · частицы · таймер','Diffusion chamber · particles · timer'],
    heatmix:['Екі үлгі · калориметр · термометр','Два образца · калориметр · термометр','Two samples · calorimeter · thermometer'],
    lens:['Линза · оптикалық орындық · экран','Линза · оптическая скамья · экран','Lens · optical bench · screen'],
    capacitor:['RC модулі · вольтметр · таймер','RC-модуль · вольтметр · таймер','RC module · voltmeter · timer'],
    decay:['Ядролар моделі · детектор · таймер','Модель ядер · детектор · таймер','Nuclei model · detector · timer'],
    statistics:['Деректер панелі · мәндер · диаграмма','Панель данных · значения · диаграмма','Data panel · values · chart'],
    sorting:['Массив · сұрыптағыш · санауыш','Массив · сортировщик · счётчик','Array · sorter · operation counter'],
    beaker:['Таразы · мензурка · стақан','Весы · мензурка · стакан','Balance · measuring cylinder · beaker'],
    reactor:['Реактор · датчик · секундомер','Реактор · датчик · секундомер','Reactor · sensor · stopwatch'],
    burette:['Бюретка · pH-метр · стақан','Бюретка · pH-метр · стакан','Burette · pH meter · beaker'],
    heater:['Калориметр · қыздырғыш · термометр','Калориметр · нагреватель · термометр','Calorimeter · heater · thermometer'],
    gas:['Поршень · манометр · термометр','Поршень · манометр · термометр','Piston · pressure gauge · thermometer'],
    circuit:['Қуат көзі · кедергі · амперметр','Источник питания · резистор · амперметр','Power supply · resistor · ammeter'],
    coil:['Катушка · магнит · вольтметр','Катушка · магнит · вольтметр','Coil · magnet · voltmeter'],
    charges:['Екі зарядталған шар · сызғыш · күш датчигі','Два заряженных шара · линейка · датчик силы','Two charged spheres · ruler · force sensor'],
    wave:['Толқын генераторы · серпімді бау · сызғыш','Генератор волн · упругий шнур · линейка','Wave generator · elastic cord · ruler'],
    atom:['Атом моделі · бөлшектер · санауыш','Модель атома · частицы · счётчик','Atom model · particles · counter'],
    molecules:['Молекула модельдері · реакция камерасы · санауыш','Модели молекул · камера реакции · счётчик','Molecule models · reaction chamber · counter'],
    vector:['Координаталық тор · бағыттағыш · бұрышөлшегіш','Координатная сетка · стрелка · транспортир','Coordinate grid · pointer · protractor'],
    clock:['Циферблат · сағат тілі · минут тілі','Циферблат · часовая стрелка · минутная стрелка','Clock face · hour hand · minute hand'],
    rectangle:['Шаршы тор · жылжымалы қабырғалар · сызғыш','Клетчатое поле · подвижные стороны · линейка','Square grid · movable sides · ruler'],
    solid:['Дене моделі · сызғыш · өлшеу ыдысы','Модель тела · линейка · мерный сосуд','Solid model · ruler · measuring vessel'],
    triangle:['Үшбұрыш моделі · сызғыш · бұрышөлшегіш','Модель треугольника · линейка · транспортир','Triangle model · ruler · protractor'],
    circle:['Шеңбер · сектор · бұрышөлшегіш','Окружность · сектор · транспортир','Circle · sector · protractor'],
    blocks:['Текшелер · науа · санауыш','Кубики · лоток · счётчик','Cubes · tray · counter'],
    fraction:['Бүтін · тең үлестер · санауыш','Целое · равные доли · счётчик','Whole · equal parts · counter'],
    balance:['Пропорция шкаласы · жүгірткі · есептегіш','Шкала пропорции · ползунок · счётчик','Proportion scale · slider · readout'],
    graph:['Координаталық тақта · нүкте · график','Координатная доска · точка · график','Coordinate board · point · graph'],
    probability:['Нәтижелер жиынтығы · белгіленген шарлар · санауыш','Набор исходов · отмеченные шары · счётчик','Set of outcomes · marked balls · counter'],
    binary:['Сегіз разряд · ауыстырғыштар · индикатор','Восемь разрядов · переключатели · индикатор','Eight bits · switches · indicator'],
    logic:['Кіріс ауыстырғыштары · логикалық элементтер · индикатор','Переключатели входов · логические элементы · индикатор','Input switches · logic gates · indicator'],
    pixels:['Пиксель торы · палитра · көлем есептегіші','Сетка пикселей · палитра · счётчик объёма','Pixel grid · palette · size readout'],
    algorithm:['Бағдарлама · орындаушы · қадам санауышы','Программа · исполнитель · счётчик шагов','Program · runner · step counter'],
    network:['Жіберуші · маршрутизатор · қабылдаушы · таймер','Отправитель · маршрутизатор · получатель · таймер','Sender · router · receiver · timer'],
    friction:['Білеуше · динамометр · тақтай','Брусок · динамометр · доска','Block · dynamometer · board'],
    fluid:['Мөлдір ыдыс · қысым датчигі · тереңдік шкаласы','Прозрачный сосуд · датчик давления · шкала глубины','Clear tank · pressure sensor · depth scale'],
    fall:['Штатив · шар · электронды секундомер','Штатив · шар · электронный секундомер','Drop stand · ball · electronic timer'],
    projectile:['Лақтырғыш · шар · өлшеу жолы','Пусковая установка · шар · мерная дорожка','Launcher · ball · measuring track'],
    collision:['Екі арбаша · рельс · жылдамдық датчиктері','Две тележки · рельс · датчики скорости','Two trolleys · rail · speed sensors'],
    energy:['Сырғанақ · арбаша · энергия датчигі','Горка · тележка · датчик энергии','Track · cart · energy sensor'],
    activity:['Металл пластиналар · стақан · тұз ерітінділері','Металлические пластины · стакан · растворы солей','Metal strips · beaker · salt solutions'],
    tubes:['Пробиркалар штативі · тамызғыш · реактивтер','Штатив с пробирками · пипетка · реактивы','Test-tube rack · dropper · reagents'],
    mitosis:['Жасуша моделі · хромосомалар · санауыш','Модель клетки · хромосомы · счётчик','Cell model · chromosomes · counter'],
    dna:['ДНҚ моделі · нуклеотидтер · санауыш','Модель ДНК · нуклеотиды · счётчик','DNA model · nucleotides · counter'],
    dihybrid:['Пеннет торы · гаметалар · фенотип санауышы','Решётка Пеннета · гаметы · счётчик фенотипов','Punnett square · gametes · phenotype counter'],
    lever:['Иінтірек · тіреу · жүктер · сызғыш','Рычаг · опора · грузы · линейка','Lever · fulcrum · weights · ruler'],
    spring:['Серіппе · штатив · күш датчигі','Пружина · штатив · датчик силы','Spring · stand · force sensor'],
    pendulum:['Штатив · маятник · секундомер','Штатив · маятник · секундомер','Stand · pendulum · stopwatch'],
    optics:['Жарық көзі · оптикалық стенд · бұрышөлшегіш','Источник света · оптический стенд · транспортир','Light source · optical bench · protractor'],
    track:['Арбаша · жол · күш датчигі','Тележка · дорожка · датчик силы','Trolley · track · force sensor'],
    cell:['Микроскоп · препарат · өлшем шкаласы','Микроскоп · препарат · измерительная шкала','Microscope · slide · calibrated scale'],
    plant:['Климат камерасы · жарық көзі · датчик','Климатическая камера · лампа · датчик','Growth chamber · lamp · sensor'],
    pump:['Сорғы моделі · көлем датчигі · таймер','Модель насоса · датчик объёма · таймер','Pump model · volume sensor · timer'],
    genetics:['Аллельдер · Пеннeт торы · ықтималдық өлшегіші','Аллели · решётка Пеннета · счётчик вероятностей','Alleles · Punnett square · probability readout'],
  };
  return esc((items[family]||['Өлшеу торы · модель · есептегіш','Измерительная сетка · модель · счётчик','Measurement grid · model · readout'])[languages.indexOf(lang)]);
}

function simulationMarkup(){
  return consoleMarkup({lab:activeLab,definition:models[activeLab.model],state,lang,t,dynamic:dynamicModels.has(activeLab.model)||timedApparatus.has(activeLab.model),format});
}
function dataMarkup(){
  const definition=models[activeLab.model];
  return `<div class="data-grid"><section class="panel"><div class="panel-heading"><h2>${t('plot')}</h2></div><div class="plot-controls"><label>X <select class="plot-select" id="x-axis" aria-label="X axis">${definition.controls.map(control=>`<option value="${control.key}" ${control.key===state.xKey?'selected':''}>${esc(text(control.label,lang))}</option>`).join('')}${dynamicModels.has(activeLab.model)?`<option value="time" ${state.xKey==='time'?'selected':''}>${t('elapsed')}</option>`:''}</select></label><label>Y <select class="plot-select" id="y-axis" aria-label="Y axis">${definition.outputs.map((output,i)=>`<option value="${i}" ${i===state.yIndex?'selected':''}>${esc(text(output.label,lang))}</option>`).join('')}</select></label></div><div class="chart-wrap"><small id="plot-y-label"></small><canvas id="plot" role="img" aria-label="${t('plot')}"></canvas><p>${t('plotHint')}</p></div></section><section class="panel"><div class="panel-heading"><h2>${t('measurements')}</h2><span id="sample-count" class="badge"></span></div><div id="samples" class="table-wrap"></div></section></div>${chemistryPlotMarkup(activeLab,lang)}`;
}
function bindViewer(){
  activeViewer=mountLabViewer($('#scene'),activeLab,{lang,initialView:viewerStates.get(activeLab.id),onParameter:setParameter,getState:()=>state,onToken:id=>document.querySelector('.word-tile[data-tile="'+id+'"]')?.click()});
  $('#snapshot').addEventListener('click',()=>{const image=activeViewer.snapshot();if(!image)return;const link=document.createElement('a');link.download=activeLab.id+'-3d.png';link.href=image;link.click();});
  const canvas=$('#scene'),stage=canvas.closest('.stage-workspace')?.closest('.stage-panel')||canvas.closest('.stage-wrapper');
  const fullscreen=$('#fullscreen');
  if(!document.fullscreenEnabled){fullscreen.hidden=true;return;}
  fullscreen.setAttribute('aria-pressed','false');
  stage.addEventListener('fullscreenchange',()=>fullscreen.setAttribute('aria-pressed',String(document.fullscreenElement===stage)));
  fullscreen.addEventListener('click',()=>{
    const operation=document.fullscreenElement===stage?document.exitFullscreen():stage.requestFullscreen();
    operation.catch(()=>notify(text({kk:'Толық экранды ашу мүмкін болмады.',ru:'Не удалось переключить полноэкранный режим.',en:'Unable to toggle full screen.'},lang)));
  });
}
function bindSimulation(){
  const definition=models[activeLab.model];
  bindViewer();
  $('#stage-console-jump').addEventListener('click',()=>{
    $('#stage-console-title').focus({preventScroll:true});
    $('#stage-console').scrollIntoView({block:'start'});
  });
  document.querySelectorAll('[data-weigh]').forEach(button=>button.addEventListener('click',()=>{
    if(!weighingActive(activeLab,state))return;
    const key=button.dataset.weigh;
    if(key==='tare'){
      state.weighing=weighingState({tared:true});state.time=0;state.started=false;running=false;experimentRun=null;
    }else{
      state.weighing[key]=state.parameters[key==='solute'?'m':'w'];
    }
    updateRunButton();syncControls();draw();save();
  }));
  $('#chemistry-check')?.addEventListener('submit',event=>{
    event.preventDefault();
    checkChemistryAnswer(activeLab,state.parameters,event.currentTarget,lang);
  });
  $('#dilution-transfer')?.addEventListener('click',()=>{
    const next=dilutionFactors[dilutionFactors.indexOf(state.parameters.d)+1];
    if(next!==undefined)setParameter('d',next,{transfer:true});
  });
  $('#dilution-first')?.addEventListener('click',()=>setParameter('d',1,{transfer:true}));
  $('#dilution-read')?.addEventListener('click',()=>{
    if(!serialDilutionActive(activeLab,state))return;
    state.started=true;running=false;experimentRun=null;updateRunButton();draw();save();
    setResult('pH = '+$('#reading-0').textContent);
  });
  $('#mixture-target')?.addEventListener('change',event=>{state.mixtureTarget=Number(event.target.value);draw();save();});
  $('#electrolysis-reference')?.addEventListener('change',event=>{state.electrolysisReference=Number(event.target.value);draw();save();});
  document.querySelectorAll('[data-practical]').forEach(input=>input.addEventListener('input',()=>{
    const key=input.dataset.practical;if(key==='answer')state.practical.answer=input.value;
    else if(Number.isFinite(input.valueAsNumber)){state.practical[key]=key==='cycles'?Math.max(1,Math.min(10,Math.round(input.valueAsNumber))):Math.max(0,Math.min(10000,input.valueAsNumber));running=false;experimentRun=null;if(key==='cycles'){state.time=0;state.practical.capture=null;}}
    state.practical.verified=false;state.completed=false;const feedback=$('#practical-feedback');if(feedback){feedback.textContent='';feedback.className='feedback';}updateRunButton();draw();save();
  }));
  document.querySelectorAll('[data-practical-dose]').forEach(button=>button.addEventListener('click',()=>setParameter('v',state.parameters.v+Number(button.dataset.practicalDose))));
  $('#titration-specimen')?.addEventListener('change',event=>{
    if(!practicalActive(activeLab,state))return;
    const a=titrationSamples(activeLab)[Number(event.target.value)];
    if(a===undefined)return;
    state.parameters={v:0,a};state.practical=practicalState();
    experimentRun=null;running=false;state.time=0;state.started=false;state.completed=false;
    updateRunButton();syncControls();draw();save();
  });
  $('#titration-closeup')?.addEventListener('change',()=>syncPracticalUI(activeLab,state,lang));
  document.querySelectorAll('[data-practical-action]').forEach(button=>button.addEventListener('click',()=>{
    if(!practicalActive(activeLab,state))return;
    const action=button.dataset.practicalAction;let code;
    if(action==='check'){const result=checkPractical(activeLab,state.parameters,state.practical);state.practical.verified=result.passed;code=result.code;state.started=true;}
    else {code=capturePractical(activeLab,state.parameters,state.time,state.practical,action);if(['captured','zeroed'].includes(code)){running=false;state.started=true;}}
    updateRunButton();draw();$('#practical-feedback').textContent=practicalMessage(code,lang);$('#practical-feedback').className='feedback '+(state.practical.verified?'good':['captured','zeroed'].includes(code)?'':'bad');save();
  }));
  document.querySelectorAll('[data-control]').forEach(input=>input.addEventListener('input',()=>setParameter(input.dataset.control,Number(input.value))));
  document.querySelectorAll('[data-number]').forEach(input=>input.addEventListener('change',()=>{if(Number.isFinite(input.valueAsNumber))setParameter(input.dataset.number,input.valueAsNumber);else syncControls();}));
  document.querySelectorAll('[data-adjust]').forEach(button=>button.addEventListener('click',()=>{const key=button.dataset.adjust,control=definition.controls.find(c=>c.key===key);setParameter(key,state.parameters[key]+Number(button.dataset.direction)*control.step);}));
  $('#playback-speed').addEventListener('change',event=>{state.speed=Number(event.target.value);save();});
  document.querySelectorAll('[data-scenario]').forEach(button=>button.addEventListener('click',()=>{
    const preset=activeLab.presets[Number(button.dataset.scenario)];experimentRun=null;state.parameters=cleanParameters(activeLab,preset.parameters);running=false;state.started=true;
    const chemistryTime=chemistryDuration(activeLab,state.parameters);
    if(chemistryTime!==null)state.time=state.executionMode==='manual'?0:chemistryTime;
    else if(dynamicModels.has(activeLab.model))state.time=preset.time??activeLab.observationTime??(activeLab.model==='capacitor'?1:15);
    document.querySelectorAll('[data-scenario]').forEach(chip=>{chip.classList.toggle('active',chip===button);chip.setAttribute('aria-pressed',String(chip===button));});
    updateRunButton();syncControls();draw();setResult(text(preset.name,lang)+' · '+u('ready',lang));save();
  }));
  const sweepButton=document.createElement('button');sweepButton.id='sweep';sweepButton.type='button';sweepButton.className='sweep-button';sweepButton.innerHTML=icon('chart')+' '+u('sweep',lang);sweepButton.title=u('sweepHint',lang);$('.chart-wrap').append(sweepButton);sweepButton.addEventListener('click',sweep);
  document.querySelectorAll('[data-comparison]').forEach(button=>button.addEventListener('click',()=>{
    const feedback=$('#comparison-feedback');if(state.samples.length<2){feedback.textContent=u('compareNeed',lang);return;}
    const first=state.samples[0].values[state.yIndex],last=state.samples.at(-1).values[state.yIndex],difference=last-first;
    const answer=Math.abs(difference)<1e-9*Math.max(1,Math.abs(first),Math.abs(last))?'same':difference>0?'increase':'decrease',good=button.dataset.comparison===answer;
    feedback.textContent=u(good?'compareGood':'compareRetry',lang);feedback.className='feedback '+(good?'good':'bad');
    document.querySelectorAll('[data-comparison]').forEach(item=>item.classList.toggle('selected',good&&item===button));
  }));
  $('#execution-mode').addEventListener('change',event=>{state.executionMode=event.target.value;running=false;experimentRun=null;state.time=0;state.started=false;state.practical.verified=false;if(activeLab.model==='titration'){state.parameters={...parametersFor(activeLab),...(practicalActive(activeLab,state)?titrationStarts(activeLab):{})};state.practical=practicalState();}if(practicalActive(activeLab,state)){const hidden=hiddenParameter(activeLab);if(state.xKey===hidden)state.xKey=models[activeLab.model].controls.find(c=>c.key!==hidden).key;}Object.assign(state.parameters,fixedChemistryControls(activeLab,state));if(serialDilutionActive(activeLab,state))state.parameters.d=1;if(state.weighing)state.weighing=weighingState();updateRunButton();syncControls();draw();refreshPlot();save();});
  $('#step').addEventListener('click',()=>{if(state.executionMode!=='manual'||!canMix())return;running=false;lastFrame=0;state.started=true;if(!experimentRun||experimentRun.elapsed>=experimentRun.duration)experimentRun=makeRun();const result=advanceRun(experimentRun,stepDuration(activeLab));state.time=result.time;state.parameters=result.parameters;updateRunButton();syncControls();draw();save();});
  $('#run').addEventListener('click',()=>{if(!running&&!canMix())return;if(!running&&(!experimentRun||experimentRun.elapsed>=experimentRun.duration))experimentRun=makeRun();running=!running;state.started=true;lastFrame=0;updateRunButton();draw();save();});
  $('#record').addEventListener('click',record);
  $('#reset').addEventListener('click',()=>{experimentRun=null;running=false;state.parameters={...parametersFor(activeLab),...fixedChemistryControls(activeLab,state),...(practicalActive(activeLab,state)?titrationStarts(activeLab):{})};state.practical=practicalState();if(state.weighing)state.weighing=weighingState();state.completed=false;state.time=0;state.started=false;updateRunButton();syncControls();draw();save();notify(t('resetNotice'));});
  $('#chemistry-plot-mode')?.addEventListener('change',refreshPlot);
  $('#kinetics-first')?.addEventListener('change',refreshPlot);
  $('#kinetics-last')?.addEventListener('change',refreshPlot);
  $('#csv').addEventListener('click',downloadCSV);
  $('#x-axis').addEventListener('change',event=>{state.xKey=event.target.value;refreshPlot();save();});
  $('#y-axis').addEventListener('change',event=>{state.yIndex=Number(event.target.value);refreshPlot();save();});
  if($('#time-control'))$('#time-control').addEventListener('input',event=>{experimentRun=null;running=false;state.time=Number(event.target.value);state.started=true;updateRunButton();draw();save();});
  $('#samples').addEventListener('click',event=>{const button=event.target.closest('[data-remove]');if(!button)return;state.samples.splice(Number(button.dataset.remove),1);state.completed=false;updateStatus();renderSamples();refreshPlot();save();});
  $('#samples').addEventListener('click',event=>{if(event.target.closest('[data-archive]'))download(JSON.stringify(state.archivedSamples,null,2),activeLab.id+'-previous-measurements.json','application/json');});
  $('#comprehension').addEventListener('input',()=>{
    state.quiz.answers=comprehensionQuestions(activeLab,lang).map((_,i)=>$('#quiz-'+i).value);
    state.quiz.passed=false;state.completed=false;$('#quiz-status').textContent='';updateStatus();save();
  });
  $('#comprehension').addEventListener('submit',event=>{
    event.preventDefault();
    const questions=comprehensionQuestions(activeLab,lang),answers=questions.map((_,i)=>$('#quiz-'+i).value.trim()),marks=checkComprehension(activeLab,answers);
    state.quiz={answers,passed:marks.every(Boolean)};
    marks.forEach((good,i)=>{
      const item=$(`[data-quiz="${i}"]`);item.classList.toggle('good',good);item.classList.toggle('bad',!good);
      item.querySelector('.quiz-feedback').textContent=good?'✓ '+text({kk:'Дұрыс',ru:'Верно',en:'Correct'},lang):answers[i]===''?text({kk:'Жауап беріңіз.',ru:'Дайте ответ.',en:'Give an answer.'},lang):questions[i].hint;
    });
    $('#quiz-status').textContent=state.quiz.passed?'✓':'';updateStatus();save();
  });
  renderSamples();draw();refreshPlot();updateRunButton();
  frame=requestAnimationFrame(animate);
}
function canMix(options){
  const message=weighingInstruction(activeLab,state,options);
  if(!message)return true;
  $('#weighing-message').textContent=text(message,lang);
  notify(text(message,lang));
  return false;
}
function syncChemistryControls(){
  const locks=fixedChemistryControls(activeLab,state);
  for(const key of Object.keys(fixedChemistryControls(activeLab,{executionMode:'manual'}))){
    const disabled=Object.hasOwn(locks,key);
    document.querySelectorAll(`[data-control="${key}"],[data-number="${key}"],[data-adjust="${key}"]`).forEach(control=>{control.disabled=disabled;});
  }
  if($('#dilution-panel')){
    const active=serialDilutionActive(activeLab,state),factor=state.parameters.d;
    $('#dilution-panel').hidden=!active;
    $('[data-control=d]').closest('.parameter-control').hidden=active;
    $('.scenario-bar').hidden=active;
    $('#dilution-transfer').disabled=running||factor===100;
    $('#dilution-first').disabled=running||factor===1;
    document.querySelectorAll('[data-flask]').forEach(flask=>{
      flask.classList.toggle('prepared',Number(flask.dataset.flask)<=factor);
      if(Number(flask.dataset.flask)===factor)flask.setAttribute('aria-current','step');
      else flask.removeAttribute('aria-current');
    });
  }
  if(!state.weighing)return;
  const active=weighingActive(activeLab,state),{tared,solute,water}=state.weighing;
  $('#weighing-panel').hidden=!active;
  const time=$('#time-control');
  if(time){time.disabled=active;time.closest('.parameter-control').hidden=active;}
  $('.scenario-bar').hidden=active;
  $('#sweep').disabled=active;
  if(!active)return;
  for(const button of document.querySelectorAll('[data-weigh]')){
    button.disabled=running||button.dataset.weigh!=='tare'&&!tared;
  }
  $('#weighing-readout').textContent=`m(NaCl) = ${solute??'—'} g · m(H₂O) = ${water??'—'} g`;
  const message=weighingInstruction(activeLab,state)|| (weighingInstruction(activeLab,state,{record:true})?weighingCopy.ready:weighingCopy.finished);
  if($('#weighing-message').textContent!==text(message,lang))$('#weighing-message').textContent=text(message,lang);
}
function makeRun(){
  const run=createRun(activeLab,state.parameters,state.time,state.executionMode);
  if(practicalActive(activeLab,state)&&activeLab.model==='pendulum'){
    const total=pendulumDuration(state.parameters,state.practical);run.start=state.time>=total?0:state.time;run.duration=total-run.start;state.practical.capture=null;state.practical.verified=false;
  }
  return run;
}
function setParameter(key,value,{transfer=false}={}){
  if(practicalActive(activeLab,state)&&key===hiddenParameter(activeLab)||Object.hasOwn(fixedChemistryControls(activeLab,state),key))return;
  const serial=serialDilutionActive(activeLab,state);
  if(serial&&key==='d'&&!transfer)return;
  const continueRunning=running&&dynamicModels.has(activeLab.model)&&state.executionMode==='demonstration';
  const control=models[activeLab.model].controls.find(c=>c.key===key);
  const snapped=Math.round((value-control.min)/control.step)*control.step+control.min;
  state.parameters[key]=Number(Math.max(control.min,Math.min(control.max,snapped)).toFixed(5));
  if(weighingActive(activeLab,state))state.weighing[key==='m'?'solute':'water']=null;
  if(activeLab.model==='titration'&&key==='v'&&practicalActive(activeLab,state))updateTitrationSeries(activeLab,state.parameters,state.practical);
  state.practical.verified=false;state.practical.capture=null;state.completed=false;
  if($('#practical-feedback')){$('#practical-feedback').textContent='';$('#practical-feedback').className='feedback';}
  if(state.executionMode==='manual')state.time=0;
  if(serial)state.started=false;
  experimentRun=continueRunning?createRun(activeLab,state.parameters,state.time,state.executionMode):null;running=continueRunning;lastFrame=0;updateRunButton();syncControls();draw();save();
  document.querySelectorAll('[data-scenario]').forEach(chip=>{chip.classList.remove('active');chip.setAttribute('aria-pressed','false');});
}
function syncControls(){for(const control of models[activeLab.model].controls){$('#control-'+control.key).value=state.parameters[control.key];if($('#number-'+control.key))$('#number-'+control.key).value=state.parameters[control.key];$('#value-'+control.key).textContent=`${controlValue(control,state.parameters[control.key],lang)} ${unitText(control.unit,lang)}`;}if($('#time-control'))$('#time-control').value=state.time;}
function setResult(message){if($('#result-message'))$('#result-message').textContent=message;}
function updateRunButton(){
  updateStatus();
  syncPracticalUI(activeLab,state,lang);
  syncChemistryControls();
  if($('#chemistry-check-result'))$('#chemistry-check-result').textContent='';
  if($('#step'))$('#step').disabled=state.executionMode!=='manual';
  if($('#execution-description'))$('#execution-description').textContent=text(state.executionMode==='manual'?{kk:'Параметрлеріңіз өзгермейді. Бір қадаммен басқарып, өлшемдерді жазыңыз. Шартты өзгерту жаңа тәжірибені бастайды.',ru:'Выбранные параметры остаются постоянными. Управляйте по шагам и записывайте измерения. Изменение условий начинает новый опыт.',en:'Your parameters stay fixed. Step through and record measurements. Changing conditions starts a new trial.'}:{kk:'Дайын жағдайлар автоматты салыстырылады. Демонстрация деректері бөлек белгіленеді.',ru:'Готовые условия сравниваются автоматически. Демонстрационные данные отмечаются отдельно.',en:'Preset conditions are compared automatically. Demonstration data is labelled separately.'},lang);
  const done=experimentRun&&experimentRun.elapsed>=experimentRun.duration,label=done?t('complete'):u(running?'running':state?.started?'paused':'ready',lang);
  if($('#run'))$('#run').innerHTML=icon(running?'pause':'play')+' '+t(running?'pause':'start');
  if($('#run-state')){$('#run-state').classList.toggle('running',running);$('#run-state').innerHTML='<i></i>'+label;}
  if($('#experiment-progress'))$('#experiment-progress').value=experimentRun?experimentRun.elapsed/experimentRun.duration:0;
  if($('#experiment-phase')&&(!experimentRun||!running||done))$('#experiment-phase').textContent=label;
  setResult('');
}
function animate(timestamp){
  if(!activeLab||activeLab.model==='language')return;
  if(running&&experimentRun){
    const clockScale=isElectrolysis(activeLab)?60:1;
    const step=advanceRun(experimentRun,lastFrame?clockScale*state.speed*Math.min(.1,(timestamp-lastFrame)/1000):0);
    state.parameters=step.parameters;state.time=step.time;syncControls();draw();
    for(const event of step.events)storeSample(event);
    const progress=$('#experiment-progress');if(progress)progress.value=step.progress;
    const status=$('#experiment-phase');if(status)status.textContent=(lang==='kk'?'Өлшеу':lang==='ru'?'Измерение':'Measurement')+` ${step.trial} / ${step.total}`;
    if(step.done){
      running=false;updateRunButton();
      if(practicalActive(activeLab,state))setResult(practicalMessage('readFirst',lang));
      else if(weighingActive(activeLab,state))setResult(text(weighingCopy.finished,lang));
      else setResult('✓ '+(lang==='kk'?(state.executionMode==='manual'?'Тәжірибе аяқталды. Нәтижелер журналда.':'Көрсетілім аяқталды. Жұмыс есептелуі үшін «Зерттеу» режимін таңдап, өз өлшемдеріңізді жазыңыз.'):lang==='ru'?(state.executionMode==='manual'?'Опыт завершён. Результаты записаны в журнал.':'Демонстрация завершена. Чтобы работа засчиталась, выберите режим «Исследование» и запишите свои измерения.'):(state.executionMode==='manual'?'Experiment complete. Results saved in the journal.':'Demonstration complete. To get credit, switch to Investigation and record your own measurements.')));
      save();
    }
  }lastFrame=timestamp;frame=requestAnimationFrame(animate);
}
function storeSample(sample){
  if(practicalActive(activeLab,state)||weighingActive(activeLab,state))return;
  sample=measurement(activeLab,sample.parameters,sample.time,state.executionMode==='manual'?'sensor':'demonstration');
  if(state.samples.some(existing=>conditionKey(activeLab,existing)===conditionKey(activeLab,sample)))return;
  state.samples.push(sample);state.samples=state.samples.slice(-100);state.completed=false;renderSamples();refreshPlot();updateStatus();save();
}
function draw(){
  if(!activeLab||activeLab.model==='language'||!$('#scene'))return;
  state.time=Math.min(state.time,observationEnd(activeLab,state.parameters));
  const values=calculate(activeLab,state.parameters,state.time);activeViewer?.update(state.parameters,values,state.time,state);
  const observation=activeLab.subject==='chemistry'?(weighingInstruction(activeLab,state,{record:true})?{}:chemistryObservables(activeLab,state.parameters,state.time)):activeViewer?.getObservation?.()||{};if($('#protocol-observation')){$('#protocol-observation').textContent=observationText(observation,lang);$('#protocol-observation').hidden=!Object.keys(observation).length;}
  const describe=models[activeLab.model].describe;if(describe){$('#protocol-observation').textContent=text(describe(state.parameters),lang);$('#protocol-observation').hidden=false;}
  const visible=practicalReadings(activeLab,state.parameters,values,state);visible.forEach((value,i)=>$('#reading-'+i).textContent=Number.isFinite(value)?format(value):'—');syncPracticalUI(activeLab,state,lang);$('#timer').textContent=`t = ${format(state.time)} ${unitText('s',lang)}`;
  if($('#time-control')){$('#time-control').value=state.time;$('#time-output').textContent=`${format(state.time)} ${unitText('s',lang)}`;}
  // Accessible equivalent of changing visual readouts, available without live announcements every frame.
  $('#scene').setAttribute('aria-label',`${titleFor(activeLab)}. ${models[activeLab.model].outputs.map((output,i)=>`${text(output.label,lang)}: ${Number.isFinite(visible[i])?format(visible[i]):'—'} ${unitText(output.unit,lang)}`).join('; ')}`);
}
function refreshPlot(){if($('#plot')&&activeLab?.model!=='language'){const output=models[activeLab.model].outputs[state.yIndex];$('#plot-y-label').textContent=`${text(output.label,lang)}${output.unit?' ('+unitText(output.unit,lang)+')':''}`;drawPlot($('#plot'),activeLab,state.samples,state.xKey,lang,true,state.yIndex);renderChemistryPlot(activeLab,state.samples,lang);}}
function record(){
  if(!canMix({record:true}))return;
  if(!state.started){notify(t('runFirst'));return;}
  const sample=measurement(activeLab,state.parameters,state.time);
  if(state.mixtureTarget!==undefined){sample.observables.targetFraction=state.mixtureTarget;sample.observables.fractionError=sample.values[0]-state.mixtureTarget;}
  if(weighingActive(activeLab,state)){sample.protocol='weighing-v1';sample.verified=true;}
  if(practicalActive(activeLab,state)){const observed=practicalMeasurement(activeLab,state.parameters,state.time,state);if(!observed){notify(practicalMessage('checkFirst',lang));return;}Object.assign(sample,observed);}
  if(state.samples.some(existing=>conditionKey(activeLab,existing)===conditionKey(activeLab,sample))){notify(t('duplicate'));return;}
  if(state.samples.length>=100)state.samples.shift();state.samples.push(sample);state.completed=false;updateStatus();renderSamples();refreshPlot();save();
  setResult('✓ '+u('trialSaved',lang)+' · '+state.samples.length);
}
function sweep(){
  const definition=models[activeLab.model],control=definition.controls.find(c=>c.key===state.xKey),times=state.xKey==='time';
  const baselineTime=dynamicModels.has(activeLab.model)?Math.max(state.time,activeLab.model==='capacitor'?1:15):state.time;
  for(let i=0;i<5;i++){
    const raw=times?i*observationEnd(activeLab,state.parameters)/4:control.min+(control.max-control.min)*i/4;
    const value=times?raw:Number((Math.round((raw-control.min)/control.step)*control.step+control.min).toFixed(5));
    const parameters={...state.parameters,...(times?{}:{[control.key]:value})},time=times?value:Math.min(observationEnd(activeLab,parameters),Math.round(baselineTime*10)/10);
    const sample=measurement(activeLab,parameters,time,'calculated');
    if(!state.samples.some(existing=>conditionKey(activeLab,existing)===conditionKey(activeLab,sample)))state.samples.push(sample);
  }
  state.samples=state.samples.slice(-100);state.started=true;state.completed=false;updateStatus();renderSamples();refreshPlot();save();setResult('✓ '+u('sweep',lang)+' · '+state.samples.length);
}
function renderSamples(){
  const definition=models[activeLab.model];$('#sample-count').textContent=`${assessmentConditions(activeLab,state)} / 3 · ${state.samples.length} ${lang==='ru'?'всего':lang==='kk'?'барлығы':'total'}`;
  $('#samples').innerHTML=state.samples.length?`<table><thead><tr><th>#</th><th>${lang==='kk'?'Дерек көзі':lang==='ru'?'Источник':'Source'}</th><th>${lang==='kk'?'Процесс':lang==='ru'?'Ход процесса':'Process'}</th><th>t, ${unitText('s',lang)}</th>${definition.controls.map(c=>`<th>${esc([text(c.label,lang),unitText(c.unit,lang)].filter(Boolean).join(', '))}</th>`).join('')}${definition.outputs.map(out=>`<th>${esc([text(out.label,lang),unitText(out.unit,lang)].filter(Boolean).join(', '))}</th>`).join('')}<th></th></tr></thead><tbody>${state.samples.map((sample,i)=>`<tr><td>${i+1}</td><td>${esc(sourceName(sample.source,lang))} · ${esc(sample.modelVersion)}${sample.protocol?' / '+esc(sample.protocol):''}</td><td>${esc(observationText(sample.observables,lang)||'—')}</td><td>${format(sample.time)}</td>${definition.controls.map(c=>`<td>${esc(controlValue(c,sample.parameters[c.key],lang))}</td>`).join('')}${sample.values.map(v=>`<td>${format(v)}</td>`).join('')}<td><button data-remove="${i}" aria-label="${t('remove')} ${i+1}">×</button></td></tr>`).join('')}</tbody></table>`:`<div class="table-empty">${icon('table')}<h3>${t('noSamples')}</h3><p>${lang==='kk'?'Тәжірибені іске қосып, алғашқы өлшемді жазыңыз.':lang==='ru'?'Запустите опыт и запишите первое измерение.':'Run an experiment and record your first measurement.'}</p></div>`;
  if(state.archivedSamples?.length)$('#samples').insertAdjacentHTML('beforeend',`<p class="model-note">${lang==='kk'?'Бұрынғы өлшемдер':lang==='ru'?'Измерения прежней модели':'Previous model observations'}: ${state.archivedSamples.length} <button type="button" data-archive>JSON ↓</button></p>`);
}

function languageRule(lab){
  const challenge=lab.challenge;
  if(challenge.type==='sequence')return `${t('assemble')} ${lang==='kk'?'Алғашқы сөз':lang==='ru'?'Первое слово':'First word'}: «${challenge.answer[0]}».`;
  if(challenge.type==='classify')return `${t('classify')} «${challenge.prompt}».`;
  return t('choose');
}
function tileOrder(length){
  // Stable shuffle with a guaranteed changed starting order; reloads do not change the task.
  const result=Array.from({length},(_,i)=>i);let seed=activeLab.id.split('').reduce((s,c)=>s+c.charCodeAt(0),17);
  for(let i=length-1;i>0;i--){seed=(seed*1664525+1013904223)>>>0;const j=seed%(i+1);[result[i],result[j]]=[result[j],result[i]];}
  if(result.every((v,i)=>v===i))result.reverse();return result;
}
function languageMarkup(){
  const kind={sequence:{kk:'Сөйлем құрастыру',ru:'Конструктор предложений',en:'Sentence builder'},classify:{kk:'Жіктеу',ru:'Сортировка слов',en:'Word sorting'},choice:{kk:'Дұрыс жауапты табу',ru:'Выбор ответа',en:'Find the answer'}}[activeLab.challenge.type];
  return `<div class="challenge-area">${sceneMarkup(activeLab,lang)}<div class="language-task-meta"><span>${icon('book')} ${text(kind,lang)}</span><small>${lang==='kk'?'ТІЛ ЗЕРТХАНАСЫ':lang==='ru'?'ЯЗЫКОВАЯ ЛАБОРАТОРИЯ':'LANGUAGE LAB'}</small></div><p class="challenge-rule">${esc(languageRule(activeLab))}</p><p class="language-prompt" lang="${{kazakh:'kk',russian:'ru',english:'en'}[activeLab.subject]}">${esc(activeLab.challenge.prompt)}</p><div id="language-answer"></div><div id="word-bank" class="word-bank"></div><button class="primary" id="check">${icon('check')} ${t('check')}</button> <button id="restart-language">${icon('reset')} ${t('reset')}</button><p id="feedback" class="feedback" role="status" aria-live="polite"></p><p class="question-hint">${activeLab.challenge.type==='sequence'?(lang==='kk'?'Осы тапсырмада сөздердің қалыпты бейтарап реті тексеріледі.':lang==='ru'?'В этом задании проверяется обычный нейтральный порядок слов.':'This activity checks the usual neutral word order.') : ''}</p><span class="badge" id="attempt-count">${t('attempts')}: ${state.attempts}</span></div>`;
}
function correctAnswer(lab,answer){
  return languageAssessment(lab,answer,lang).passed;
}
function bindLanguage(){
  bindViewer();renderTiles();
  if(state.passed){$('#feedback').textContent=t('correct');$('#feedback').className='feedback good';}
  $('#check').addEventListener('click',()=>{state.attempts++;const result=languageAssessment(activeLab,state.answer,lang);state.passed=result.passed;state.completed=false;$('#feedback').textContent=result.message;$('#feedback').className=`feedback ${result.passed?'good':'bad'}`;document.querySelectorAll('[data-tile]').forEach(tile=>{const invalid=result.invalidIds.includes(Number(tile.dataset.tile));tile.classList.toggle('tile-error',invalid);tile.setAttribute('aria-invalid',String(invalid));});$('#attempt-count').textContent=`${t('attempts')}: ${state.attempts}`;updateStatus();save();});
  $('#restart-language').addEventListener('click',()=>{state.answer=[];state.passed=false;state.completed=false;$('#feedback').textContent='';renderTiles();updateStatus();save();});
  const select=event=>{const button=event.target.closest('[data-tile]');if(!button)return;const id=Number(button.dataset.tile),q=activeLab.challenge;
    if(state.answer.includes(id))state.answer=state.answer.filter(v=>v!==id);else if(q.type==='choice')state.answer=[id];else state.answer.push(id);
    state.passed=false;state.completed=false;$('#feedback').textContent='';renderTiles();updateStatus();save();
    const focus=document.querySelector(`[data-tile="${id}"]`);focus?.focus();
  };
  $('#word-bank').addEventListener('click',select);$('#language-answer').addEventListener('click',select);
  const hint=document.createElement('button');hint.type='button';hint.id='language-hint';hint.innerHTML=icon('hint')+' '+(lang==='kk'?'Көмек':lang==='ru'?'Подсказка':'Hint');$('#restart-language').after(hint);
  hint.addEventListener('click',()=>{
    if(activeLab.challenge.type==='sequence'){const correctPrefix=state.answer.findIndex((id,i)=>activeLab.challenge.answer[id]!==activeLab.challenge.answer[i]);const index=correctPrefix>=0?correctPrefix:state.answer.length;const tile=document.querySelector('[data-tile="'+index+'"]');if(tile){tile.classList.add('hinted');tile.focus();setTimeout(()=>tile.classList.remove('hinted'),2000);}}
    $('#feedback').textContent=text(activeLab.rule,lang);$('#feedback').className='feedback';
  });
  if(activeLab.challenge.type==='sequence'){
    const container=$('.challenge-area');container.addEventListener('dragstart',event=>{const tile=event.target.closest('[data-tile]');if(tile)event.dataTransfer.setData('text/plain',tile.dataset.tile);});
    container.addEventListener('dragover',event=>{if(event.target.closest('.answer-zone,.word-bank'))event.preventDefault();});
    container.addEventListener('drop',event=>{const destination=event.target.closest('.answer-zone,.word-bank');if(!destination)return;event.preventDefault();const id=Number(event.dataTransfer.getData('text/plain'));if(!Number.isInteger(id)||id<0||id>=activeLab.challenge.answer.length)return;state.answer=state.answer.filter(v=>v!==id);if(destination.classList.contains('answer-zone'))state.answer.push(id);state.passed=false;state.completed=false;renderTiles();updateStatus();save();});
  }
}
function renderTiles(){
  const q=activeLab.challenge,items=q.type==='sequence'?q.answer:q.options;
  const tile=(id,selected=false)=>`<button class="word-tile${selected?' selected':''}" data-tile="${id}" draggable="${q.type==='sequence'}" aria-pressed="${selected}">${selected&&q.type==='sequence'?`<small>${state.answer.indexOf(id)+1}</small>`:''}${esc(items[id])}</button>`;
  $('#word-bank').innerHTML=tileOrder(items.length).filter(id=>q.type!=='sequence'||!state.answer.includes(id)).map(id=>tile(id,state.answer.includes(id))).join('');
  $('#language-answer').innerHTML=q.type==='sequence'?`<div class="answer-zone" aria-label="${t('result')}">${state.answer.length?state.answer.map(id=>tile(id,true)).join(''):`<span class="answer-placeholder">${icon('plus')}${lang==='kk'?'Сөйлемді сөздерден құрастырыңыз':lang==='ru'?'Соберите предложение из слов':'Build your sentence from the words'}</span>`}</div>`:'';
}

function updateStatus(){
  if(activeLab?.model==='language')activeViewer?.update({},[],state.time,state);
  if($('#work-status'))$('#work-status').textContent=state.completed?'✓ '+t('complete'):'';
  if(!state||!activeLab)return;const steps=[state.hypothesis.trim().length>=10,activeLab.model==='language'?state.passed:assessmentConditions(activeLab,state)>=3,...(activeLab.model==='language'?[]:[state.quiz.passed]),state.conclusion.trim().length>=10];
  steps.forEach((done,i)=>{const step=document.querySelector('[data-progress="'+(i+1)+'"]');if(step){step.classList.toggle('done',done);step.querySelector('i').textContent=done?'✓':'0'+(i+1);}});
  if(activeLab.model!=='language')syncCoach(activeLab,state,running,lang);
  if($('#progress-total'))$('#progress-total').textContent=steps.filter(Boolean).length+'/'+steps.length;
}
function finish(){
  const notes=state.hypothesis.trim().length>=10&&state.conclusion.trim().length>=10;
  if(activeLab.model!=='language'&&assessedSamples(state).length<3&&state.samples.length>=3){notify(text({kk:'Демонстрация — танысу. Жұмысты аяқтау үшін өз жағдайларыңызда үш өлшем жазыңыз.',ru:'Демонстрация служит для знакомства. Для завершения запишите три измерения при самостоятельно выбранных условиях.',en:'Demonstration is a preview. Record three measurements under your own conditions to complete the investigation.'},lang));return;}
  const enough=activeLab.model==='language'?state.passed:assessmentConditions(activeLab,state)>=3;
  if(!notes||!enough){notify(t(activeLab.model==='language'?'needAnswer':'needData'));return;}
  if(activeLab.model!=='language'&&!state.quiz.passed){
    notify(text({kk:'Түсінуді тексеру бөліміндегі үш сұраққа дұрыс жауап беріңіз.',ru:'Осталось верно ответить на три вопроса в разделе «Проверка понимания».',en:'Answer the three comprehension questions correctly to finish.'},lang));
    $('#comprehension').scrollIntoView({block:'start',behavior:'smooth'});return;
  }
  running=false;state.completed=true;state.completedAt=new Date().toISOString();if($('#run'))updateRunButton();updateStatus();save();flush();if(storageAvailable)notify(t('saved'));
}
function download(content,name,type){
  const blob=new Blob([content],{type}),href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
}
function downloadReport(){
  const link=location.origin+location.pathname+'?subject='+activeLab.subject+'&grade='+activeLab.grade+'&lab='+activeLab.id;
  const images={scene:activeViewer?.snapshot()||'',...(activeLab.model==='language'?{}:{plot:$('#plot').toDataURL('image/png')})};
  const html=buildReport({lab:activeLab,subject:subjects[activeLab.subject],state,lang,t,gradeText,images,link});
  download(html,activeLab.id+'-'+lang+'.html','text/html;charset=utf-8');
}
function downloadCSV(){
  if(!state.samples.length){notify(t('exportEmpty'));return;}
  const definition=models[activeLab.model],quote=value=>'"'+String(value).replaceAll('"','""')+'"';
  const rows=[['#','source','modelVersion','protocol','verified','observables','t (s)',...definition.controls.map(c=>`${text(c.label,lang)} (${c.unit})`),...definition.outputs.map(out=>`${text(out.label,lang)} (${out.unit})`)]];
  state.samples.forEach((sample,i)=>rows.push([i+1,sample.source,sample.modelVersion,sample.protocol||'',sample.verified===true,JSON.stringify(sample.observables||{}),sample.time,...definition.controls.map(c=>sample.parameters[c.key]),...sample.values]));
  download('\ufeff'+rows.map(row=>row.map(quote).join(',')).join('\r\n'),`${activeLab.id}.csv`,'text/csv;charset=utf-8');
}

window.addEventListener('popstate',render);
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{draw();refreshPlot();},100);});
applyHeader();render();
if(!storageAvailable)setTimeout(()=>notify(t('storageError')),500);

window.addEventListener('ashyq:records-ready',event=>{const owner=window.AshyqAuth.currentUser?.id;if(owner===cloudOwner&&dirtyLabs.size)return;cloudOwner=owner;const records=event.detail||[],restored={};for(const record of records)if(record.key.startsWith('lab:'))restored[record.key.slice(4)]=record.value;running=false;book=restored;dirtyLabs.clear();const starred=records.find(record=>record.key==='favorites');favorites=new Set(Array.isArray(starred?.value)?starred.value:[]);render();});
window.addEventListener('ashyq:auth-ready',event=>{if(!event.detail&&cloudOwner){cloudOwner=null;running=false;dirtyLabs.clear();try{book=JSON.parse(localStorage.getItem(STORAGE)||'{}');}catch{book={};}favorites=new Set();render();}});
