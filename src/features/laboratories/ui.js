import { tr,text } from './i18n.js';
import { profiles } from './profiles.js';
import { subjectPhoto,photoCreditsLabel } from './photos.js';
import { icon } from './icons.js';
export const ui={
  collection:tr('Зерттеу жинағы','Коллекция исследований','Research collection'),all:tr('Барлық зертханалар','Все лаборатории','All laboratories'),
  directory:tr('ПӘНДЕР','ПРЕДМЕТЫ','SUBJECTS'),catalogTitle:tr('Сіздің келесі жаңалығыңыз.','Ваше следующее открытие.','Your next discovery.'),
  catalogDescription:tr('Тәжірибелерді таңдаңыз, өз болжамыңызды тексеріңіз және нәтижелерді салыстырыңыз.','Выбирайте эксперименты, проверяйте гипотезы и сравнивайте результаты.','Choose experiments, test hypotheses and compare results.'),
  guide:tr('Кішкентай қадам. Үлкен жаңалық.','Маленький шаг. Большое открытие.','Small steps. Big discoveries.'),
  guideDesc:tr('Бір айнымалыны өзгертіп, өлшемдермен дәлелдеңіз.','Меняйте одну переменную и подтверждайте вывод измерениями.','Change one variable and support your conclusion with measurements.'),
  gradeLabel:tr('СЫНЫП','КЛАСС','GRADE'),favorite:tr('Таңдаулыға қосу','Добавить в избранное','Add to favorites'),favorites:tr('Таңдаулы','Избранное','Favorites'),
  difficulty:tr('Деңгей','Уровень','Level'),beginner:tr('Бастапқы','Начальный','Foundations'),intermediate:tr('Зерттеу','Исследовательский','Investigation'),advanced:tr('Тереңдетілген','Углублённый','Advanced'),
  workbench:tr('Тәжірибе','Эксперимент','Experiment'),data:tr('Деректер','Данные','Data'),report:tr('Қорытынды','Выводы','Conclusions'),
  question:tr('ЗЕРТТЕУ СҰРАҒЫ','ИССЛЕДОВАТЕЛЬСКИЙ ВОПРОС','RESEARCH QUESTION'),
  scenarios:tr('Жылдам баптау','Готовые условия','Quick scenarios'),manual:tr('Қолмен басқару','Ручное управление','Manual controls'),
  sweep:tr('Өлшемдер сериясы','Серия измерений','Measurement series'),sweepHint:tr('X айнымалысы бойынша 5-ке дейін өлшем есептеледі. Қалғандары тұрақты.','Будет рассчитано до 5 измерений по переменной X. Остальные параметры постоянны.','Calculate up to 5 measurements along X while holding the other parameters fixed.'),
  snapshot:tr('Стенд суреті','Снимок стенда','Save workbench image'),view:tr('Толық экран','На весь экран','Full screen'),
  ready:tr('Дайын','Готов к опыту','Ready to run'),running:tr('Өлшеу жүріп жатыр','Эксперимент запущен','Experiment running'),paused:tr('Кідіртілді','Пауза','Paused'),
  trialSaved:tr('Өлшем журналға қосылды','Измерение добавлено в журнал','Measurement added to the log'),
  compare:tr('Нәтижені түсіндіріңіз','Интерпретируйте результат','Interpret the result'),
  compareQuestion:tr('Алғашқы және соңғы өлшемді салыстырыңыз. Нәтиже қалай өзгерді?','Сравните первое и последнее измерение. Как изменился результат?','Compare the first and last measurements. How did the result change?'),
  increase:tr('Өсті','Увеличился','Increased'),decrease:tr('Кеміді','Уменьшился','Decreased'),same:tr('Өзгермеді','Не изменился','Stayed equal'),
  compareNeed:tr('Алдымен екі өлшем сақтаңыз.','Сначала сохраните два измерения.','Record two measurements first.'),
  compareGood:tr('Дұрыс. Қандай параметр өзгергенін және бұл неге әсер еткенін түсіндіріңіз.','Верно. Объясните, какой параметр вы меняли и почему это повлияло на результат.','Correct. Explain which parameter changed and why it affected the result.'),
  compareRetry:tr('Кестедегі алғашқы және соңғы мәнді қайта салыстырыңыз.','Ещё раз сравните первое и последнее значение в таблице.','Compare the first and last values in the table again.'),
  progress:tr('Зерттеу барысы','Ход исследования','Research progress'),stepQuestion:tr('Болжам','Гипотеза','Hypothesis'),stepCheck:tr('Түсінуді тексеру','Проверка понимания','Comprehension check'),stepMeasure:tr('Өлшемдер','Измерения','Measurements'),stepConclusion:tr('Қорытынды','Вывод','Conclusion'),
  next:tr('Келесі зертхана','Следующая лаборатория','Next laboratory'),
  sort:tr('Ұсынылған рет','Рекомендуемый порядок','Recommended order'),sortTime:tr('Уақыт бойынша','По времени','By duration'),
  notes:tr('Бір сұрақ. Бір тәжірибе. Өз дәлеліңіз.','Один вопрос. Один опыт. Ваше доказательство.','One question. One experiment. Your evidence.'),
  experimentCount:tr('жұмыс','работ','experiments'),
};
export const u=(key,lang)=>text(ui[key],lang);
export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const labUrl=(subject='',grade='',id='')=>{
  if(subject==='history')return 'history.html';const p=new URLSearchParams();if(subject)p.set('subject',subject);if(grade)p.set('grade',grade);if(id)p.set('lab',id);return `laboratories.html${p.size?'?'+p:''}`;
};

