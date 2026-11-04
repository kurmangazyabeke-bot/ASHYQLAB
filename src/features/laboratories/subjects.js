import { labs, subjects } from './catalog.js';
import { text, tr } from './i18n.js';
import { microscopeMarkup,mountMicroscopes,localizeMicroscope } from './microscope-preview.js';
import { mountPlatformHeader,updatePlatformHeader } from './platform-header.js';
import { subjectPhoto,photoCreditsLabel } from './photos.js';
import { icon } from './icons.js';
import { profiles } from './profiles.js';

mountPlatformHeader('subjects');
let disposeMicroscope=()=>{};
let lang='kk',theme='light';
try{lang=localStorage.getItem('vsh-lang')||'kk';theme=localStorage.getItem('vsh-theme')||'light';}catch{}
if(!['kk','ru','en'].includes(lang))lang='kk';if(!['light','dark'].includes(theme))theme='light';
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy={
  subjects:tr('Пәндер','Предметы','Subjects'),catalog:tr('Зертханалар','Лаборатории','Laboratories'),
  eyebrow:tr('БІЛІМ. ТӘЖІРИБЕ. ЖАҢАЛЫҚ.','ЗНАНИЯ. ОПЫТ. ОТКРЫТИЯ.','KNOWLEDGE. EXPERIMENTS. DISCOVERIES.'),
  title:tr('Білімді тәжірибеге айналдыр.','Превращай знания в открытия.','Turn knowledge into discovery.'),
  intro:tr('Жай ғана оқымаңыз. Байқап көріңіз, өлшеңіз, дәлелдеңіз. Өз сыныбыңызды таңдап, зерттеуді бастаңыз.','Не ограничивайтесь чтением. Пробуйте, измеряйте, проверяйте. Выберите свой класс и начните исследование.','Go beyond reading. Try, measure and test. Choose your class and start investigating.'),
  browse:tr('Зертханаларды ашу','Исследовать лаборатории','Explore laboratories'),featured:tr('Алғашқы тәжірибе','Первый эксперимент','Your first experiment'),
  featuredTitle:tr('Рычагтың тепе-теңдігін табыңыз','Найдите равновесие рычага','Find the balance of a lever'),
  choose:tr('Сізді не қызықтырады?','Что вам интересно?','What sparks your curiosity?'),
  chooseSub:tr('Пәнді, одан кейін сыныпты таңдаңыз. Әр жұмыста — өз зерттеу сұрағыңыз.','Выберите предмет и класс. В каждой работе вас ждёт свой исследовательский вопрос.','Choose a subject and grade. Every experiment begins with a new question.'),
  labs:tr('интерактивті жұмыс','интерактивных работ','interactive experiments'),subjectCount:tr('пән','предметов','subjects'),grades:tr('сыныптар','классы','grades'),
  explore:tr('Барлық жұмыстар','Все работы','All experiments'),selectClass:tr('СЫНЫПТЫ ТАҢДАУ','ВЫБЕРИТЕ КЛАСС','CHOOSE YOUR GRADE'),grade:tr('сынып','класс','grade'),
  how:tr('Нағыз зерттеуші сияқты','Как настоящий исследователь','Think like a researcher'),
  step1:tr('Сұрақ қойыңыз','Задайте вопрос','Ask a question'),step1desc:tr('Құбылысты таңдаңыз және өз болжамыңызды жасаңыз.','Выберите явление и сформулируйте гипотезу.','Choose a phenomenon and form a hypothesis.'),
  step2:tr('Тәжірибе жасаңыз','Проведите эксперимент','Run an experiment'),step2desc:tr('Құралдарды басқарып, әртүрлі жағдайларды салыстырыңыз.','Управляйте приборами и сравнивайте разные условия.','Operate the equipment and compare different conditions.'),
  step3:tr('Дәлел табыңыз','Найдите доказательства','Find the evidence'),step3desc:tr('Өлшемдерден график құрып, қорытынды жасаңыз.','Постройте график измерений и сделайте вывод.','Plot your measurements and draw a conclusion.'),
};
const t=key=>text(copy[key],lang);
function store(key,value){try{localStorage.setItem(key,value);}catch{}}
function render(){
  const viewer=document.querySelector('#main [data-microscope]');
  document.documentElement.lang=lang;document.documentElement.dataset.theme=theme;
  document.querySelector('#theme-toggle').innerHTML=icon(theme==='light'?'moon':'sun');
  document.querySelector('#theme-toggle').setAttribute('aria-label',lang==='ru'?'Сменить тему':lang==='kk'?'Тақырыпты ауыстыру':'Switch theme');
  document.title=`${t('subjects')} — AshyqLab`;
  updatePlatformHeader(lang,theme);
  document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-pressed',String(b.dataset.lang===lang));});
  const markup=`<section class="subjects-hero hero"><div class="hero-copy"><span class="eyebrow subject-kicker"><i></i>${t('eyebrow')}</span><h1>${t('title')}</h1><p>${t('intro')}</p><div class="hero-actions"><a class="button primary" href="laboratories.html">${t('browse')} <span>↗</span></a><a class="text-link" href="#subject-portal">${t('subjects')} ↓</a></div><div class="subjects-stats stats"><div class="stat"><b>${labs.length}</b><span>${t('labs')}</span></div><div class="stat"><b>${Object.keys(subjects).length}</b><span>${t('subjectCount')}</span></div><div class="stat"><b>1–11</b><span>${t('grades')}</span></div></div></div><div class="hero-orb">${microscopeMarkup(lang)}<a class="featured-lab" href="laboratories.html?subject=physics&grade=7&lab=physics-7-2"><span class="featured-lab-icon">↔</span><span><small>${t('featured')} · 7 ${t('grade')}</small><strong>${t('featuredTitle')}</strong></span><b>↗</b></a></div></section>
  <section id="subject-portal" class="subject-portal"><div class="section-line"><div><span class="eyebrow">01 — ${t('subjects')}</span><h2>${t('choose')}</h2><p>${t('chooseSub')}</p></div><span class="section-index">${Object.keys(subjects).length}</span></div><div class="dashboard-grid subject-row">${Object.entries(subjects).map(([id,subject],index)=>{const p=profiles[id],href=subject.external||`laboratories.html?subject=${id}`,count=labs.filter(l=>l.subject===id).length;return `<article class="subject-tile subject-card" style="--subject:${p.color};--theme-color:${p.color}" data-subject="${id}"><div class="subject-tile-visual"><span class="subject-tile-number">0${index+1} / ${p.tag}</span>${subjectPhoto(id,lang,'subject-cover-photo',index<3)}<span class="subject-total">${subject.external?text(tr('Интерактивті атлас','Интерактивный атлас','Interactive atlas'),lang):count+' '+t('labs')}</span></div><div class="subject-tile-body"><div class="subject-card-header"><a href="${href}"><h3>${e(text(subject.name,lang))}</h3></a><span class="subject-symbol">${subject.icon}</span></div><p>${e(text(p.description,lang))}</p><div class="subject-kicker grade-label">${subject.external?'3500+ YEARS':t('selectClass')}</div><div class="subject-grade-links class-list">${subject.grades.map(g=>`<a class="class-btn" href="laboratories.html?subject=${id}&amp;grade=${g}" aria-label="${e(text(subject.name,lang))}, ${g} ${t('grade')}"><span>${g}</span><small class="class-lab-count">${labs.filter(l=>l.subject===id&&l.grade===g).length}</small></a>`).join('')}</div><a class="subject-explore" href="${href}">${t('explore')} <span>↗</span></a></div></article>`;}).join('')}</div></section>
  <section class="research-method"><div class="section-line"><div><span class="eyebrow">02 — ASHYQLAB METHOD</span><h2>${t('how')}</h2></div></div><div class="method-grid">${[1,2,3].map(n=>`<article><span class="method-number">0${n}</span><h3>${t('step'+n)}</h3><p>${t('step'+n+'desc')}</p></article>`).join('')}</div></section><footer class="lab-footer"><a class="brand" href="index.html"><span>Ashyq<b>Lab</b></span></a><span>Created by Kurmangazy Abduali</span><a class="photo-credit-link" href="photo-credits.html">${photoCreditsLabel(lang)}</a><a href="laboratories.html">${t('browse')} ${icon('arrow')}</a></footer>`;
  const main=document.querySelector('#main');
  if(viewer){
    // Keep the live WebGL canvas and every ancestor connected while translating.
    const template=document.createElement('template');template.innerHTML=markup;
    for(const selector of ['.hero-copy','.featured-lab','#subject-portal','.research-method','.lab-footer']){
      main.querySelector(selector).replaceWith(template.content.querySelector(selector));
    }
    localizeMicroscope(viewer,lang);
  }else{main.innerHTML=markup;disposeMicroscope=mountMicroscopes(main);}
}
window.addEventListener('pagehide',event=>{if(!event.persisted)disposeMicroscope();});
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{lang=b.dataset.lang;store('vsh-lang',lang);render();}));
document.querySelector('#theme-toggle').addEventListener('click',()=>{theme=theme==='light'?'dark':'light';store('vsh-theme',theme);document.documentElement.dataset.theme=theme;updatePlatformHeader(lang,theme);});
render();
