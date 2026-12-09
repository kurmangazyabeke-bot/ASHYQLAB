import { text, tr } from './i18n.js';
import { esc } from './ui.js';

const number=(label,answer,tolerance=.0001)=>({label,answer,tolerance});
const choice=(label,options,answer)=>({label,options,answer});
const panels={
  'chemistry-7-2':[
    number(tr('Массалық сан A','Массовое число A','Mass number A'),p=>p.z+p.n),
    number(tr('Электрон саны','Число электронов','Electron count'),p=>p.z)
  ],
  'chemistry-7-6':[
    choice(tr('Қай үлгі өлшемге сәйкес?','Какой образец соответствует измерению?','Which sample matches the measurement?'),[
      tr('1,0 г/см³','1,0 г/см³','1.0 g/cm³'),tr('2,7 г/см³','2,7 г/см³','2.7 g/cm³'),tr('7,8 г/см³','7,8 г/см³','7.8 g/cm³'),
      tr('Ешқайсысы','Ни один','None')
    ],p=>{const index=[1,2.7,7.8].findIndex(value=>Math.abs(p.m/p.v-value)<.025);return index<0?3:index;})
  ],
  'chemistry-8-2':[
    choice(tr('Қай реагент артық қалады?','Какой реагент останется в избытке?','Which reactant will be left over?'),[
      tr('H₂','H₂','H₂'),tr('O₂','O₂','O₂'),tr('Қалдық жоқ','Без избытка','Neither')
    ],p=>p.h>2*p.o?0:p.h<2*p.o?1:2)
  ],
  'chemistry-8-3':[
    choice(tr('Үлесті есептегенде неге бөлеміз?','На что делим массу соли?','Which mass is the denominator?'),[
      tr('Су массасы','Масса воды','Water mass'),
      tr('Ерітіндінің толық массасы','Полная масса раствора','Total solution mass'),
      tr('Тұз массасы','Масса соли','Salt mass')
    ],()=>1),
    number(tr('Массалық үлес, %','Массовая доля, %','Mass fraction, %'),p=>100*p.m/(p.m+p.w),.1)
  ]
};

export function chemistryCheckMarkup(lab,lang){
  const fields=panels[lab.id];
  if(!fields)return '';
  return `<form id="chemistry-check" class="practical-panel">
    <h3>${text(tr('Өлшемді тексеру','Проверка по опыту','Check your reasoning'),lang)}</h3>
    <div class="practical-fields">
      ${fields.map(({label,options},i)=>`<label>${esc(text(label,lang))}${options
        ?`<select name="check-${i}" required><option value="">—</option>${options.map((option,index)=>`<option value="${index}">${esc(text(option,lang))}</option>`).join('')}</select>`
        :`<input type="number" name="check-${i}" step="any" required>`}</label>`).join('')}
    </div>
    <div class="practical-actions"><button type="submit">${text(tr('Жауапты тексеру','Проверить ответ','Check answer'),lang)}</button></div>
    <p class="feedback" id="chemistry-check-result" role="status"></p>
  </form>`;
}

export function checkChemistryAnswer(lab,parameters,form,lang){
  const input=new FormData(form);
  const passed=panels[lab.id].every(({answer,tolerance=0},i)=>{
    const entry=input.get('check-'+i);
    return entry!==''&&Number.isFinite(Number(entry))&&Math.abs(Number(entry)-answer(parameters))<=tolerance;
  });
  const feedback=passed
    ?tr('Жауап осы шарттарға сәйкес келеді.','Ответ соответствует выбранным условиям.','Your answer matches these conditions.')
    :lab.id==='chemistry-8-3'
      ?tr('Тұз массасын су мен тұздың қосындысына бөліңіз.','Разделите массу соли на сумму масс воды и соли.','Divide salt mass by the sum of water and salt masses.')
      :tr('Аспап көрсеткіштері мен таңдалған шарттарды қайта тексеріңіз.','Сверьте показания приборов с выбранными условиями.','Check the instrument readings against your selected conditions.');
  const result=form.querySelector('#chemistry-check-result');
  result.textContent=text(feedback,lang);
  result.className='feedback '+(passed?'good':'bad');
}
