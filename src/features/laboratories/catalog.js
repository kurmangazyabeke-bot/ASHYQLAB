import { tr } from './i18n.js';
import { additionalInvestigations } from './investigations.js';
import { newExperiments } from './new-experiments.js';
import { models, parametersFor } from './models.js';
import { specializeInvestigations } from './distinct-investigations.js';
import { specializeChemistry } from './chemistry-investigations.js';
const title = value => { const [kk, ru, en] = value.split('|'); return tr(kk, ru, en); };
export const subjects = {
  history: { name: tr('Тарих','История Казахстана','History of Kazakhstan'), icon:'◈',color:'#b58b48',grades:[],external:'history.html' },
  biology: { name: tr('Биология','Биология','Biology'), icon: '🧬', color: '#39d99b', grades: [7,8,9,10,11] },
  chemistry: { name: tr('Химия','Химия','Chemistry'), icon: '⚗️', color: '#f3c969', grades: [7,8,9,10,11] },
  physics: { name: tr('Физика','Физика','Physics'), icon: '⚛', color: '#65c9ff', grades: [7,8,9,10,11] },
  geometry: { name: tr('Геометрия','Геометрия','Geometry'), icon: '△', color: '#bca5ff', grades: [7,8,9,10,11] },
  math: { name: tr('Математика','Математика','Mathematics'), icon: '∑', color: '#fb9ac3', grades: [1,2,3,4,5,6,7,8,9,10,11] },
  informatics: { name: tr('Информатика','Информатика','Computer science'), icon: '⌘', color: '#72ddd5', grades: [5,6,7,8,9,10,11] },
};

