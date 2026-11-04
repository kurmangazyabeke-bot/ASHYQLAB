// Dates describe the mapped settlement phase, not a claim that the landscape was uninhabited before it.
const t=(kk,ru,en)=>({kk,ru,en}),name=(from,kk,ru=kk,en=ru)=>({from,name:t(kk,ru,en)});
const town=(id,lon,lat,from,to,kind,names,source,approximate=false)=>({id,lon,lat,from,to,kind,names,source,approximate});
export const settlementSources={
 astana:['История Астаны · GOV.KZ','https://www.gov.kz/org/zhetysu-finance/press/news/details/805250'],
 almaty:['Алматы · E-history','https://e-history.kz/ru/map/view/46'],
 taraz:['Тараз · E-history','https://e-history.kz/en/map/view/17'],
 turkestan:['Туркестан · Институт археологии','https://archaeology.kz/ru/heritages/251-turkistan-kieli-qalasy'],
 otrar:['Отрар · Институт археологии','https://archaeology.kz/ru/heritages/244-otyrar-zhane-otyrar-alqaby'],
 sauran:['Сауран · Археологическое исследование','https://archeo.kz/media/library/libraryemployer/NDM6OZ3VKVAUDEP4HFU2FS76CY.pdf'],
 sygnaq:['Сыгнак · Институт археологии','https://archaeology.kz/ru/heritages/171-syganaq-qalasy'],
 semey:['Семей · E-history','https://e-history.kz/ru/calendar/show/27224'],
 pavlodar:['История Павлодара · Акимат','https://www.gov.kz/org/pavlodar?lang=ru'],
 atyrau:['История Атырау · KASE','https://kase.kz/ru/information/news/show/97662/'],
 aktau:['История Актау · Акимат','https://gov.kz/org/akimat-goroda-aktau?lang=ru'],
 qaragandy:['История Караганды · Краеведческий музей','https://www.gov.kz/memleket/entities/karaganda/press/news/details/702293?lang=ru'],
 qyzylorda:['История Кызылорды','https://qorda.kz/ru/aboutus/2-istorija-goroda.html'],
 tanbaly:['Танбалы · ЮНЕСКО','https://whc.unesco.org/en/list/1145/'],
 issyk:['Иссык · E-history','https://e-history.kz/ru/kazakhstanika/show/10244'],
 orenburg:['Оренбург · E-history','https://e-history.kz/ru/calendar/show/26928'],
 oral:['История Уральска · Акимат','https://www.gov.kz/org/uralsk?lang=ru'],
 kostanay:['История Костаная · Акимат','https://www.gov.kz/org/kostanai-kalasy-akimat/press/article/details/215731?lang=ru'],
 oskemen:['История Усть-Каменогорска · GOV.KZ','https://ekr.invest.gov.kz/ru/about/info/'],
 petropavl:['История Петропавловска · E-history','https://e-history.kz/ru/seo-materials/show/29886'],
 kokshetau:['История Кокшетау · Акимат','https://www.gov.kz/org/aqmola-kokshetau/press/article/details/13519?directionId=4052']
};
export const settlements=[
 town('tanbaly-site',75.535,43.803,-1500,1900,'site',[name(-1500,'Таңбалы · жартас өнері','Танбалы · наскальное искусство','Tanbaly · rock art')],'tanbaly',true),
 town('issyk-site',77.49,43.36,-500,-301,'site',[name(-500,'Есік · сақ қорғаны','Иссык · сакский курган','Issyk · Saka burial')],'issyk',true),
 town('otrar',68.304,42.852,200,1750,'ancient',[name(200,'Отырар / Фараб','Отрар / Фараб','Otrar / Farab')],'otrar',true),
 town('taraz-ancient',71.37,42.90,568,1350,'ancient',[name(568,'Тараз','Тараз','Taraz')],'taraz',true),
 town('turkestan',68.271,43.298,1100,2026,'ancient',[name(1100,'Ясы','Ясы','Yasi'),name(1600,'Түркістан','Туркестан','Turkestan')],'turkestan',true),
 town('sauran',67.77,43.515,1200,1750,'ancient',[name(1200,'Сауран','Сауран','Sauran')],'sauran',true),
 town('sygnaq',66.98,44.16,900,1700,'ancient',[name(900,'Сығанақ','Сыгнак','Sygnak')],'sygnaq',true),
 town('astana',71.43,51.13,1830,2026,'town',[name(1830,'Ақмола бекінісі','Акмолинское укрепление','Akmola fort'),name(1832,'Ақмола','Акмолинск','Akmolinsk'),name(1961,'Целиноград','Целиноград','Tselinograd'),name(1992,'Ақмола','Акмола','Akmola'),name(1998,'Астана','Астана','Astana'),name(2019,'Нұр-Сұлтан','Нур-Султан','Nur-Sultan'),name(2022,'Астана','Астана','Astana')],'astana'),
 town('almaty',76.95,43.25,1854,2026,'town',[name(1854,'Верный','Верный','Verny'),name(1921,'Алматы','Алма-Ата','Alma-Ata'),name(1993,'Алматы','Алматы','Almaty')],'almaty'),
 town('taraz',71.37,42.90,1856,2026,'town',[name(1856,'Әулие-Ата','Аулие-Ата','Aulie-Ata'),name(1936,'Мирзоян','Мирзоян','Mirzoyan'),name(1938,'Жамбыл','Джамбул','Dzhambul'),name(1993,'Жамбыл','Жамбыл','Zhambyl'),name(1997,'Тараз','Тараз','Taraz')],'taraz'),
 town('semey',80.25,50.41,1718,2026,'town',[name(1718,'Семей бекінісі','Семипалатинская крепость','Semipalatinsk fort'),name(1782,'Семей','Семипалатинск','Semipalatinsk'),name(2007,'Семей','Семей','Semey')],'semey'),
 town('pavlodar',76.97,52.29,1720,2026,'town',[name(1720,'Коряков форпосты','Коряковский форпост','Koryakov outpost'),name(1861,'Павлодар','Павлодар','Pavlodar')],'pavlodar'),
 town('atyrau',51.92,47.10,1640,2026,'town',[name(1640,'Гурьев','Гурьев','Guryev'),name(1992,'Атырау','Атырау','Atyrau')],'atyrau'),
 town('qyzylorda',65.50,44.85,1818,2026,'town',[name(1818,'Ақмешіт','Ак-Мечеть','Ak-Mechet'),name(1853,'Перовск','Перовск','Perovsk'),name(1922,'Ақмешіт','Ак-Мечеть','Ak-Mechet'),name(1925,'Қызылорда','Кзыл-Орда','Kzyl-Orda'),name(1997,'Қызылорда','Кызылорда','Kyzylorda')],'qyzylorda'),
 town('qaragandy',73.10,49.80,1931,2026,'town',[name(1931,'Қарағанды кенті','Посёлок Караганда','Karaganda settlement'),name(1934,'Қарағанды','Караганда','Karaganda')],'qaragandy'),
 town('aktau',51.17,43.65,1959,2026,'town',[name(1959,'Ақтау кенті','Посёлок Актау','Aktau settlement'),name(1963,'Ақтау','Актау','Aktau'),name(1964,'Шевченко','Шевченко','Shevchenko'),name(1991,'Ақтау','Актау','Aktau')],'aktau'),
 town('orenburg',55.10,51.77,1743,2026,'town',[name(1743,'Орынбор','Оренбург','Orenburg')],'orenburg'),
 town('oral',51.37,51.23,1613,2026,'town',[name(1613,'Жайық қалашығы','Яицкий городок','Yaitsk'),name(1775,'Орал','Уральск','Uralsk')],'oral'),
 town('kostanay',63.62,53.21,1879,2026,'town',[name(1879,'Қостанай','Кустанай','Kustanay'),name(1997,'Қостанай','Костанай','Kostanay')],'kostanay'),
 town('oskemen',82.61,49.95,1720,2026,'town',[name(1720,'Өскемен','Усть-Каменогорск','Ust-Kamenogorsk')],'oskemen'),
 town('petropavl',69.14,54.87,1752,2026,'town',[name(1752,'Петропавл','Петропавловск','Petropavlovsk')],'petropavl'),
 town('kokshetau',69.39,53.28,1824,2026,'town',[name(1824,'Көкшетау','Кокчетав','Kokchetav'),name(1993,'Көкшетау','Кокшетау','Kokshetau')],'kokshetau')
];
export function capitalFor(year){if(year>=1997)return 'astana';if(year>=1929)return 'almaty';if(year>=1925)return 'qyzylorda';if(year>=1920)return 'orenburg';if(year>=1600&&year<=1730)return 'turkestan';return null;}
export function settlementsAt(year){return settlements.filter(s=>year>=s.from&&year<=s.to).map(s=>({...s,currentName:s.names.findLast(n=>n.from<=year).name,capital:s.id===capitalFor(year)}));}
export function changesBetween(from,to){const before=settlementsAt(from),after=settlementsAt(to);return {appeared:after.filter(s=>!before.some(b=>b.id===s.id)),disappeared:before.filter(s=>!after.some(a=>a.id===s.id)),renamed:after.filter(s=>{const b=before.find(b=>b.id===s.id);return b&&b.currentName.ru!==s.currentName.ru;})};}
export const settlementMilestones=[...new Set(settlements.flatMap(s=>[s.from,...s.names.map(n=>n.from),...(s.to<2026?[s.to+1]:[])]))].sort((a,b)=>a-b);
