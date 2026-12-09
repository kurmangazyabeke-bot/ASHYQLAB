import { labs,subjects } from './catalog.js';
import { tr,text } from './i18n.js';
import { microscopeMarkup,mountMicroscopes,localizeMicroscope } from './microscope-preview.js';
import { installHomeSearch } from './home-search.js';

function arrangeMobileHome(hero, preview, compact) {
  const search = document.querySelector('.search-wrapper');
  const tools = document.querySelector('.showcase-grid');
  if (!search || !tools) return;
  const searchPosition = document.createComment('Desktop search position');
  const toolsPosition = document.createComment('Desktop tools position');
  search.before(searchPosition);
  tools.before(toolsPosition);
  const updateLayout = () => {
    if (compact.matches) {
      hero.before(search);
      preview.before(tools);
    } else {
      searchPosition.after(search);
      toolsPosition.after(tools);
    }
  };
  if (compact.matches) updateLayout();
  compact.addEventListener('change', updateLayout);
}

const hero=document.querySelector('.dashboard-header');
if(hero){
  const css=document.createElement('link');css.rel='stylesheet';css.href='src/styles/home-labs-preview.css';document.head.append(css);
  const section=document.createElement('section');section.className='home-labs-preview';section.setAttribute('aria-label','AshyqLab 2.0');hero.after(section);
  const compact = matchMedia('(max-width: 768px)');
  arrangeMobileHome(hero, section, compact);
  let previousLang='',disposeMicroscope=()=>{};
  const updateSearch=installHomeSearch(compact);
  const update=()=>{let lang='kk';try{lang=localStorage.getItem('vsh-lang')||'kk';}catch{}if(!['kk','ru','en'].includes(lang))lang='kk';
    if(previousLang!==lang){const viewer=section.querySelector('[data-microscope]');previousLang=lang;
    const markup=`<div class="home-labs-copy"><span class="home-labs-kicker">${text(tr('ИНТЕРАКТИВТІ ЗЕРТХАНАЛАР','ИНТЕРАКТИВНЫЕ ЛАБОРАТОРИИ','INTERACTIVE LABORATORIES'),lang)}</span><h2>${text(tr('Тәжірибеден басталатын білім.','Знания начинаются с эксперимента.','Learning starts with an experiment.'),lang)}</h2><p>${text(tr('Пәніңізді таңдаңыз. Құралдарды басқарыңыз, тәжірибе жасап, жаңалық ашыңыз.','Выберите свой предмет. Управляйте приборами, проводите опыты и делайте открытия.','Choose your subject. Control the equipment, run experiments and make discoveries.'),lang)}</p><div class="home-labs-metrics"><span><b>${labs.length}</b> ${text(tr('жұмыс','работ','experiments'),lang)}</span><span><b>${Object.keys(subjects).length}</b> ${text(tr('пән','предметов','subjects'),lang)}</span><span><b>1–11</b> ${text(tr('сынып','классы','grades'),lang)}</span></div><a class="home-labs-cta" href="subjects.html">${text(tr('Зертханаларды ашу','Открыть лаборатории','Explore laboratories'),lang)} <span>↗</span></a><a class="home-history-link" href="history.html">${text(tr('Тарих · Уақыт атласы','История · Атлас времени','History · Time atlas'),lang)} ↗</a></div><div class="home-labs-art">${microscopeMarkup(lang)}</div>`;
    if(viewer){
      const template=document.createElement('template');template.innerHTML=markup;
      section.querySelector('.home-labs-copy').replaceWith(template.content.querySelector('.home-labs-copy'));
      localizeMicroscope(viewer,lang);
    }else{section.innerHTML=markup;disposeMicroscope=mountMicroscopes(section);}}

    const stats=document.querySelectorAll('.stats-bar .stat-chip-value');if(stats[0])stats[0].textContent=labs.length;if(stats[3])stats[3].textContent=Object.keys(subjects).length;
    let saved={};try{saved=JSON.parse(localStorage.getItem('ashyq-laboratories-v1')||'{}')||{};}catch{}
    const count=labs.filter(lab=>saved[lab.id]?.completed).length,pct=Math.round(count/labs.length*100);
    for(const [id,value] of Object.entries({visitedCount:count,progressPct:pct+'%',progressValueText:count+' / '+labs.length}))if(document.getElementById(id))document.getElementById(id).textContent=value;
    if(document.getElementById('progressBar'))document.getElementById('progressBar').style.width=pct+'%';
    document.querySelectorAll('[data-i18n="navSubjectsBadge"]').forEach(badge=>badge.textContent=text(tr('1–11 сынып','1–11 класс','Grades 1–11'),lang));
    document.querySelectorAll('[data-i18n="navTagline"]').forEach(badge=>badge.textContent=text(tr(`${labs.length} зертханалық жұмыс`,`${labs.length} лабораторных работ`,`${labs.length} laboratory activities`),lang));
    const shortNav={presentationTitle:tr('Слайдтар','Презентации','Slides'),studioTitle:tr('Ойындар','Игры','Games')};
    for(const [key,label] of Object.entries(shortNav))document.querySelectorAll('.top-nav [data-i18n="'+key+'"]').forEach(el=>el.textContent=text(label,lang));
    updateSearch(lang);
  };
  update();new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});window.addEventListener('storage',update);
  window.addEventListener('pagehide',event=>{if(!event.persisted)disposeMicroscope();});
}
