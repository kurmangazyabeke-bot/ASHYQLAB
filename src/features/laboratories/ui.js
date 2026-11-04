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
  progress:tr('Зерттеу барысы','Ход исследования','Research progress'),stepQuestion:tr('Болжам','Гипотеза','Hypothesis'),stepMeasure:tr('Өлшемдер','Измерения','Measurements'),stepConclusion:tr('Қорытынды','Вывод','Conclusion'),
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

export function catalogMarkup({lang,route,subjects,labs,book,t,gradeText}){
  const selected=subjects[route.subject],p=profiles[route.subject],grades=selected?.grades||Array.from({length:11},(_,i)=>i+1),count=labs.filter(l=>(!route.subject||l.subject===route.subject)&&(!route.grade||l.grade===Number(route.grade))).length;
  const done=labs.filter(l=>book[l.id]?.completed&&(!route.subject||l.subject===route.subject)).length;
  return `<div class="catalog-shell"><aside class="catalog-sidebar"><p class="sidebar-title">${u('directory',lang)}</p><nav class="subject-nav"><a class="subject-nav-item ${!selected?'active':''}" href="laboratories.html"><span>${icon('grid')}</span>${u('all',lang)}<small>${labs.length}</small></a>${Object.entries(subjects).map(([id,s])=>`<a class="subject-nav-item ${route.subject===id?'active':''}" style="--subject:${profiles[id].color}" href="${labUrl(id)}" ${route.subject===id?'aria-current="page"':''}><span>${s.icon}</span>${esc(text(s.name,lang))}<small>${labs.filter(l=>l.subject===id).length}</small></a>`).join('')}</nav><div class="sidebar-note"><b>${u('guide',lang)}</b>${u('guideDesc',lang)}</div></aside><div class="catalog-main"><section class="catalog-hero"><div><span class="eyebrow">${p?p.tag:'ASHYQLAB / RESEARCH COLLECTION'}</span><h1>${selected?esc(text(p.label,lang)):u('catalogTitle',lang)}</h1><p>${selected?esc(text(p.description,lang)):u('catalogDescription',lang)}</p><div class="stats"><span class="stat"><b>${count}</b>${t('labs')}</span><span class="stat"><b>${selected?(route.grade||selected.grades[0]+'–'+selected.grades.at(-1)):Object.keys(subjects).length}</b>${selected?(route.grade?t('grade'):{kk:'сыныптар',ru:'классы',en:'grades'}[lang]):t('subjects')}</span><span class="stat"><b>${done}</b>${t('progress')}</span></div></div>${selected?`<div class="catalog-subject-art">${subjectPhoto(route.subject,lang,'catalog-cover-photo',true)}</div>`:''}</section>
  <div class="grade-strip"><span>${u('gradeLabel',lang)}</span><a href="${labUrl(route.subject)}" class="grade-chip ${!route.grade?'active':''}">${t('allGrades')}</a>${grades.map(g=>`<a class="grade-chip ${String(g)===route.grade?'active':''}" href="${labUrl(route.subject,g)}">${g}</a>`).join('')}</div>
  <form class="filters" id="filters" role="search"><label class="search-field">${icon('search')}<span class="sr-only">${t('searchLabel')}</span><input type="search" id="search" placeholder="${t('search')}" autocomplete="off"></label><label class="subject-filter-label"><span class="sr-only">${t('subjects')}</span><select id="subject-filter"><option value="">${t('allSubjects')}</option>${Object.entries(subjects).map(([id,s])=>`<option value="${id}" ${id===route.subject?'selected':''}>${esc(text(s.name,lang))}</option>`).join('')}</select></label><label><span class="sr-only">${t('grade')}</span><select id="grade-filter"><option value="">${t('allGrades')}</option>${grades.map(g=>`<option value="${g}" ${String(g)===route.grade?'selected':''}>${gradeText(g)}</option>`).join('')}</select></label><button type="button" id="clear-filters" aria-label="${t('clear')}">${icon('reset')}</button></form>
  <div class="section-line collection-toolbar"><h2>${u('collection',lang)}</h2><div class="collection-actions"><button id="favorites-only" type="button" aria-pressed="false">${icon('heart')} ${u('favorites',lang)}</button><select id="sort-order" aria-label="${u('sort',lang)}"><option value="recommended">${u('sort',lang)}</option><option value="duration">${u('sortTime',lang)}</option></select><small id="result-count" role="status" aria-live="polite"></small></div></div><div class="lab-grid" id="lab-grid"></div><div class="load-more"><button id="load-more" type="button">${t('more')} ↓</button></div><div id="legacy"></div><p class="catalog-photo-credit"><a class="photo-credit-link" href="photo-credits.html">${photoCreditsLabel(lang)}</a></p></div></div>`;
}

export function cardMarkup(lab,{lang,subjects,index,favorite,done,gradeText,t,thumbnail}){
  const subject=subjects[lab.subject],p=profiles[lab.subject],difficulty=lab.grade<=4?'beginner':lab.grade<=8?'intermediate':'advanced';
  const question=text(lab.investigation,lang),href=labUrl(lab.subject,lab.grade,lab.id);
  return `<article class="lab-card lesson-card" style="--subject:${p.color}"><div class="card-art ${lab.model!=='language'?'card-scene':'card-language'}"><a href="${href}" class="card-art-link" tabindex="-1" aria-hidden="true"><canvas data-preview="${lab.id}" aria-hidden="true"></canvas></a><span class="card-number">LAB ${String(index+1).padStart(3,'0')}</span><button class="favorite-button ${favorite?'active':''}" data-favorite="${lab.id}" aria-label="${u('favorite',lang)}" aria-pressed="${favorite}">${icon('heart',favorite)}</button><span class="card-level">${u(difficulty,lang)}</span></div><div class="card-body"><div class="card-meta"><span>${esc(text(subject.name,lang))}</span><span>·</span>${gradeText(lab.grade)}</div><h3><a href="${href}">${esc(text(lab.title,lang))}</a></h3><p class="card-question">${esc(question.length>145?question.slice(0,142)+'…':question)}</p><div class="card-bottom"><a class="card-open" href="${href}">${t('open')} ${icon('arrow')}</a><span class="badge ${done?'done':''}">${done?'✓ '+t('complete'):lab.duration+' '+(lang==='en'?'min':'мин')}</span></div></div></article>`;
}
