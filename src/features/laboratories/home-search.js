import { labs,subjects } from './catalog.js';
import { text,tr } from './i18n.js';
import { labUrl,esc } from './ui.js';
import { searchLabs } from './search.js';

export function installHomeSearch(compact){
  const input=document.querySelector('#searchInput'),results=document.querySelector('#searchResults');
  if(!input||!results)return ()=>{};
  let lang='kk',selected=-1;
  const t=(kk,ru,en)=>text(tr(kk,ru,en),lang);
  const updatePlaceholder = () => {
    input.placeholder = compact.matches
      ? t('Тақырып, пән немесе сынып…', 'Тема, предмет или класс…', 'Topic, subject or grade…')
      : t(`${labs.length} жұмыс бойынша іздеу: пән, тақырып, сынып…`, `Поиск по ${labs.length} работам: предмет, тема, класс…`, `Search ${labs.length} experiments: subject, topic, grade…`);
  };
  compact.addEventListener('change', updatePlaceholder);
  input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls','searchResults');input.setAttribute('aria-expanded','false');input.setAttribute('autocomplete','off');results.setAttribute('role','listbox');
  input.maxLength=250;
  function hide(){results.style.display='none';input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');selected=-1;}
  function render(refreshLegacy=false){
    const query=input.value.trim();selected=-1;input.removeAttribute('aria-activedescendant');
    if(refreshLegacy&&typeof window.handleSearch==='function')window.handleSearch(query);
    if(!query){hide();return;}
    // Existing standalone tools remain searchable alongside all curriculum labs.
    const legacy=[...results.querySelectorAll('.search-result-item:not([data-curriculum-result])')];
    const matches=searchLabs(query),shown=matches.slice(0,7);
    if(matches.length&&!legacy.length&&typeof window.resetGrid==='function')window.resetGrid();
    results.innerHTML=shown.length?`<div class="home-search-label" role="presentation">${t('ПӘНДІК ЗЕРТХАНАЛАР','ЛАБОРАТОРИИ ПО КЛАССАМ','CURRICULUM LABORATORIES')} <span>${matches.length}</span></div>${shown.map(lab=>`<a class="search-result-item" data-curriculum-result="${lab.id}" href="${labUrl(lab.subject,lab.grade,lab.id)}"><span class="search-result-icon">${subjects[lab.subject].icon}</span><span class="search-result-info"><span class="search-result-name">${esc(text(lab.title,lang))}</span><span class="search-result-subject">${esc(text(subjects[lab.subject].name,lang))} · ${lang==='en'?'Grade '+lab.grade:lab.grade+' '+t('сынып','класс','grade')}</span></span><span class="home-search-arrow">↗</span></a>`).join('')}`:'';
    if(legacy.length){const label=document.createElement('div');label.className='home-search-label';label.setAttribute('role','presentation');label.textContent=t('ҚОСЫМША ҚҰРАЛДАР','ДОПОЛНИТЕЛЬНЫЕ ИНСТРУМЕНТЫ','ADDITIONAL TOOLS');results.append(label,...legacy.slice(0,4));}
    if(matches.length){const all=document.createElement('a');all.className='search-catalog-footer';all.href='laboratories.html?q='+encodeURIComponent(query);all.textContent=t(`${matches.length} нәтиже — каталогты ашу`,`Результаты в каталоге: ${matches.length}`,`View all results · ${matches.length}`)+' →';results.append(all);}
    if(!shown.length&&!legacy.length){const empty=document.createElement('div');empty.className='search-no-results';empty.textContent=t('Ештеңе табылмады. Пәнді немесе сыныпты көрсетіңіз.','Ничего не найдено. Укажите предмет или класс.','No results. Try a subject or grade.');results.append(empty);}
    results.querySelectorAll('a').forEach((a,i)=>{a.id='home-search-option-'+i;a.setAttribute('role','option');a.setAttribute('aria-selected','false');a.tabIndex=-1;});
    results.style.display='block';input.setAttribute('aria-expanded','true');
  }
  input.addEventListener('input',()=>render());
  input.addEventListener('focus',()=>{if(input.value.trim())render(true);});
  input.addEventListener('blur',event=>{if(!event.relatedTarget?.closest?.('.search-wrapper'))hide();});
  results.addEventListener('pointerdown',event=>{if(event.button===0&&event.target.closest('[role=option]'))event.preventDefault();});
  input.addEventListener('keydown',event=>{
    const options=[...results.querySelectorAll('[role=option]')];
    if(event.key==='Escape'){hide();return;}
    if(event.key==='Enter'&&input.getAttribute('aria-expanded')==='true'&&options.length){event.preventDefault();options[Math.max(0,selected)].click();return;}
    if(!['ArrowDown','ArrowUp'].includes(event.key)||!options.length)return;
    event.preventDefault();results.style.display='block';input.setAttribute('aria-expanded','true');selected=selected<0?(event.key==='ArrowDown'?0:options.length-1):(selected+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;
    options.forEach((a,i)=>{a.classList.toggle('search-active',i===selected);a.setAttribute('aria-selected',String(i===selected));});
    input.setAttribute('aria-activedescendant',options[selected].id);options[selected].scrollIntoView({block:'nearest'});
  });
  document.querySelector('#searchClear')?.addEventListener('click',()=>hide());
  document.addEventListener('click',event=>{if(!event.target.closest('.search-wrapper'))hide();});
  return currentLang=>{
    lang=['kk','ru','en'].includes(currentLang)?currentLang:'kk';
    updatePlaceholder();
    input.setAttribute('aria-label',t('Зертханаларды іздеу','Поиск лабораторий','Search laboratories'));
    document.querySelector('#searchClear')?.setAttribute('aria-label',t('Іздеуді тазалау','Очистить поиск','Clear search'));
    if(input.value.trim())render(true);
  };
}
