import { format } from './scene.js';
const labels={completed:['Орындалды','Выполнено','Executed'],total:['Барлығы','Всего','Total'],row:['Қатар','Ряд','Row'],column:['Баған','Столбец','Column'],linearCount:['Сызықтық тексеру','Линейных проверок','Linear probes'],binaryCount:['Бинарлық тексеру','Бинарных проверок','Binary probes'],target:['Нысана индексі','Индекс цели','Target index'],lo:['Төменгі индекс','Нижний индекс','Lower index'],hi:['Жоғарғы индекс','Верхний индекс','Upper index'],mid:['Орта индекс','Средний индекс','Midpoint'],receivedMB:['Қабылданды, MB','Принято, MB','Received, MB'],totalMB:['Файл, MB','Файл, MB','File, MB'],progress:['Үлес','Доля','Fraction'],body:['Ішкі командалар','Команд тела цикла','Loop-body commands'],commands:['Барлық командалар','Всех команд','All commands'],comparisons:['Салыстыру','Сравнений','Comparisons'],swaps:['Алмастыру','Обменов','Swaps'],width:['Ені, px','Ширина, px','Width, px'],height:['Биіктігі, px','Высота, px','Height, px'],pixels:['Пиксель саны','Пикселей','Pixels'],colors:['Түстер','Цветов','Colors']};
Object.assign(labels,{
 initialLength:['Бастапқы ұзындық, cm','Начальная длина, cm','Initial length, cm'],finalLength:['Соңғы ұзындық, cm','Конечная длина, cm','Final length, cm'],force:['Күш, N','Сила, N','Force, N'],
 cycles:['Толық тербелістер','Полных колебаний','Full cycles'],elapsed:['Уақыт, s','Время, s','Elapsed, s'],length:['Ұзындық, m','Длина, m','Length, m'],
 imageLength:['Кескін ені, mm','Ширина изображения, mm','Image width, mm'],magnification:['Үлкейту, ×','Увеличение, ×','Magnification, ×'],
 initialVolume:['Бастапқы көлем, mL','Начальный объём, mL','Initial volume, mL'],finalVolume:['Соңғы көлем, mL','Конечный объём, mL','Final volume, mL'],titrantConcentration:['NaOH, mol/L','NaOH, mol/L','NaOH, mol/L'],acidVolume:['Қышқыл, mL','Проба кислоты, mL','Acid sample, mL'],ph:['pH','pH','pH'],
 estimate:['Есептік баға','Оценка по измерению','Measurement estimate'],tolerance:['Рұқсат етілген ауытқу','Допуск проверки','Check tolerance'],counterMass:['Оң жүк, g','Правый груз, g','Right load, g']
});
export function observationText(observation={},lang='kk'){
  return Object.entries(observation).filter(([key,value])=>key!=='done'&&typeof value==='number').map(([key,value])=>(labels[key]?.[['kk','ru','en'].indexOf(lang)]||key)+': '+format(value)).join(' · ');
}