// Three foundation activities per subject/grade; additional investigations are appended below.
// Each tuple is [model, localized topic, initial apparatus settings].
const units = {
  biology: {
    7: [
      ['microscope','Өсімдік жасушасын өлшеу|Измерение растительной клетки|Measuring a plant cell',{s:40,m:100}],
      ['photosynthesis','Жарық және фотосинтез|Свет и фотосинтез|Light and photosynthesis',{l:200,c:400}],
      ['ecology','Террариумдағы популяция|Популяция в террариуме|Terrarium population',{r:.1,k:200}],
    ],
    8: [
      ['circulation','Жүректің сорғы қызметі|Сердце как насос|The heart as a pump',{f:70,v:70}],
      ['respiration','Өкпенің минуттық желдетілуі|Минутная вентиляция лёгких|Minute lung ventilation',{v:500,f:12}],
      ['enzyme','Ас қорыту ферментінің белсенділігі|Активность пищеварительного фермента|Digestive enzyme activity',{t:37,p:7}],
    ],
    9: [
      ['osmosis','Мембрана арқылы осмос|Осмос через мембрану|Osmosis across a membrane',{i:1,e:2}],
      ['genetics','Моногибридті будандастыру|Моногибридное скрещивание|Monohybrid crosses',{a:.5,b:.5}],
      ['ecology','Орта сыйымдылығы және өсу|Ёмкость среды и рост|Carrying capacity and growth',{r:.2,k:500}],
    ],
    10: [
      ['microscope','Микрофотосуреттің масштабын есептеу|Расчёт масштаба микрофотографии|Micrograph scale calibration',{s:15,m:400}],
      ['enzyme','Ферменттің температура және pH оптимумы|Температурный и pH-оптимум фермента|Temperature and pH optima',{t:55,p:5}],
      ['photosynthesis','Фотосинтездің шектеуші факторлары|Лимитирующие факторы фотосинтеза|Limiting factors of photosynthesis',{l:800,c:200}],
    ],
    11: [
      ['genetics','Талдаушы будандастыру ықтималдығы|Вероятности анализирующего скрещивания|Test-cross probabilities',{a:.5,b:0}],
      ['ecology','Логистикалық өсу моделін зерттеу|Исследование логистического роста|Investigating logistic growth',{r:.35,k:800}],
      ['osmosis','Изотония және жасуша көлемі|Изотония и объём клетки|Isotonicity and cell volume',{i:2,e:2}],
    ],
  },
  chemistry: {
    7: [
      ['concentration','Тұз ерітіндісін дайындау|Приготовление раствора соли|Preparing a salt solution',{m:10,w:90}],
      ['atom','Атомның бөлшектерін санау|Подсчёт частиц атома|Counting atomic particles',{z:6,n:6}],
      ['particleReaction','Реакциядағы бөлшектер қатынасы|Соотношение частиц в реакции|Particle ratios in a reaction',{h:2,o:1}],
    ],
    8: [
      ['atom','Изотоптар және массалық сан|Изотопы и массовое число|Isotopes and mass number',{z:8,n:8}],
      ['stoichiometry','Моль және шектеуші реагент|Моль и ограничивающий реагент|Moles and limiting reactants',{h:6,o:2}],
      ['concentration','Ерітіндідегі массалық үлес|Массовая доля в растворе|Mass fraction in solutions',{m:25,w:100}],
    ],
    9: [
      ['ph','Күшті қышқылды сұйылту|Разбавление сильной кислоты|Diluting a strong acid',{e:-2,d:1}],
      ['titration','Бейтараптанудың эквиваленттік нүктесі|Точка эквивалентности нейтрализации|Neutralization equivalence point',{v:10,a:.1}],
      ['copperCell','Мыс иондарының тотықсыздануы|Восстановление ионов меди|Reduction of copper ions',{i:1,t:600,side:1}],
    ],
    10: [
      ['rate','Температура және реакция кинетикасы|Температура и кинетика реакции|Temperature and reaction kinetics',{t:300,c:1}],
      ['equilibrium','Қайтымды реакциядағы тепе-теңдік|Равновесие обратимой реакции|Reversible reaction equilibrium',{k:2,c:1}],
      ['molarGas','Газдың молярлық көлемі|Молярный объём газа|Molar volume of a gas',{t:300,n:.5}],
    ],
    11: [
      ['titration','Титрлеу арқылы қышқыл концентрациясы|Концентрация кислоты по титрованию|Acid concentration by titration',{v:20,a:.15}],
      ['rate','Бірінші ретті реакция және Аррениус заңы|Реакция первого порядка и закон Аррениуса|First-order kinetics and Arrhenius law',{t:330,c:1.5}],
      ['electrolysis','Фарадей заңы және металды қаптау|Закон Фарадея и гальваническое покрытие|Faraday law and electroplating',{i:2,t:1200}],
    ],
  },
  physics: {
    7: [
      ['density','Дененің тығыздығын өлшеу|Измерение плотности тела|Measuring density',{m:270,v:100}],
      ['lever','Иінтіректің тепе-теңдігі|Равновесие рычага|Lever equilibrium',{m:200,l:20,r:10}],
      ['spring','Серіппені динамометр ретінде калибрлеу|Калибровка пружинного динамометра|Calibrating a spring dynamometer',{f:5,k:50}],
    ],
    8: [
      ['ohm','Ом заңы: вольт-амперлік сипаттама|Закон Ома: вольт-амперная характеристика|Ohm law: current–voltage curve',{u:6,r:30}],
      ['heat','Суды қыздыруға қажет жылу|Теплота для нагревания воды|Heat required to warm water',{m:.5,d:20}],
      ['optics','Жарықтың сыну заңын тексеру|Проверка закона преломления|Testing refraction',{a:40,n:1.5}],
    ],
    9: [
      ['newton','Ньютонның екінші заңы: арбаша|Второй закон Ньютона: тележка|Newton second law: trolley',{f:4,m:2}],
      ['pendulum','Маятникпен g анықтау|Определение g маятником|Measuring g with a pendulum',{l:1,g:9.8}],
      ['waves','Механикалық толқынның жылдамдығы|Скорость механической волны|Mechanical wave speed',{f:2,l:1}],
    ],
    10: [
      ['gas','Идеал газдың күй теңдеуі|Уравнение состояния идеального газа|Ideal gas equation of state',{t:300,v:10,n:1}],
      ['coulomb','Кулон заңы: кері квадрат тәуелділігі|Закон Кулона: обратный квадрат|Coulomb inverse-square law',{q:2,r:.5}],
      ['newton','Тұрақты күштің жұмысы және қозғалыс|Движение под действием постоянной силы|Motion under a constant force',{f:10,m:5}],
    ],
    11: [
      ['induction','Электромагниттік индукция стенді|Стенд электромагнитной индукции|Electromagnetic induction bench',{n:100,b:.1,t:1}],
      ['waves','Толқын генераторы: жиілік пен период|Генератор волн: частота и период|Wave generator: frequency and period',{f:5,l:.5}],
      ['photoelectric','Фотоэффекттің қызыл шекарасы|Порог фотоэффекта|Photoelectric threshold',{f:8,w:2}],
    ],
  },
  geometry: {
    7: [
      ['triangle','Үшбұрыш бұрыштарының қосындысы|Сумма углов треугольника|Triangle angle sum',{a:50,b:60}],
      ['perimeter','Тік төртбұрыштың периметрі мен ауданы|Периметр и площадь прямоугольника|Rectangle perimeter and area',{a:6,b:4}],
      ['scale','Үшбұрыштарды масштабтау|Масштабирование треугольников|Scaling triangles',{a:3,k:2}],
    ],
    8: [
      ['pythagoras','Пифагор теоремасын өлшеумен тексеру|Проверка теоремы Пифагора измерениями|Testing the Pythagorean theorem',{a:3,b:4}],
      ['circle','Доға мен секторды өлшеу|Измерение дуги и сектора|Measuring arcs and sectors',{r:3,a:90}],
      ['scale','Ұқсас фигуралардың аудандар қатынасы|Отношение площадей подобных фигур|Area ratios of similar figures',{a:4,k:1.5}],
    ],
    9: [
      ['vector','Вектордың координаталары мен ұзындығы|Координаты и длина вектора|Vector components and magnitude',{x:3,y:4}],
      ['trig','Бірлік шеңбердегі бұрыш|Угол на единичной окружности|Angles on the unit circle',{a:30,r:1}],
      ['circle','Шеңбер секторы және радиус|Сектор круга и радиус|Circle sector and radius',{r:5,a:120}],
    ],
    10: [
      ['solid','Цилиндрдің көлемі мен беті|Объём и поверхность цилиндра|Cylinder volume and surface',{r:2,h:5}],
      ['vector','Жазықтықтағы бағыттаушы вектор|Направляющий вектор в плоскости|Direction vectors in a plane',{x:-3,y:5}],
      ['pythagoras','Кеңістіктегі қиманың диагоналі|Диагональ плоского сечения|Diagonal of a planar section',{a:6,b:8}],
    ],
    11: [
      ['cone','Конус және цилиндр көлемдерін салыстыру|Сравнение объёмов конуса и цилиндра|Comparing cone and cylinder volumes',{r:3,h:4}],
      ['sphere','Шардың жазық қимасы|Плоское сечение шара|Plane sections of a sphere',{r:4,d:.5}],
      ['solid','Цилиндрдің өлшемдерін оңтайландыру|Исследование размеров цилиндра|Investigating cylinder dimensions',{r:4,h:8}],
    ],
  },
  math: {
    1: [['count','Санау текшелері: қосу мен азайту|Счётные кубики: сложение и вычитание|Counting cubes: add and subtract',{a:6,b:4}],['numberline','Сан сәулесіндегі қадамдар|Шаги на числовом луче|Steps on a number line',{a:3,b:2}],['clock','Сағат пен минут|Часы и минуты|Hours and minutes',{h:2,m:30}]],
    2: [['multiply','Көбейтуге арналған топтар|Группы для умножения|Multiplication groups',{a:3,b:4}],['count','Қосуды кері амалмен тексеру|Проверка сложения обратным действием|Checking addition by subtraction',{a:12,b:7}],['perimeter','Фигура шекарасының ұзындығы|Длина границы фигуры|Length around a shape',{a:5,b:3}]],
    3: [['fraction','Бүтіннің үлестері|Доли целого|Parts of a whole',{n:1,d:4}],['multiply','Көбейту және бөлу массиві|Массив умножения и деления|Multiplication and division arrays',{a:6,b:3}],['clock','Уақытты минутқа айналдыру|Перевод времени в минуты|Converting time to minutes',{h:5,m:20}]],
    4: [['fraction','Дұрыс және бұрыс бөлшектер|Правильные и неправильные дроби|Proper and improper fractions',{n:5,d:4}],['perimeter','Ауданы бірдей тік төртбұрыштар|Прямоугольники равной площади|Rectangles with equal area',{a:8,b:3}],['cuboid','Текшелер арқылы көлемді өлшеу|Измерение объёма кубиками|Measuring volume with cubes',{a:3,b:4,h:2}]],
    5: [['fraction','Жай бөлшекті ондыққа айналдыру|Перевод обыкновенной дроби в десятичную|Fractions to decimals',{n:3,d:8}],['ratio','Санның пайызын табу|Нахождение процента числа|Finding a percentage',{a:200,p:25}],['cuboid','Тікбұрышты параллелепипед моделі|Модель прямоугольного параллелепипеда|Rectangular prism model',{a:5,b:4,h:3}]],
    6: [['linear','Тәуелді шамалардың кестесі|Таблица зависимых величин|Tables of related quantities',{a:2,b:0,x:1}],['ratio','Пропорция және пайыз|Пропорции и проценты|Proportions and percentages',{a:300,p:40}],['vector','Координаталық жазықтықтағы нүкте|Точка на координатной плоскости|Points on a coordinate plane',{x:-3,y:4}]],
    7: [['linear','Сызықтық функция графигі|График линейной функции|Graphing linear functions',{a:2,b:3,x:1}],['quadratic','y = ax² функциясының пішіні|Форма функции y = ax²|Shape of y = ax²',{a:1,h:0,x:2}],['probability','Тең ықтималды нәтижелер|Равновероятные исходы|Equally likely outcomes',{n:6,p:2}]],
    8: [['quadratic','Параболаның төбесін жылжыту|Перемещение вершины параболы|Moving the vertex of a parabola',{a:1,h:2,x:3}],['linear','Коэффициент және көлбеулік|Коэффициент и наклон|Coefficient and slope',{a:-2,b:4,x:1}],['probability','Оқиға және оның толықтауышы|Событие и его дополнение|Events and complements',{n:10,p:3}]],
    9: [['trig','Тригонометриялық шеңбер|Тригонометрическая окружность|Trigonometric circle',{a:120,r:1}],['quadratic','Квадраттық функцияның симметриясы|Симметрия квадратичной функции|Quadratic function symmetry',{a:2,h:-1,x:1}],['probability','Классикалық ықтималдықты модельдеу|Моделирование классической вероятности|Modeling classical probability',{n:20,p:7}]],
    10: [['derivative','Туындыға апаратын қиюшы|Секущая как путь к производной|From secant to derivative',{x:2,h:.5}],['trig','Синус пен косинустың таңбалары|Знаки синуса и косинуса|Signs of sine and cosine',{a:210,r:1}],['regression','Ең кіші квадраттар моделі|Модель наименьших квадратов|Least-squares model',{w:1,b:0}]],
    11: [['integral','Интеграл және Риман қосындысы|Интеграл и сумма Римана|Integrals and Riemann sums',{b:2,n:10}],['derivative','Айырымдық қатынастың шегі|Предел разностного отношения|Limit of a difference quotient',{x:3,h:.1}],['probability','Комбинаторлық кеңістіктегі ықтималдық|Вероятность в пространстве исходов|Probability in a sample space',{n:20,p:5}]],
  },
  informatics: {
    5: [['binary','Ондық санды биттермен көрсету|Представление числа битами|Representing numbers with bits',{n:13,b:0}],['pixels','Растрлық кескіннің түс тереңдігі|Глубина цвета растрового изображения|Raster color depth',{w:16,b:2}],['algorithm','Қайталау алгоритмінің қадамдары|Шаги алгоритма повторения|Steps in a repeated algorithm',{n:3,m:2}]],
    6: [['binary','Байт ішіндегі бит салмағы|Вес бита в байте|Bit weights in a byte',{n:42,b:3}],['logic','Логикалық амалдардың ақиқат кестесі|Таблица истинности логических операций|Logic truth tables',{a:1,b:0}],['network','Файлды желімен жіберу|Передача файла по сети|Sending files over a network',{s:10,r:5}]],
    7: [['pixels','Кескіннің ақпараттық көлемі|Информационный объём изображения|Image information size',{w:64,b:8}],['algorithm','Ішкі циклдің орындалуын санау|Подсчёт выполнений вложенного цикла|Counting nested-loop executions',{n:5,m:4}],['network','Өткізу қабілеті мен уақыт|Пропускная способность и время|Bandwidth and transfer time',{s:25,r:10}]],
    8: [['logic','AND, OR, XOR қақпалары|Логические элементы AND, OR, XOR|AND, OR and XOR gates',{a:1,b:1}],['algorithm','Цикл параметрлерін салыстыру|Сравнение параметров циклов|Comparing loop parameters',{n:8,m:6}],['search','Реттелген массивтен іздеу|Поиск в отсортированном массиве|Searching a sorted array',{n:32,p:50}]],
    9: [['search','Сызықтық және бинарлық іздеу|Линейный и бинарный поиск|Linear versus binary search',{n:64,p:75}],['network','Деректерді тасымалдауды бағалау|Оценка передачи данных|Estimating data transfer',{s:50,r:25}],['logic','Буль өрнектерін тексеру|Проверка булевых выражений|Testing Boolean expressions',{a:0,b:1}]],
    10: [['algorithm','Алгоритмнің операциялар саны|Число операций алгоритма|Algorithm operation counts',{n:10,m:10}],['search','Іздеу күрделілігінің өсуі|Рост сложности поиска|Growth of search complexity',{n:128,p:90}],['regression','Сызықтық модельдің параметрлері|Параметры линейной модели|Linear model parameters',{w:1.5,b:0}]],
    11: [['regression','Машиналық оқыту: қатені азайту|Машинное обучение: уменьшение ошибки|Machine learning: reducing error',{w:0,b:0}],['network','Үлкен файл үшін желіні жоспарлау|Планирование сети для большого файла|Planning a large-file transfer',{s:100,r:50}],['algorithm','Кіріс өлшемі мен есептеу құны|Размер входа и вычислительная стоимость|Input size and computational cost',{n:20,m:20}]],
  },
};

