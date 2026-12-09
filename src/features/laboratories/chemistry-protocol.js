import { tr } from './i18n.js';

export const isWeighingLab = lab => lab.id==='chemistry-7-1';
export const weighingActive = (lab,state) => isWeighingLab(lab)&&state?.executionMode==='manual';
export function weighingState(raw={}){
  return {
    tared:raw.tared===true,
    solute:Number.isFinite(raw.solute)?raw.solute:null,
    water:Number.isFinite(raw.water)?raw.water:null
  };
}
export const weighed = (p,w) => w?.tared&&w.solute===p.m&&w.water===p.w;
export const mixingTime = 3;

export const weighingCopy={
  title:tr('Ерітінді дайындау','Подготовка раствора','Prepare the solution'),
  tare:tr('Таразыны нөлдеу','Тарировать весы','Tare the balances'),
  solute:tr('Тұзды өлшеу','Взвесить соль','Weigh salt'),
  water:tr('Суды өлшеу','Взвесить воду','Weigh water'),
  start:tr('Екі таразыны нөлдеңіз. Тұз бен суды өлшеп, тәжірибені іске қосыңыз.','Обнулите весы. Снимите массу соли и воды, затем запустите смешивание.','Tare both balances. Weigh the salt and water, then start mixing.'),
  ready:tr('Екі масса өлшенді. Араластыруды бастаңыз.','Обе массы сняты. Можно начать смешивание.','Both masses are recorded. Start mixing.'),
  wait:tr('Алдымен араластыруды аяқтаңыз.','Дождитесь окончания смешивания.','Wait for mixing to finish.'),
  saturation:tr('Бұл қоспа модельдегі NaCl ерігіштік шегінен асады. Су қосыңыз немесе тұзды азайтыңыз.','Смесь превышает предел растворимости NaCl в модели. Добавьте воды или уменьшите массу соли.','The mixture exceeds the model’s NaCl solubility limit. Add water or use less salt.'),
  finished:tr('Ерітінді дайын. Нәтижені журналға жазыңыз.','Раствор готов. Запишите измерение в журнал.','The solution is ready. Record the measurement.')
};

// The bench assumes 25 °C, where NaCl solubility is approximately 36 g per 100 g water.
export const solubleSalt = p => p.m<=.36*p.w;
export function weighingInstruction(lab,state,{record=false}={}){
  if(!weighingActive(lab,state))return null;
  if(!solubleSalt(state.parameters))return weighingCopy.saturation;
  if(!weighed(state.parameters,state.weighing))return weighingCopy.start;
  return record&&state.time<mixingTime?weighingCopy.wait:null;
}

const controlLocks={
  'chemistry-7-4':{m:10},
  'chemistry-7-5':{z:6},
  'chemistry-8-5':{h:4},
  'chemistry-8-6':{n:10},
  'chemistry-9-5':{e:-2},
  'chemistry-9-6':{i:1.5},
  'chemistry-10-1':{c:1},
  'chemistry-10-5':{t:300},
  'chemistry-10-6':{t:300,n:.5},
  'chemistry-11-4':{k:3},
  'chemistry-11-6':{v:10}
};
export const fixedChemistryControls = (lab,state) => state?.executionMode==='manual'?controlLocks[lab.id]||{}:{};

export const serialDilutionLab=lab=>lab.id==='chemistry-9-5';
export const serialDilutionActive=(lab,state)=>serialDilutionLab(lab)&&state?.executionMode==='manual';
export const dilutionFactors=[1,10,100];
export const mixtureTargets=[10,20,25];
export const dilutionCopy={
  title:tr('Бірізді сұйылту','Последовательное разбавление','Serial dilution'),
  transfer:tr('Аликвотаны келесі колбаға ауыстыру','Перенести аликвоту в следующую колбу','Transfer aliquot to the next flask'),
  first:tr('Бастапқы колбаға оралу','Вернуться к исходной колбе','Return to the stock flask'),
  read:tr('pH өлшеу','Снять показание pH','Read pH')
};