const chemistryCardLabels={
  concentration:['amber','w = m / mₛ'],atom:['violet','A = Z + N'],
  stoichiometry:['blue','2H₂ + O₂ → 2H₂O'],particleReaction:['blue','2H₂ + O₂ → 2H₂O'],
  density:['amber','ρ = m / V'],ph:['blue','pH = −log₁₀[H⁺]'],titration:['violet','H⁺ + OH⁻ → H₂O'],
  copperCell:['copper','Cu²⁺ + 2e⁻ → Cu'],electrolysis:['copper','Q = It'],
  rate:['copper','C(t) = C₀e⁻ᵏᵗ'],equilibrium:['aqua','A ⇌ B'],
  gas:['aqua','pV = nRT'],molarGas:['aqua','V / n = RT / p']
};
export const chemistryPalette=lab=>chemistryCardLabels[lab.model]?.[0]||'aqua';

function chemistryCover({lang,route,selected,p,count,done,t}){
  const range=route.grade||selected.grades[0]+'–'+selected.grades.at(-1);
  const gradeLabel=route.grade?t('grade'):text(tr('Сыныптар','Классы','Grades'),lang);
  return `<section class="catalog-hero chemistry-cover">
    <img class="chemistry-cover-photo" src="assets/subjects/chemistry-hero.webp" alt="" width="1600" height="900" decoding="async" fetchpriority="high">
    <div class="chemistry-cover-copy">
      <span class="chemistry-cover-subject">${icon('flask')}${esc(text(selected.name,lang))}</span>
      <h1>${esc(text(p.label,lang))}</h1>
      <p>${esc(text(p.description,lang))}</p>
      <a class="chemistry-cover-action" href="#lab-grades">${text(tr('Тәжірибе таңдау','Выбрать опыт','Find an experiment'),lang)} ${icon('arrow')}</a>
    </div>
    <dl class="chemistry-cover-stats">
      <div><dt>${t('labs')}</dt><dd>${count}</dd></div>
      <div><dt>${gradeLabel}</dt><dd>${range}</dd></div>
      <div><dt>${t('progress')}</dt><dd>${done}</dd></div>
    </dl>
  </section>`;
}

