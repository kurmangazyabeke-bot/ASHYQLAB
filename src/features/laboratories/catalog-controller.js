import { catalogMarkup,cardMarkup,labUrl,esc,u } from './ui.js';
import { text } from './i18n.js';
import { createPreviewRenderer } from './three/viewer.js';
import { localizedLegacy } from './catalog.js';
import { icon } from './icons.js';
import { searchLabs } from './search.js';

export function renderCatalogPage(context){
  const {lang,route,subjects,labs,book,t,gradeText,onNavigate,onFavoritesChange}=context;
  let visibleLimit=24,observer=null,favorites=new Set(context.favorites),favoritesOnly=false;
  let previewRenderer=null,previewFrame=0,previewQueue=[];
  function renderNextPreview(){
    previewFrame=0;const canvas=previewQueue.shift();
    if(canvas?.isConnected){const lab=labs.find(l=>l.id===canvas.dataset.preview);try{previewRenderer??=createPreviewRenderer();previewRenderer.render(canvas,lab,lang);}catch{canvas.dataset.engine='unavailable';}}
    if(previewQueue.length)previewFrame=requestAnimationFrame(renderNextPreview);
  }
  const $=s=>document.querySelector(s);
  document.title=`${route.subject?text(subjects[route.subject].name,lang):t('catalog')} — AshyqLab`;
  $('#main').innerHTML=catalogMarkup(context);
  if(!route.subject)document.querySelector('.catalog-hero').insertAdjacentHTML('afterend',`<a class="history-portal" href="history.html"><img src="assets/history/cover.svg" alt=""><span><small>ASHYQLAB · ТАРИХ</small><strong>${text({kk:'Қазақстан: уақыт атласы',ru:'Казахстан: атлас времени',en:'Kazakhstan: an atlas of time'},lang)}</strong><span>${text({kk:'Жылды таңдаңыз. Тарихты картадан ашыңыз.',ru:'Выберите год. Откройте историю на карте.',en:'Choose a year. Discover history on the map.'},lang)}</span></span><b>↗</b></a>`);
  $('#search').value=(new URLSearchParams(location.search).get('q')||'').slice(0,250);
  $('#filters').addEventListener('submit',e=>e.preventDefault());
  $('#search').addEventListener('input',()=>{visibleLimit=24;renderCards();});
  $('#load-more').addEventListener('click',()=>{visibleLimit+=24;renderCards();});
  $('#subject-filter').addEventListener('change',()=>{
    const subject=$('#subject-filter').value,grade=$('#grade-filter').value;
    onNavigate(labUrl(subject,!subject||subjects[subject].grades.includes(Number(grade))?grade:''));
  });
  $('#grade-filter').addEventListener('change',()=>onNavigate(labUrl($('#subject-filter').value,$('#grade-filter').value)));
  $('#clear-filters').addEventListener('click',()=>onNavigate('laboratories.html'));
  $('#favorites-only').addEventListener('click',()=>{favoritesOnly=!favoritesOnly;$('#favorites-only').setAttribute('aria-pressed',String(favoritesOnly));visibleLimit=24;renderCards();});
  $('#sort-order').addEventListener('change',()=>renderCards());
  $('#lab-grid').addEventListener('click',event=>{
    const button=event.target.closest('[data-favorite]');if(!button)return;
    const id=button.dataset.favorite;if(favorites.has(id))favorites.delete(id);else favorites.add(id);
    onFavoritesChange(favorites);button.classList.toggle('active',favorites.has(id));button.innerHTML=icon('heart',favorites.has(id));button.setAttribute('aria-pressed',String(favorites.has(id)));
    if(favoritesOnly)renderCards();
  });
  function renderCards(){
    observer?.disconnect();
    previewQueue=[];cancelAnimationFrame(previewFrame);previewFrame=0;
    const query=$('#search').value.trim(),matching=query?new Set(searchLabs(query).map(lab=>lab.id)):null;
    const filtered=labs.filter(lab=>(!route.subject||lab.subject===route.subject)&&(!route.grade||lab.grade===Number(route.grade))&&(!favoritesOnly||favorites.has(lab.id))&&(!matching||matching.has(lab.id)));
    if($('#sort-order').value==='duration')filtered.sort((a,b)=>a.duration-b.duration||a.grade-b.grade);
    else filtered.sort((a,b)=>Object.keys(subjects).indexOf(a.subject)-Object.keys(subjects).indexOf(b.subject)||a.grade-b.grade||Number(a.id.split('-').at(-1))-Number(b.id.split('-').at(-1)));
    $('#result-count').textContent=`${Math.min(visibleLimit,filtered.length)} / ${filtered.length}`;
    $('#load-more').hidden=filtered.length<=visibleLimit;
    $('#lab-grid').innerHTML=filtered.length?filtered.slice(0,visibleLimit).map(lab=>cardMarkup(lab,{lang,subjects,index:labs.indexOf(lab),favorite:favorites.has(lab.id),done:book[lab.id]?.completed,gradeText,t})).join(''):`<div class="empty"><h3>${t('empty')}</h3><p>${favoritesOnly?u('favorites',lang):t('searchLabel')}</p></div>`;
    $('#legacy').innerHTML=route.subject==='biology'&&[7,8].includes(Number(route.grade))&&!query?`<section class="legacy"><h2>${t('legacy')}</h2><div class="legacy-links">${localizedLegacy(route.grade).map(l=>`<a href="${l.href}">${esc(text(l.title,lang))} ↗</a>`).join('')}</div></section>`:'';
    observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        const canvas=entry.target;if(canvas.clientWidth){previewQueue.push(canvas);if(!previewFrame)previewFrame=requestAnimationFrame(renderNextPreview);}observer.unobserve(canvas);
      }
    },{rootMargin:'200px'});
    document.querySelectorAll('[data-preview]').forEach(canvas=>observer.observe(canvas));
  }
  renderCards();
  return ()=>{observer?.disconnect();cancelAnimationFrame(previewFrame);previewQueue=[];previewRenderer?.dispose();};
}
