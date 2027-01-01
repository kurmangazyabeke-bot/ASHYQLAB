export const tr = (kk, ru, en) => ({ kk, ru, en });
export const text = (value, lang = 'kk') => typeof value === 'object' && value !== null ? value[lang] ?? value.kk : String(value ?? '');
export const words = {
  subjects: tr('Пәндер', 'Предметы', 'Subjects'), grade: tr('сынып', 'класс', 'grade'),
  catalog: tr('Зертханалар каталогы', 'Каталог лабораторий', 'Laboratory catalog'),
  eyebrow: tr('ЗЕРТТЕ · ӨЛШЕ · ДӘЛЕЛДЕ', 'ИССЛЕДУЙ · ИЗМЕРЯЙ · ДОКАЗЫВАЙ', 'EXPLORE · MEASURE · DISCOVER'),
  intro: tr('Параметрлерді өзгертіңіз. Тәжірибе жасаңыз. Нәтижені дәлелдеңіз.', 'Меняйте параметры. Проводите опыты. Подтверждайте выводы измерениями.', 'Change parameters. Run experiments. Support conclusions with measurements.'),
  labs: tr('зертханалық жұмыс', 'лабораторных работ', 'experiments'), pairs: tr('пән мен сынып', 'сочетание предмета и класса', 'subject and grade combinations'),
  allSubjects: tr('Барлық пәндер', 'Все предметы', 'All subjects'), allGrades: tr('Барлық сыныптар', 'Все классы', 'All grades'),
  search: tr('Тақырыпты іздеу…', 'Поиск темы…', 'Search a topic…'), searchLabel: tr('Тақырып бойынша іздеу', 'Поиск по теме', 'Search by topic'),
  open: tr('Тәжірибені ашу', 'Открыть эксперимент', 'Open experiment'), complete: tr('Орындалды', 'Выполнено', 'Completed'),
  empty: tr('Бұл сұрау бойынша жұмыс табылмады.', 'По этому запросу работы не найдены.', 'No experiments match this search.'),
  clear: tr('Сүзгілерді тазалау', 'Сбросить фильтры', 'Clear filters'), back: tr('Каталогқа', 'В каталог', 'Back to catalog'),
  more: tr('Тағы көрсету', 'Показать ещё', 'Show more'),
  plan: tr('Зерттеу жоспары', 'План исследования', 'Research plan'), objective: tr('Зерттеу мақсаты', 'Цель исследования', 'Research objective'),
  equipment: tr('Құрал-жабдықтар', 'Оборудование', 'Equipment'), theory: tr('Модель және формула', 'Модель и формула', 'Model and formula'),
  procedure: tr('Жұмыс барысы', 'Порядок работы', 'Procedure'),
  step1: tr('Болжам жазыңыз: сіздіңше, не болады?', 'Запишите гипотезу: что, по-вашему, произойдёт.', 'Write a hypothesis: what do you think will happen?'),
  step2: tr('A, B немесе C шартын таңдаңыз не өз шартыңызды қойыңыз. Бір параметрді өзгертіп, қалғандарын сол күйі қалдырыңыз.', 'Выберите условие A, B или C либо задайте своё. Меняйте один параметр, остальные оставляйте прежними.', 'Pick condition A, B or C, or set your own. Change one parameter and keep the others.'),
  step3: tr('Кемінде үш түрлі жағдайдағы өлшемді сақтаңыз. Графикті салыстырыңыз.', 'Сохраните измерения как минимум для трёх разных условий. Сравните график.', 'Record at least three different conditions and compare the plot.'),
  step4: tr('Үш сұраққа жауап беріп, қорытынды жазыңыз және есепті жүктеңіз.', 'Ответьте на три вопроса, запишите вывод и скачайте отчёт.', 'Answer three questions, write a conclusion and download the report.'),
  controls: tr('Басқару пульті', 'Пульт управления', 'Control console'), live: tr('ВИРТУАЛДЫ СТЕНД', 'ВИРТУАЛЬНЫЙ СТЕНД', 'VIRTUAL WORKBENCH'),
  start: tr('Іске қосу', 'Запустить', 'Run'), pause: tr('Кідірту', 'Пауза', 'Pause'), reset: tr('Қайта бастау', 'Сбросить опыт', 'Reset experiment'),
  record: tr('Өлшемді сақтау', 'Записать измерение', 'Record measurement'), elapsed: tr('Модель уақыты', 'Время модели', 'Model time'),
  measurements: tr('Өлшемдер журналы', 'Журнал измерений', 'Measurement log'), noSamples: tr('Өлшемдер әлі жоқ. Тәжірибені іске қосыңыз.', 'Измерений пока нет. Запустите эксперимент.', 'No measurements yet. Run the experiment first.'),
  plot: tr('Зерттеу графигі', 'График исследования', 'Experiment plot'),
  plotHint: tr('Нүктелер — сақталған өлшемдер. Бір айнымалыны ғана өзгертіңіз.', 'Точки — сохранённые измерения. Меняйте только одну переменную.', 'Points are recorded measurements. Change only one variable.'),
  hypothesis: tr('Менің болжамым', 'Моя гипотеза', 'My hypothesis'), hypothesisHint: tr('Параметр өзгерсе, не болады?', 'Что произойдёт при изменении параметра?', 'What will happen when a parameter changes?'),
  conclusion: tr('Менің қорытындым', 'Мой вывод', 'My conclusion'), conclusionHint: tr('Өлшемдеріңіз нені көрсетті?', 'Что показали ваши измерения?', 'What do your measurements show?'),
  finish: tr('Жұмысты аяқтау', 'Завершить работу', 'Complete experiment'), download: tr('Есепті жүктеу', 'Скачать отчёт', 'Download report'), csv: tr('Өлшемдер CSV', 'Измерения CSV', 'Measurements CSV'),
  needData: tr('Үш түрлі параметр жиынын сақтап, болжам мен қорытынды жазыңыз (кемінде 10 таңба).', 'Сохраните три разных набора параметров, напишите гипотезу и вывод (минимум 10 символов).', 'Record three different parameter sets and write a hypothesis and conclusion (at least 10 characters each).'),
  saved: tr('Нәтиже осы браузерде сақталды.', 'Результат сохранён в этом браузере.', 'Your result is saved in this browser.'),
  storageError: tr('Браузер сақтау орнын шектеді. Есепті жүктеп сақтаңыз.', 'Хранилище браузера недоступно. Сохраните результат, скачав отчёт.', 'Browser storage is unavailable. Download your report to keep your work.'),
  runFirst: tr('Алдымен тәжірибені іске қосыңыз.', 'Сначала запустите эксперимент.', 'Run the experiment first.'),
  duplicate: tr('Бұл параметрлер сақталған. Бір параметрді өзгертіңіз.', 'Эти параметры уже записаны. Измените один параметр.', 'These parameters are already recorded. Change a parameter.'),
  legacy: tr('Бұрынғы BIO-LAB жұмыстары', 'Прежние работы BIO-LAB', 'Original BIO-LAB experiments'),
  modelNote: tr('Бұл — идеалдандырылған оқу моделі. Өлшемдер нақты құрылғыдан алынбайды.', 'Это идеализированная учебная модель. Показания рассчитываются, а не поступают с реального прибора.', 'This is an idealized learning model. Readings are calculated, not collected from a physical instrument.'),
  qualitative: tr('Салыстырмалы оқу моделі; мәндер ағзаға және ортаға байланысты өзгереді.', 'Качественная учебная модель; значения зависят от организма и среды.', 'Qualitative learning model; real values depend on the organism and environment.'),
  notebook: tr('Зерттеуші дәптері', 'Дневник исследователя', 'Research notebook'),
  challenge: tr('Тілдік зертхана', 'Языковая лаборатория', 'Language laboratory'),
  assemble: tr('Сөздерді ретімен басып, сөйлем құраңыз. Сөзді алып тастау үшін қайта басыңыз.', 'Нажимайте слова по порядку, чтобы собрать предложение. Повторное нажатие убирает слово.', 'Select words in order to build the sentence. Select a placed word to remove it.'),
  classify: tr('Көрсетілген топқа жататын барлық сөздерді таңдаңыз.', 'Выберите все слова, относящиеся к указанной группе.', 'Select every word belonging to the specified group.'),
  choose: tr('Бос орынды дұрыс толтыратын нұсқаны таңдаңыз.', 'Выберите вариант, который правильно заполняет пропуск.', 'Choose the option that correctly fills the gap.'),
  check: tr('Тексеру', 'Проверить', 'Check answer'), correct: tr('Дұрыс! Заңдылықты түсіндіріп, жұмысты аяқтаңыз.', 'Верно! Объясните закономерность и завершите работу.', 'Correct! Explain the pattern and complete the activity.'),
  retry: tr('Әлі дұрыс емес. Ережені қарап, қайта көріңіз.', 'Пока неверно. Вспомните правило и попробуйте ещё раз.', 'Not quite. Review the rule and try again.'),
  needAnswer: tr('Алдымен тапсырманы дұрыс орындап, болжам мен қорытынды жазыңыз.', 'Сначала выполните задание верно, запишите гипотезу и вывод.', 'First solve the activity, then write your hypothesis and conclusion.'),
  result: tr('Нәтиже', 'Результат', 'Result'), attempts: tr('Тексеру саны', 'Число проверок', 'Checks'),
  invalid: tr('Бұл пән, сынып немесе жұмыс табылмады.', 'Этот предмет, класс или эксперимент не найден.', 'This subject, grade or experiment was not found.'),
  progress: tr('орындалған', 'завершено', 'completed'), remove: tr('Өлшемді өшіру', 'Удалить измерение', 'Delete measurement'),
  sources: tr('Әдістемелік негіз', 'Методическая основа', 'Learning references'),
  languageStep: tr('Ережені зерттеңіз, тапсырманы орындаңыз, жауабыңызды тексеріп, қорытынды жазыңыз.', 'Изучите правило, выполните задание, проверьте ответ и сформулируйте вывод.', 'Review the rule, solve the activity, check the answer and write a conclusion.'),
  resetNotice: tr('Стенд қалпына келтірілді. Журнал мен жазбалар сақталды.', 'Стенд сброшен. Журнал и заметки сохранены.', 'Workbench reset. Measurements and notes are retained.'),
  exportEmpty: tr('Алдымен кемінде бір өлшем сақтаңыз.', 'Сначала запишите хотя бы одно измерение.', 'Record at least one measurement first.'),
};

