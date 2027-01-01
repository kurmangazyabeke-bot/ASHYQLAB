import { format } from './scene.js';
import { unitText } from './i18n.js';
const labels={completed:['Орындалды','Выполнено','Executed'],total:['Барлығы','Всего','Total'],row:['Қатар','Ряд','Row'],column:['Баған','Столбец','Column'],linearCount:['Сызықтық тексеру','Линейных проверок','Linear probes'],binaryCount:['Бинарлық тексеру','Бинарных проверок','Binary probes'],target:['Нысана индексі','Индекс цели','Target index'],lo:['Төменгі индекс','Нижний индекс','Lower index'],hi:['Жоғарғы индекс','Верхний индекс','Upper index'],mid:['Орта индекс','Средний индекс','Midpoint'],receivedMB:['Қабылданды, MB','Принято, MB','Received, MB'],totalMB:['Файл, MB','Файл, MB','File, MB'],progress:['Үлес','Доля','Fraction'],body:['Ішкі командалар','Команд тела цикла','Loop-body commands'],commands:['Барлық командалар','Всех команд','All commands'],comparisons:['Салыстыру','Сравнений','Comparisons'],swaps:['Алмастыру','Обменов','Swaps'],width:['Ені, px','Ширина, px','Width, px'],height:['Биіктігі, px','Высота, px','Height, px'],pixels:['Пиксель саны','Пикселей','Pixels'],colors:['Түстер','Цветов','Colors']};
Object.assign(labels,{
 initialLength:['Бастапқы ұзындық, cm','Начальная длина, cm','Initial length, cm'],finalLength:['Соңғы ұзындық, cm','Конечная длина, cm','Final length, cm'],force:['Күш, N','Сила, N','Force, N'],
 cycles:['Толық тербелістер','Полных колебаний','Full cycles'],elapsed:['Уақыт, s','Время, s','Elapsed, s'],length:['Ұзындық, m','Длина, m','Length, m'],
 imageLength:['Кескін ені, mm','Ширина изображения, mm','Image width, mm'],magnification:['Үлкейту, ×','Увеличение, ×','Magnification, ×'],
 initialVolume:['Бастапқы көлем, mL','Начальный объём, mL','Initial volume, mL'],finalVolume:['Соңғы көлем, mL','Конечный объём, mL','Final volume, mL'],titrantConcentration:['NaOH, mol/L','NaOH, mol/L','NaOH, mol/L'],acidVolume:['Қышқыл, mL','Проба кислоты, mL','Acid sample, mL'],ph:['pH','pH','pH'],
 estimate:['Есептік баға','Оценка по измерению','Measurement estimate'],tolerance:['Рұқсат етілген ауытқу','Допуск проверки','Check tolerance'],counterMass:['Оң жүк, g','Правый груз, g','Right load, g']
});
Object.assign(labels,{
 protons:['Протондар','Протоны','Protons'],neutrons:['Нейтрондар','Нейтроны','Neutrons'],
 shellK:['K қабаты','Оболочка K','K shell'],shellL:['L қабаты','Оболочка L','L shell'],shellM:['M қабаты','Оболочка M','M shell'],shellN:['N қабаты','Оболочка N','N shell'],
 water:['H₂O, mol','H₂O, mol','H₂O, mol'],hydrogenLeft:['Қалған H₂, mol','Остаток H₂, mol','H₂ left, mol'],oxygenLeft:['Қалған O₂, mol','Остаток O₂, mol','O₂ left, mol'],
 waterParticles:['H₂O бөлшектері','Частицы H₂O','H₂O particles'],hydrogenParticles:['Қалған H₂ бөлшектері','Остаток частиц H₂','H₂ particles left'],oxygenParticles:['Қалған O₂ бөлшектері','Остаток частиц O₂','O₂ particles left'],
 soluteMass:['Еріген зат, g','Растворённое вещество, g','Solute, g'],waterMass:['Су, g','Вода, g','Water, g'],solutionMass:['Ерітінді, g','Раствор, g','Solution, g'],
 initialMark:['Бастапқы белгі, mL','Начальная отметка, mL','Initial mark, mL'],finalMark:['Соңғы белгі, mL','Конечная отметка, mL','Final mark, mL'],density:['Тығыздық, g/cm³','Плотность, g/cm³','Density, g/cm³'],
 acidInitial:['Бастапқы C, mol/L','Исходная C, mol/L','Initial C, mol/L'],dilution:['Сұйылту еселігі','Кратность разбавления','Dilution factor'],
 rateConstant:['k, s⁻¹','k, s⁻¹','k, s⁻¹'],remainingShare:['Қалған үлес, %','Оставшаяся доля, %','Remaining share, %'],logFraction:['ln(C/C₀)','ln(C/C₀)','ln(C/C₀)'],invTemperature:['1/T, K⁻¹','1/T, K⁻¹','1/T, K⁻¹'],logRate:['ln(k / 1 s⁻¹)','ln(k / 1 s⁻¹)','ln(k / 1 s⁻¹)'],
 productShare:['B үлесі, %','Доля B, %','Share of B, %'],forwardRate:['Тура жылдамдық, mol/(L·s)','Прямая скорость, mol/(L·s)','Forward rate, mol/(L·s)'],reverseRate:['Кері жылдамдық, mol/(L·s)','Обратная скорость, mol/(L·s)','Reverse rate, mol/(L·s)'],
 electrolysisTime:['Электролиз уақыты, s','Время электролиза, s','Electrolysis time, s'],charge:['Заряд, C','Заряд, C','Charge, C'],copper:['Мыс, g','Медь, g','Copper, g'],
 pressureVolume:['pV, J','pV, J','pV, J'],fixedPressure:['Тұрақты қысым, kPa','Фиксированное давление, kPa','Fixed pressure, kPa']
});
labels.deliveredVolume=['Берілген көлем, mL','Добавленный объём, mL','Delivered volume, mL'];
labels.targetFraction=['Мақсатты үлес, %','Целевая доля, %','Target fraction, %'];
labels.fractionError=['Ауытқу, п. т.','Отклонение, п. п.','Difference, pp'];
export function observationText(observation={},lang='kk'){
  return Object.entries(observation).filter(([key,value])=>key!=='done'&&typeof value==='number').map(([key,value])=>(labels[key]?.[['kk','ru','en'].indexOf(lang)]||key).replace(/, ([^,а-яё]+)$/i,(_,unit)=>', '+unitText(unit,lang))+': '+format(value)).join(' · ');
}
