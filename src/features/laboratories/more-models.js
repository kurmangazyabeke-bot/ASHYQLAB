import { tr as L } from './i18n.js';

const c=(key,label,min,max,step,value,unit='')=>({key,label,min,max,step,value,unit});
/** A control whose positions have names, e.g. a metal or a phase. Its numeric value is the index. */
const pick=(key,label,options,value=0)=>({key,label,min:0,max:options.length-1,step:1,value,unit:'',options});
const out=(label,unit='')=>({label,unit});
const model=(family,controls,outputs,formula,explanation,compute,extra={})=>({family,controls,outputs,formula,explanation,compute,...extra});
const same=s=>L(s,s,s);
const g=9.81,mass=L('Масса','Масса','Mass'),force=L('Күш','Сила','Force');
const options=s=>s.map(x=>typeof x==='string'?same(x):L(...x));

export const metals=['Mg','Zn','Fe','Cu','Ag'];
export const saltSolutions=['MgSO₄','ZnSO₄','FeSO₄','CuSO₄','AgNO₃'];
export const testSamples=['NaCl','Na₂SO₄','Na₂CO₃','NaI'];
export const testReagents=['AgNO₃','BaCl₂','HCl'];
// [precipitate, gas, colour, equation]
const reactions={
  '0-0':[1,0,'white','Ag⁺ + Cl⁻ → AgCl↓'],'2-0':[1,0,'paleYellow','2Ag⁺ + CO₃²⁻ → Ag₂CO₃↓'],'3-0':[1,0,'yellow','Ag⁺ + I⁻ → AgI↓'],
  '1-1':[1,0,'white','Ba²⁺ + SO₄²⁻ → BaSO₄↓'],'2-1':[1,0,'white','Ba²⁺ + CO₃²⁻ → BaCO₃↓'],
  '2-2':[0,1,'','2H⁺ + CO₃²⁻ → H₂O + CO₂↑'],
};
export const qualitative=p=>reactions[`${p.s}-${p.r}`]||[0,0,'',''];
const colours={white:L('ақ тұнба','белый осадок','white precipitate'),paleYellow:L('ақшыл сары тұнба','бледно-жёлтый осадок','pale yellow precipitate'),yellow:L('сары тұнба','жёлтый осадок','yellow precipitate')};
export const phases=options([['Бөлінуге дейін (G₁)','До удвоения ДНК (G₁)','Before DNA copying (G₁)'],['ДНҚ екі еселенген (G₂)','После удвоения ДНК (G₂)','After DNA copying (G₂)'],['Метафаза','Метафаза','Metaphase'],['Анафаза','Анафаза','Anaphase'],['Екі жас жасуша','Две дочерние клетки','Two daughter cells']]);
export const genotypes=['AABB','AaBb','Aabb','aaBb','aabb'];
// Share of gametes carrying the recessive allele of each gene.
const recessive=[[0,0],[.5,.5],[.5,1],[1,.5],[1,1]];
export const flight=p=>{const a=p.a*Math.PI/180,time=2*p.v*Math.sin(a)/g;return {time,range:p.a===90?0:p.v*Math.cos(a)*time,height:(p.v*Math.sin(a))**2/(2*g)};};
export const impact=p=>{const M=p.m1+p.m2,momentum=p.m1*p.v;return p.e?[(p.m1-p.m2)*p.v/M,2*p.m1*p.v/M]:[momentum/M,momentum/M];};