export const labs = [];
for (const [subject, grades] of Object.entries(units)) {
  for (const [grade, activities] of Object.entries(grades)) {
    activities.forEach(([model, name, initial], index) => labs.push({ id: `${subject}-${grade}-${index+1}`, subject, grade: Number(grade), model, title: title(name), initial, duration: Number(grade)<5?10:15+index*5 }));
  }
}

labs.push(...additionalInvestigations(),...newExperiments);
specializeInvestigations(labs);
for(const lab of labs){
  if(lab.model==='language'){lab.investigation??=lab.rule;continue;}
  specializeChemistry(lab);
  const definition=models[lab.model];lab.investigation??=definition.explanation;
  if(!lab.presets){
    const defaults=parametersFor(lab),control=definition.controls[0];
    const values=[Math.max(control.min,defaults[control.key]-control.step*2),defaults[control.key],Math.min(control.max,defaults[control.key]+control.step*2)];
    if(new Set(values).size<3){values[0]=control.min;values[2]=control.max;}
    lab.presets=values.map((value,i)=>({name:tr(`Тәжірибе ${i+1}`,`Опыт ${i+1}`,`Trial ${i+1}`),parameters:{...defaults,[control.key]:value}}));
  }
  const conditions=new Set();
  for(const preset of lab.presets){
    let signature=JSON.stringify([preset.parameters,preset.time??0]);
    if(conditions.has(signature)){
      search:for(const control of definition.controls)for(const value of [control.min,control.max,preset.parameters[control.key]+control.step,preset.parameters[control.key]-control.step]){
        if(value<control.min||value>control.max)continue;const parameters={...preset.parameters,[control.key]:value},candidate=JSON.stringify([parameters,preset.time??0]);
        if(!conditions.has(candidate)){preset.parameters=parameters;signature=candidate;break search;}
      }
    }
    conditions.add(signature);
  }
}

