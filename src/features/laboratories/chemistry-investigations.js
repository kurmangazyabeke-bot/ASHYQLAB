import { tr } from './i18n.js';

export const titrationDoseSteps=lab=>lab.id==='chemistry-11-5'?[1,.5,.1]:[1,.1];

const trials = {
  '7-1': [{m:8,w:90},{m:10,w:90},{m:12,w:90}],
  '7-2': [{z:4,n:6},{z:6,n:6},{z:8,n:8}],
  '7-3': [{h:2,o:1},{h:4,o:2},{h:5,o:3}],
  '8-1': [{z:8,n:8},{z:8,n:9},{z:8,n:10}],
  '8-2': [{h:3,o:2},{h:4,o:2},{h:6,o:2}],
  '8-4': [{m:10,w:90},{m:20,w:180},{m:30,w:270}],
  '9-1': [{e:-2,d:1},{e:-2,d:5},{e:-2,d:20}],
  '9-2': [{v:24.9,a:.1},{v:25,a:.1},{v:25.1,a:.1}],
  '9-3': [{i:0,t:600,side:1},{i:1,t:600,side:1},{i:1,t:600,side:0}],
  '10-3': [{t:300,n:.2},{t:300,n:.5},{t:300,n:1}],
  '11-1': [{v:37.4,a:.15},{v:37.5,a:.15},{v:37.6,a:.15}],
  '11-3': [{i:1,t:1200},{i:2,t:600},{i:4,t:300}],
  '11-6': [{t:400,v:10,n:.6},{t:300,v:10,n:.8},{t:200,v:10,n:1.2}]
};
const prompts = {
 '7-1': tr('Тұз бен суды бөлек өлшеп, ерітіндінің жалпы массасы мен тұз үлесін салыстырыңыз.','Взвесьте соль и воду по отдельности. Сопоставьте массу раствора и долю соли.','Weigh the salt and water separately. Compare the solution mass and salt fraction.'),
 '7-2': tr('Ядрода протондар мен нейтрондарды санаңыз. Бейтарап атомдағы электрон саны неге тең?','Посчитайте протоны и нейтроны в ядре. Чему равно число электронов нейтрального атома?','Count protons and neutrons in the nucleus. What determines the electron count of a neutral atom?'),
 '7-3': tr('H₂ мен O₂ бөлшектерінің қайта топтасуын бақылап, өнім мен қалдықтағы атомдарды санаңыз.','Проследите перегруппировку H₂ и O₂. Проверьте число атомов в продукте и остатках.','Follow the rearrangement of H₂ and O₂. Check the atom counts in product and leftovers.'),
 '7-5': tr('¹²C, ¹³C және ¹⁴C карточкаларын таңдаңыз. ¹⁴C радиоактивті. Бұл тәжірибе ядроның құрамын көрсетеді.','Выберите на стенде карточки ¹²C, ¹³C и ¹⁴C. ¹⁴C радиоактивен. В этом опыте сравнивается состав ядер.','Select the cards for ¹²C, ¹³C and ¹⁴C. Carbon-14 is radioactive. This investigation compares the nuclei.'),
 '8-1': tr('Оттектің протон саны 8. Тек нейтрондарды өзгертіп, ядроны ¹⁶O үлгісімен салыстырыңыз.','Сохраняйте восемь протонов и меняйте число нейтронов. Сравните ядра с образцом ¹⁶O.','Keep eight protons and vary the number of neutrons. Compare the nuclei with the ¹⁶O reference.'),
 '8-2': tr('Реакцияны іске қоспай тұрып, қай реагент артық қалатынын болжаңыз. 2:1 қатынасын да тексеріңіз.','Перед запуском предскажите, какой реагент останется. Проверьте и точное соотношение 2:1.','Predict the excess reagent before running the model. Also test the exact 2:1 ratio.'),
 '8-3': tr('Су массасын бекітіңіз. Тұз массасын өзгертіп, үлесті ерітіндінің толық массасы бойынша есептеңіз.','Зафиксируйте массу воды. Меняйте массу соли и вычисляйте долю от полной массы раствора.','Hold water mass fixed. Vary the salt mass and calculate its fraction of the full solution mass.'),
 '9-1': tr('Бастапқы концентрацияны бекітіп, үш сұйылту еселігінде pH өлшеңіз.','При одной исходной концентрации сравните pH для трёх кратностей разбавления.','Compare pH at three dilution factors with the same starting concentration.'),
 '9-2': tr('pH мәнін эквиваленттік көлемге дейін, дәл сол нүктеде және одан кейін салыстырыңыз.','Сравните pH до точки эквивалентности, в самой точке и после неё.','Compare pH before, at and after equivalence.'),
 '9-3': tr('Токты қосып, катодты ауыстырыңыз. Бірдей уақытта мыс қай электродқа қонады? Ток нөл болғанда не өзгереді?','Включите ток и поменяйте сторону катода. Где появляется медь? Сравните с опытом при нулевом токе.','Turn on the current and swap the cathode side. Where does copper appear? Compare with the zero-current trial.'),
 '10-1': tr('Бастапқы концентрация бірдей. Үш температурада бірдей уақыттағы C(t) мәндерін салыстырыңыз.','Сохраните одну начальную концентрацию. Сравните C(t) в один и тот же момент при трёх температурах.','Keep the same initial concentration. Compare C(t) at the same elapsed time for three temperatures.'),
 '10-2': tr('Бастапқы күйде тек A бар. A ⇌ B үшін екі жылдамдықтың теңесуін және [A]+[B] сақталуын бақылаңыз.','В начале в системе есть только A. Проследите, как скорости A ⇌ B сближаются, а сумма [A]+[B] сохраняется.','Start with A only. Observe the approach of the forward and reverse rates and the conservation of [A]+[B].'),
 '10-3': tr('300 K және 100 кПа кезінде газ мөлшерін өзгертіңіз. V және V/n мәндерін салыстырыңыз.','При 300 K и 100 кПа меняйте количество газа. Сравните V и V/n.','At 300 K and 100 kPa, vary the amount of gas. Compare V and V/n.'),
 '11-1': tr('Бюретканың екі көрсеткішін жазыңыз. Титрант көлемінен белгісіз қышқыл концентрациясын есептеңіз.','Снимите два отсчёта бюретки. По разности объёмов рассчитайте концентрацию неизвестной кислоты.','Take two burette readings. Calculate the unknown acid concentration from the difference.'),
 '11-2': tr('Үш температурада ln(C/C₀) графигінің көлбеулігінен k табыңыз. ln k пен 1/T арасындағы байланысты тексеріңіз.','По наклону ln(C/C₀) найдите k для трёх температур. Проверьте зависимость ln k от 1/T.','Find k from the slope of ln(C/C₀) at three temperatures. Test the relation between ln k and 1/T.'),
 '11-3': tr('Ток пен уақыттың әртүрлі жұптарын таңдаңыз, бірақ I·t мәнін сақтаңыз. Соңғы мыс массаларын салыстырыңыз.','Выберите разные пары тока и времени с одинаковым I·t. Сравните итоговые массы меди.','Choose different current–time pairs with the same I·t. Compare the final copper masses.'),
 '11-6': tr('Газ көлемін және nT көбейтіндісін сақтаңыз. n әртүрлі болғанда pV мен U мәндерін салыстырыңыз.','Сохраняйте объём газа и произведение nT. Сравните pV и U для разных количеств вещества.','Hold volume and the product nT fixed. Compare pV and U for different amounts of gas.')
};
const namesByTopic={
 '7-3':['2 H₂ + 1 O₂','4 H₂ + 2 O₂','5 H₂ + 3 O₂'],
 '8-1':['¹⁶O','¹⁷O','¹⁸O'],
 '8-2':['3 : 2','4 : 2','6 : 2'],
 '8-4':['10 g + 90 g','20 g + 180 g','30 g + 270 g'],
 '9-1':['×1','×5','×20'],
 '9-2':['24.9 mL','25 mL','25.1 mL'],
 '9-3':['I = 0','− →','← −'],
 '10-3':['0.2 mol','0.5 mol','1 mol'],
 '11-1':['37.4 mL','37.5 mL','37.6 mL'],
 '11-3':['1 A × 1200 s','2 A × 600 s','4 A × 300 s'],
 '11-6':['0.6 mol · 400 K','0.8 mol · 300 K','1.2 mol · 200 K']
};
const initial = {'9-2':{v:25,a:.1},'11-1':{v:37.5,a:.15},'11-3':{i:2,t:600},'11-6':{t:300,v:10,n:.8}};
const labels = [tr('Тәжірибе 1','Опыт 1','Trial 1'),tr('Тәжірибе 2','Опыт 2','Trial 2'),tr('Тәжірибе 3','Опыт 3','Trial 3')];
export function specializeChemistry(lab){
  if(lab.subject!=='chemistry')return;
  const id=lab.id.slice('chemistry-'.length);
  if(initial[id])lab.initial=initial[id];
  if(prompts[id])lab.investigation=prompts[id];
  if(trials[id])lab.presets=trials[id].map((parameters,i)=>{
    const name=namesByTopic[id]?.[i];
    return {name:name?tr(name,name,name):labels[i],parameters};
  });
}
