import { tr,text } from './i18n.js';
import { icon } from './icons.js';
const labels={home:tr('Басты','Главная','Home'),subjects:tr('Пәндер','Предметы','Subjects'),laboratories:tr('Зертханалар','Лаборатории','Laboratories'),slides:tr('Слайдтар','Презентации','Slides'),documents:tr('AI Құжаттар','AI Документы','AI Documents'),games:tr('Ойындар','Игры','Games')};
export function mountPlatformHeader(active){
  const header=document.querySelector('.lab-header');if(!header)return;
  const links=[['home','index.html','home'],['subjects','subjects.html','book'],['laboratories','laboratories.html','flask'],['slides','presentation.html','slides'],['documents','docs.html','document'],['games','studio.html','game']];
  if (!document.querySelector('script[src*="features/auth/auth.js"]')) { const script=document.createElement('script');script.src='src/features/auth/auth.js';document.body.append(script); }
  header.classList.add('platform-header');
  header.innerHTML=`<a href="index.html" class="brand platform-brand"><img src="assets/logo-book.png" alt=""><span>Ashyq<b>Lab</b></span></a><nav class="header-navigation" aria-label="AshyqLab">${links.map(([key,url,glyph])=>`<a class="header-link ${active===key?'active':''}" href="${url}" ${key==='subjects'?'id="subjects-link"':key==='laboratories'?'id="catalog-link"':''} ${active===key?'aria-current="page"':''}>${icon(glyph)}<span data-platform-label="${key}">${text(labels[key],'kk')}</span></a>`).join('')}</nav><div class="header-actions"><button id="theme-toggle" type="button" aria-label="Theme">${icon('moon')}</button><div class="languages" aria-label="Language"><button type="button" data-lang="ru">RU</button><button type="button" data-lang="kk">ҚАЗ</button><button type="button" data-lang="en">EN</button></div></div>`;
}
export function updatePlatformHeader(lang,theme){
  document.querySelectorAll('[data-platform-label]').forEach(el=>el.textContent=text(labels[el.dataset.platformLabel],lang));
  const button=document.querySelector('#theme-toggle');if(button){button.innerHTML=icon(theme==='dark'?'sun':'moon');button.setAttribute('aria-label',text(tr('Тақырыпты ауыстыру','Сменить тему','Switch theme'),lang));}
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#0b1020':'#ffffff');
}