export const legacy = {
  7: [
    ['bio7_lab1.html','Экожүйе|Экосистема|Ecosystem'],['bio7_lab2.html','Таксономия|Таксономия|Taxonomy'],
    ['bio7_lab3.html','Органикалық заттар|Органические вещества|Organic substances'],['bio7_lab4.html','Микроскоп|Микроскоп|Microscope'],
    ['bio7_lab5.html','Қоректік тізбек|Пищевая цепь|Food chain'],['bio7_lab6.html','Өсу инкубаторы|Инкубатор роста|Growth incubator'],
  ],
  8: [
    ['bio8_lab1.html','Ағзаларды жіктеу|Классификация организмов|Organism classification'],['bio8_lab2.html','Бактериялар|Бактерии|Bacteria'],
    ['bio8_lab3.html','Жасушалық биология|Клеточная биология|Cell biology'],['bio8_lab4.html','Өсімдіктердің қоректенуі|Питание растений|Plant nutrition'],
    ['bio8_lab5.html','Тасымалдау жүйесі|Транспортная система|Transport system'],['bio8_lab6.html','Тыныс алу|Дыхание|Respiration'],
    ['bio8_lab7.html','Нейрон схемасы|Нейронная схема|Neuron circuit'],['bio8_lab8.html','CRISPR редакторы|Редактор CRISPR|CRISPR editor'],
    ['bio8_lab9.html','Тіршілік дизайны|Дизайн жизни|Design of life'],['bio8_lab10.html','Биосфера және адам|Биосфера и человек|Biosphere and people'],
  ],
};
export const localizedLegacy = grade => (legacy[grade] || []).map(([href,name])=>({href,title:title(name)}));