export const moreModels={
  friction:model('friction',[c('f',L('Тарту күші','Сила тяги','Pulling force'),0,40,1,10,'N'),c('m',mass,.5,5,.5,2,'kg'),c('mu',L('Үйкеліс коэффициенті μ','Коэффициент трения μ','Friction coefficient μ'),.1,.8,.1,.3)],
    [out(L('Үйкеліс күші','Сила трения','Friction force'),'N'),out(L('Ең үлкен үйкеліс күші','Наибольшая сила трения','Maximum friction force'),'N'),out(L('Үдеу','Ускорение','Acceleration'),'m/s²')],
    'N = mg; Fmax = μN; Fтр = min(F, Fmax); a = (F − Fmax)/m; g = 9.81 m/s²',
    L('Білеушені көлденең жазықтықпен тартыңыз. Тарту күші шектен аспағанша, үйкеліс оны толық теңестіреді. Тыныштық пен сырғанау коэффициенттері бірдей деп алынған.','Тяните брусок по горизонтальной поверхности. Пока тяга не превышает предел, трение полностью её уравновешивает. Коэффициенты покоя и скольжения приняты равными.','Pull a block along a level surface. Friction balances the pull completely until the limit is exceeded. Static and sliding coefficients are taken as equal.'),
    p=>{const limit=p.mu*p.m*g;return [Math.min(p.f,limit),limit,Math.max(0,p.f-limit)/p.m];}),
  fluidPressure:model('fluid',[c('h',L('Тереңдік','Глубина','Depth'),0,10,.5,2,'m'),c('rho',L('Сұйық тығыздығы','Плотность жидкости','Liquid density'),700,1300,50,1000,'kg/m³')],
    [out(L('Сұйық қысымы','Давление жидкости','Liquid pressure'),'kPa'),out(L('Толық қысым','Полное давление','Total pressure'),'kPa')],
    'p = ρgh; pₜ = p₀ + ρgh; p₀ = 101.3 kPa; g = 9.81 m/s²',
    L('Датчикті сұйыққа батырыңыз. Қысым тереңдік пен тығыздыққа тәуелді, ал ыдыстың еніне тәуелді емес.','Опускайте датчик в жидкость. Давление зависит от глубины и плотности, но не от ширины сосуда.','Lower the sensor into the liquid. Pressure depends on depth and density but not on vessel width.'),
    p=>{const q=p.rho*g*p.h/1000;return [q,101.3+q];}),
  freeFall:model('fall',[c('h',L('Биіктік','Высота','Height'),1,20,1,5,'m'),c('m',mass,.5,5,.5,1,'kg')],
    [out(L('Түсу уақыты','Время падения','Fall time'),'s'),out(L('Жерге жеткендегі жылдамдық','Скорость у земли','Speed at the ground'),'m/s')],
    't = √(2h/g); v = √(2gh); g = 9.81 m/s²',
    L('Дене тыныштықтан түседі, ауа кедергісі ескерілмейді.','Тело падает из состояния покоя, сопротивление воздуха не учитывается.','The body falls from rest without air resistance.'),
    p=>[Math.sqrt(2*p.h/g),Math.sqrt(2*g*p.h)]),
  projectile:model('projectile',[c('a',L('Лақтыру бұрышы','Угол броска','Launch angle'),15,90,5,45,'°'),c('v',L('Бастапқы жылдамдық','Начальная скорость','Launch speed'),2,20,1,10,'m/s')],
    [out(L('Ұшу қашықтығы','Дальность полёта','Range'),'m'),out(L('Ең үлкен биіктік','Наибольшая высота','Maximum height'),'m'),out(L('Ұшу уақыты','Время полёта','Flight time'),'s')],
    'L = v₀²·sin2α/g; H = v₀²·sin²α/(2g); t = 2v₀·sinα/g; g = 9.81 m/s²',
    L('Дене жер деңгейінен лақтырылады және сол деңгейге қайта түседі. Ауа кедергісі ескерілмейді.','Тело брошено с уровня земли и падает на тот же уровень. Сопротивление воздуха не учитывается.','The body is launched from ground level and lands at the same level. Air resistance is omitted.'),
    p=>{const f=flight(p);return [f.range,f.height,f.time];}),
  collision:model('collision',[c('m1',L('1-арбаша массасы','Масса тележки 1','Mass of trolley 1'),.5,4,.5,1,'kg'),c('m2',L('2-арбаша массасы','Масса тележки 2','Mass of trolley 2'),.5,4,.5,1,'kg'),c('v',L('1-арбаша жылдамдығы','Скорость тележки 1','Speed of trolley 1'),1,6,.5,3,'m/s'),pick('e',L('Соқтығысу түрі','Вид столкновения','Collision type'),options([['Серпімсіз (жабысады)','Неупругое (сцепляются)','Inelastic (they stick)'],['Серпімді','Упругое','Elastic']]))],
    [out(L('1-арбашаның соңғы жылдамдығы','Скорость тележки 1 после','Final speed of trolley 1'),'m/s'),out(L('2-арбашаның соңғы жылдамдығы','Скорость тележки 2 после','Final speed of trolley 2'),'m/s'),out(L('Жүйе импульсі','Импульс системы','System momentum'),'kg·m/s'),out(L('Жоғалған кинетикалық энергия','Потеря кинетической энергии','Kinetic energy lost'),'J')],
    'm₁v = m₁u₁ + m₂u₂; ΔEₖ = m₁v²/2 − m₁u₁²/2 − m₂u₂²/2',
    L('Екінші арбаша алдымен тыныштықта тұрады. Үйкеліс жоқ, сондықтан жүйе импульсі сақталады.','Вторая тележка сначала покоится. Трения нет, поэтому импульс системы сохраняется.','Trolley 2 starts at rest. There is no friction, so system momentum is conserved.'),
    p=>{const [a,b]=impact(p);return [a,b,p.m1*a+p.m2*b,Math.max(0,.5*(p.m1*p.v*p.v-p.m1*a*a-p.m2*b*b))].map(x=>Math.abs(x)<1e-12?0:x);}),
  energyTrack:model('energy',[c('h',L('Қазіргі биіктік','Текущая высота','Current height'),0,5,.5,2,'m'),c('h0',L('Бастапқы биіктік','Начальная высота','Starting height'),1,5,.5,4,'m'),c('m',mass,.5,5,.5,1,'kg')],
    [out(L('Кинетикалық энергия','Кинетическая энергия','Kinetic energy'),'J'),out(L('Потенциалдық энергия','Потенциальная энергия','Potential energy'),'J'),out(L('Жылдамдық','Скорость','Speed'),'m/s')],
    'Eₚ = mgh; Eₖ = mg(h₀ − h); v = √(2g(h₀ − h)); g = 9.81 m/s²',
    L('Арбаша h₀ биіктігінен тыныштықтан сырғиды, үйкеліс жоқ. Ол h₀ биіктігінен жоғары көтеріле алмайды.','Тележка съезжает с высоты h₀ из состояния покоя, трения нет. Выше h₀ она подняться не может.','The cart rolls from rest at height h₀ without friction. It cannot rise above h₀.'),
    p=>{const h=Math.min(p.h,p.h0);return [p.m*g*(p.h0-h),p.m*g*h,Math.sqrt(2*g*(p.h0-h))];}),
  metalActivity:model('activity',[pick('a',L('Металл','Металл','Metal'),options(metals),1),pick('s',L('Тұз ерітіндісі','Раствор соли','Salt solution'),options(saltSolutions),3)],
    [out(L('Реакция (1 — жүреді, 0 — жүрмейді)','Реакция (1 — идёт, 0 — не идёт)','Reaction (1 = yes, 0 = no)')),out(L('Белсенділік қатарындағы алшақтық','Разница мест в ряду активности','Distance in the activity series'))],
    'Mg > Zn > Fe > Cu > Ag',
    L('Белсендірек металл белсенділігі төмен металды тұзының ерітіндісінен ығыстырады. Теріс алшақтық металдың белсенділігі төмен екенін білдіреді. Сумен қосымша реакциялар ескерілмейді.','Более активный металл вытесняет менее активный из раствора его соли. Отрицательная разница означает, что металл менее активен. Побочные реакции с водой не учитываются.','A more active metal displaces a less active one from its salt solution. A negative distance means the metal is less active. Side reactions with water are omitted.'),
    p=>[p.s>p.a?1:0,p.s-p.a],{describe:p=>p.s>p.a?L(`${metals[p.a]} бетіне ${metals[p.s]} бөлінеді`,`На поверхности ${metals[p.a]} выделяется ${metals[p.s]}`,`${metals[p.s]} deposits on the ${metals[p.a]} strip`):L('Өзгеріс байқалмайды','Изменений не видно','No visible change')}),
  qualitative:model('tubes',[pick('s',L('Үлгі ерітіндісі','Раствор образца','Sample solution'),options(testSamples)),pick('r',L('Реактив','Реактив','Reagent'),options(testReagents))],
    [out(L('Тұнба (1 — бар, 0 — жоқ)','Осадок (1 — есть, 0 — нет)','Precipitate (1 = yes, 0 = no)')),out(L('Газ (1 — бөлінеді, 0 — жоқ)','Газ (1 — выделяется, 0 — нет)','Gas (1 = yes, 0 = no)'))],
    'Ag⁺ + Cl⁻ → AgCl↓; Ba²⁺ + SO₄²⁻ → BaSO₄↓; 2H⁺ + CO₃²⁻ → H₂O + CO₂↑',
    L('Сұйытылған натрий тұздарының ерітінділеріне реактив тамызылады. Аниондарды тұнба түсі мен газ бойынша ажыратады.','К разбавленным растворам солей натрия добавляют реактив. Анионы различают по цвету осадка и выделению газа.','A reagent is added to dilute sodium salt solutions. Anions are told apart by precipitate colour and gas.'),
    p=>qualitative(p).slice(0,2),{describe:p=>{const [solid,gas,colour,equation]=qualitative(p),what=solid?colours[colour]:gas?L('газ көпіршіктері','пузырьки газа','gas bubbles'):L('өзгеріс жоқ','изменений нет','no change');return L(...['kk','ru','en'].map(l=>what[l]+(equation?' · '+equation:'')));}}),
  mitosis:model('mitosis',[pick('p',L('Жасуша кезеңі','Стадия клетки','Cell stage'),phases.map(x=>x)),c('n',L('Денедегі хромосомалар саны 2n','Число хромосом тела 2n','Body chromosome number 2n'),4,46,2,8)],
    [out(L('Бір жасушадағы хромосомалар','Хромосом в одной клетке','Chromosomes per cell')),out(L('Бір жасушадағы ДНҚ молекулалары','Молекул ДНК в одной клетке','DNA molecules per cell')),out(L('Жасушалар саны','Число клеток','Number of cells'))],
    '2n2c → 2n4c → 4n4c → 2 × (2n2c)',
    L('Хромосоманы центромерасы бойынша санайды. Анафазада хроматидтер ажырап, әрқайсысы жеке хромосома болады.','Хромосомы считают по центромерам. В анафазе хроматиды расходятся, и каждая становится отдельной хромосомой.','Chromosomes are counted by centromeres. In anaphase chromatids separate and each counts as a chromosome.'),
    p=>[p.p===3?2*p.n:p.n,p.p===0||p.p===4?p.n:2*p.n,p.p===4?2:1]),
  dna:model('dna',[c('a',L('Аденин үлесі','Доля аденина','Share of adenine'),10,40,5,30,'%'),c('n',L('Жұптар саны','Число пар нуклеотидов','Number of base pairs'),20,200,20,100)],
    [out(L('Гуанин үлесі','Доля гуанина','Share of guanine'),'%'),out(L('Аденин нуклеотидтері','Нуклеотидов с аденином','Adenine nucleotides')),out(L('Сутектік байланыстар','Водородных связей','Hydrogen bonds'))],
    'A = T; G = C; A% + G% = 50%; H = 2·(A–T) + 3·(G–C)',
    L('Екі тізбекті ДНҚ. А–Т жұбын 2, Г–Ц жұбын 3 сутектік байланыс ұстайды.','Двухцепочечная ДНК. Пару А–Т удерживают 2 водородные связи, пару Г–Ц — 3.','Double-stranded DNA. An A–T pair is held by 2 hydrogen bonds and a G–C pair by 3.'),
    p=>{const at=2*p.n*p.a/100,gc=p.n-at;return [50-p.a,at,2*at+3*gc].map(x=>Number(x.toFixed(6)));}),
  dihybrid:model('dihybrid',[pick('f',L('Бірінші ата-ана','Первый родитель','First parent'),options(genotypes),1),pick('m',L('Екінші ата-ана','Второй родитель','Second parent'),options(genotypes),1)],
    [out(L('A_B_ фенотипі','Фенотип A_B_','Phenotype A_B_'),'%'),out(L('A_bb фенотипі','Фенотип A_bb','Phenotype A_bb'),'%'),out(L('aaB_ фенотипі','Фенотип aaB_','Phenotype aaB_'),'%'),out(L('aabb фенотипі','Фенотип aabb','Phenotype aabb'),'%')],
    'P(A_) = 1 − P(a)₁·P(a)₂; P(A_B_) = P(A_)·P(B_)',
    L('Екі ген әртүрлі хромосомаларда орналасып, тәуелсіз тұқым қуалайды. Доминанттылық толық.','Два гена лежат в разных хромосомах и наследуются независимо. Доминирование полное.','The two genes are on different chromosomes and assort independently. Dominance is complete.'),
    p=>{const a=recessive[p.f][0]*recessive[p.m][0],b=recessive[p.f][1]*recessive[p.m][1];return [(1-a)*(1-b),(1-a)*b,a*(1-b),a*b].map(x=>100*x);}),
};