export function catalogMarkup({lang,route,subjects,labs,book,t,gradeText}){
  const selected=subjects[route.subject],p=profiles[route.subject],grades=selected?.grades||Array.from({length:11},(_,i)=>i+1),count=labs.filter(l=>(!route.subject||l.subject===route.subject)&&(!route.grade||l.grade===Number(route.grade))).length;
  const done=labs.filter(l=>book[l.id]?.completed&&(!route.subject||l.subject===route.subject)).length;
  const chemistry=route.subject==='chemistry';
  const hero=chemistry?chemistryCover({lang,route,selected,p,count,done,t}):`<section class="catalog-hero"><div><span class="eyebrow">${p?esc(text(p.tag,lang)):text(tr('ASHYQLAB / ЗЕРТТЕУЛЕР ЖИНАҒЫ','ASHYQLAB / КОЛЛЕКЦИЯ ИССЛЕДОВАНИЙ','ASHYQLAB / RESEARCH COLLECTION'),lang)}</span><h1>${selected?esc(text(p.label,lang)):u('catalogTitle',lang)}</h1><p>${selected?esc(text(p.description,lang)):u('catalogDescription',lang)}</p><div class="stats"><span class="stat"><b>${count}</b>${t('labs')}</span><span class="stat"><b>${selected?(route.grade||selected.grades[0]+'–'+selected.grades.at(-1)):Object.keys(subjects).length}</b>${selected?(route.grade?t('grade'):{kk:'сыныптар',ru:'классы',en:'grades'}[lang]):t('subjects')}</span><span class="stat"><b>${done}</b>${t('progress')}</span></div></div>${selected?`<div class="catalog-subject-art">${subjectPhoto(route.subject,lang,'catalog-cover-photo',true)}</div>`:''}</section>`;
  return `<div class="catalog-shell${chemistry?' chemistry-catalog':''}"><aside class="catalog-sidebar"><p class="sidebar-title">${u('directory',lang)}</p><nav class="subject-nav"><a class="subject-nav-item ${!selected?'active':''}" href="laboratories.html"><span>${icon('grid')}</span>${u('all',lang)}<small>${labs.length}</small></a>${Object.entries(subjects).map(([id,s])=>`<a class="subject-nav-item ${route.subject===id?'active':''}" style="--subject:${profiles[id].color}" href="${labUrl(id)}" ${route.subject===id?'aria-current="page"':''}><span>${s.icon}</span>${esc(text(s.name,lang))}<small>${s.external?text(tr('атлас','атлас','atlas'),lang):labs.filter(l=>l.subject===id).length}</small></a>`).join('')}</nav><div class="sidebar-note"><b>${u('guide',lang)}</b>${u('guideDesc',lang)}</div></aside><div class="catalog-main">${hero}
  <div class="grade-strip" id="lab-grades"><span>${u('gradeLabel',lang)}</span><a href="${labUrl(route.subject)}" class="grade-chip ${!route.grade?'active':''}" ${!route.grade?'aria-current="page"':''}>${t('allGrades')}</a>${grades.map(g=>`<a class="grade-chip ${String(g)===route.grade?'active':''}" href="${labUrl(route.subject,g)}" ${String(g)===route.grade?'aria-current="page"':''}>${g}</a>`).join('')}</div>
  <form class="filters" id="filters" role="search"><label class="search-field">${icon('search')}<span class="sr-only">${t('searchLabel')}</span><input type="search" id="search" placeholder="${t('search')}" autocomplete="off"></label><label class="subject-filter-label"><span class="sr-only">${t('subjects')}</span><select id="subject-filter"><option value="">${t('allSubjects')}</option>${Object.entries(subjects).map(([id,s])=>`<option value="${id}" ${id===route.subject?'selected':''}>${esc(text(s.name,lang))}</option>`).join('')}</select></label><label><span class="sr-only">${t('grade')}</span><select id="grade-filter"><option value="">${t('allGrades')}</option>${grades.map(g=>`<option value="${g}" ${String(g)===route.grade?'selected':''}>${gradeText(g)}</option>`).join('')}</select></label><button type="button" id="clear-filters" aria-label="${t('clear')}">${icon('reset')}</button></form>
  <div class="section-line collection-toolbar"><h2>${u('collection',lang)}</h2><div class="collection-actions"><button id="favorites-only" type="button" aria-pressed="false">${icon('heart')} ${u('favorites',lang)}</button><select id="sort-order" aria-label="${u('sort',lang)}"><option value="recommended">${u('sort',lang)}</option><option value="duration">${u('sortTime',lang)}</option></select><small id="result-count" role="status" aria-live="polite"></small></div></div><div class="lab-grid" id="lab-grid"></div><div class="load-more"><button id="load-more" type="button">${t('more')} ↓</button></div><div id="legacy"></div><p class="catalog-photo-credit"><a class="photo-credit-link" href="photo-credits.html">${photoCreditsLabel(lang)}</a></p></div></div>`;
}

export function cardMarkup(lab,{lang,subjects,index,favorite,done,gradeText,t,thumbnail}){
  const subject=subjects[lab.subject],p=profiles[lab.subject],difficulty=lab.grade<=4?'beginner':lab.grade<=8?'intermediate':'advanced';
  const question=text(lab.investigation,lang),href=labUrl(lab.subject,lab.grade,lab.id);
  const chemistry=lab.subject==='chemistry'&&chemistryCardLabels[lab.model];
  const visual=chemistry?`<span class="chemistry-card-formula">${esc(chemistry[1])}</span>`:`<span class="card-number">LAB ${String(index+1).padStart(3,'0')}</span><span class="card-level">${u(difficulty,lang)}</span>`;
  const meta=chemistry?`${gradeText(lab.grade)}<span>·</span>${u(difficulty,lang)}`:`<span>${esc(text(subject.name,lang))}</span><span>·</span>${gradeText(lab.grade)}`;
  return `<article class="lab-card lesson-card${chemistry?' chemistry-card':''}" style="--subject:${p.color}" ${chemistry?`data-palette="${chemistry[0]}"`:''}><div class="card-art ${lab.model!=='language'?'card-scene':'card-language'}"><a href="${href}" class="card-art-link" tabindex="-1" aria-hidden="true"><canvas data-preview="${lab.id}" aria-hidden="true"></canvas></a>${visual}<button class="favorite-button ${favorite?'active':''}" data-favorite="${lab.id}" aria-label="${u('favorite',lang)}" aria-pressed="${favorite}">${icon('heart',favorite)}</button></div><div class="card-body"><div class="card-meta">${meta}</div><h3><a href="${href}">${esc(text(lab.title,lang))}</a></h3><p class="card-question">${esc(question.length>145?question.slice(0,142)+'…':question)}</p><div class="card-bottom"><a class="card-open" href="${href}">${t('open')} ${icon('arrow')}</a><span class="badge ${done?'done':''}">${done?'✓ '+t('complete'):lab.duration+' '+(lang==='en'?'min':'мин')}</span></div></div></article>`;
}