/* ── Numbers and units ── */
let numberLanguage='en';
/** The page language decides the decimal mark and digit grouping of every readout. */
export const setNumberLanguage=lang=>{numberLanguage=['kk','ru','en'].includes(lang)?lang:'en';};
const numberFormats={};
const superscript=value=>String(value).replace(/./g,c=>({'-':'⁻','+':''}[c]??'⁰¹²³⁴⁵⁶⁷⁸⁹'[c]));
export function formatNumber(value,lang=numberLanguage){
  if(Math.abs(value)<1e-12)return '0';
  const locale=lang==='en'?'en':'ru';
  if(Math.abs(value)<.001||Math.abs(value)>=1e7){
    const [mantissa,exponent]=value.toExponential(2).split('e');
    return `${locale==='en'?mantissa:mantissa.replace('.',',')}·10${superscript(Number(exponent))}`;
  }
  return (numberFormats[locale]??=new Intl.NumberFormat(locale,{maximumFractionDigits:3})).format(value);
}
const unitWords={kg:'кг',g:'г',m:'м',cm:'см',mm:'мм',nm:'нм',μm:'мкм',N:'Н',V:'В',Ω:'Ом',kΩ:'кОм',A:'А',K:'К',J:'Дж',kJ:'кДж',mJ:'мДж',W:'Вт',Hz:'Гц',L:'л',mL:'мл',mol:'моль',μmol:'мкмоль',Pa:'Па',kPa:'кПа',C:'Кл',μC:'мкКл',T:'Тл',Wb:'Вб',eV:'эВ',s:'с',h:['сағ','ч'],min:'мин',μF:'мкФ',D:'дптр',px:'пикс.',bit:'бит',byte:'байт',MB:'МБ',Mbit:'Мбит',r:'R',pp:['п. т.','п. п.']};
/** Value of a control as a person reads it: a named position or a number. */
export const controlValue=(control,value,lang)=>control.options?text(control.options[value],lang):formatNumber(value,lang);
export function unitText(unit,lang='kk'){
  if(!unit||lang==='en')return unit||'';
  if(unit==='a.u.')return lang==='ru'?'усл. ед.':'шарт. бірл.';
  return unit.replace(/(°?)([A-Za-zμΩ]+)/g,(all,degree,word)=>{const word2=unitWords[word];return degree||!word2?all:Array.isArray(word2)?word2[lang==='ru'?1:0]:word2;});
}
const scenePhrases={
  'Logistic population habitat':tr('Популяция өсетін орта','Среда обитания популяции','Logistic population habitat'),
  'Minute ventilation = V × f':tr('Минуттық желдетілу = V × f','Минутная вентиляция = V × f','Minute ventilation = V × f'),
  'P = favourable / total':tr('P = қолайлы / барлығы','P = благоприятные / все','P = favourable / total'),
  'SOURCE':tr('ЖІБЕРУШІ','ОТПРАВИТЕЛЬ','SOURCE'),'ROUTER':tr('МАРШРУТИЗАТОР','МАРШРУТИЗАТОР','ROUTER'),'TARGET':tr('ҚАБЫЛДАУШЫ','ПОЛУЧАТЕЛЬ','TARGET'),
  'enzyme + substrate ⇌ complex':tr('фермент + субстрат ⇌ кешен','фермент + субстрат ⇌ комплекс','enzyme + substrate ⇌ complex'),
  'compare → swap → advance':tr('салыстыру → ауыстыру → келесі','сравнить → обменять → дальше','compare → swap → advance'),
  'mean · median · range':tr('орташа · медиана · ауқым','среднее · медиана · размах','mean · median · range'),
  'secant → tangent':tr('қиюшы → жанама','секущая → касательная','secant → tangent'),
  'part + remainder = whole':tr('бөлік + қалдық = бүтін','часть + остаток = целое','part + remainder = whole'),
  'MSE · adjustable fit':tr('Қателік · түзуді баптау','Ошибка · подбор прямой','MSE · adjustable fit'),
  'A · LIVE':tr('A · ТӘЖІРИБЕ','A · ОПЫТ','A · LIVE'),'B · REFERENCE':tr('B · БАҚЫЛАУ','B · КОНТРОЛЬ','B · REFERENCE'),
  'before':tr('дейін','до','before'),'after':tr('кейін','после','after'),
  'η · gradient step':tr('η · градиент қадамы','η · шаг градиента','η · gradient step'),
  'light + CO₂ → O₂':tr('жарық + CO₂ → O₂','свет + CO₂ → O₂','light + CO₂ → O₂'),
  'for i → for j → execute':tr('i циклі → j циклі → орындау','цикл i → цикл j → выполнить','for i → for j → execute'),
  '8-bit register · 0 … 255':tr('8 биттік регистр · 0 … 255','8-битный регистр · 0 … 255','8-bit register · 0 … 255'),
  'robot':tr('робот','робот','robot'),
};
const sceneUnit=/([\d—]\s?)(mol\/\(L·s\)|mol\/L|L\/mol|L\/min|N\/C|m\/s²?|Mbit\/s|kPa|mol|mL|MB|μC|μm|nm|mm|cm|kg|kJ|eV|Hz|Ω|px|pp|min|g|m|s|V|A|N|L|K|C|J|W|T)(?=$|[\s·,)/])/g;
/** Text drawn inside the 3D scene: same language, units and decimal mark as the page around it. */
export function sceneLabel(value,lang=numberLanguage){
  const source=String(value??'');
  if(Object.hasOwn(scenePhrases,source))return text(scenePhrases[source],lang);
  if(lang==='en')return source;
  return source.replace(/\btarget=/,lang==='ru'?'цель=':'нысана=').replace(/\bbody:/,lang==='ru'?'клетки:':'торкөз:').replace(/\bcommands:/,lang==='ru'?'команды:':'командалар:').replace(sceneUnit,(_,before,unit)=>before+unitText(unit,lang)).replace(/(\d)\.(\d)/g,'$1,$2');
}

/** Localises only the constants quoted after a formula ("g = 9.81 m/s²"); symbols stay untouched. */
export function formulaText(value,lang=numberLanguage){
  if(lang==='en')return value;
  return value.split(';').map(part=>{
    const constant=part.match(/^(\s*[^=]+=\s*)(\d+(?:\.\d+)?(?:·10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?)(?:\s+(\S+))?\s*$/);
    return constant?constant[1]+constant[2].replace('.',',')+(constant[3]?' '+unitText(constant[3],lang):''):part;
  }).join(';');
}
