import { subjects } from './catalog.js';
import { tr,text } from './i18n.js';
import { subjectPhoto,photoCreditsLabel } from './photos.js';
import { icon } from './icons.js';
import { esc } from './ui.js';
import { mountPlatformHeader,updatePlatformHeader } from './platform-header.js';
mountPlatformHeader('subjects');
let lang='kk',theme='light';
try{lang=localStorage.getItem('vsh-lang')||lang;theme=localStorage.getItem('vsh-theme')||theme;}catch{}
if(!['kk','ru','en'].includes(lang))lang='kk';if(!['light','dark'].includes(theme))theme='light';
const response=await fetch('assets/subjects/credits.json');
const credits=await response.json();
function render(){
  document.documentElement.lang=lang;document.documentElement.dataset.theme=theme;
  document.title=photoCreditsLabel(lang)+' — AshyqLab';
  updatePlatformHeader(lang,theme);
  document.querySelector('#theme-toggle').innerHTML=icon(theme==='light'?'moon':'sun');
  document.querySelectorAll('[data-lang]').forEach(b=>{b.classList.toggle('active',b.dataset.lang===lang);b.setAttribute('aria-pressed',String(b.dataset.lang===lang));});
  document.querySelector('#main').innerHTML=`<section class="credits-intro"><a class="credits-back" href="subjects.html">${icon('back')}${text(tr('Пәндерге оралу','Вернуться к предметам','Back to subjects'),lang)}</a><span class="eyebrow">ASHYQLAB / PHOTOGRAPHY</span><h1>${photoCreditsLabel(lang)}</h1><p>${text(tr('Ғылымға, тілге және жаңа идеяларға жақынырақ қарауға мүмкіндік беретін фотосуреттер мен олардың авторлары.','Фотографии и их авторы, которые помогают ближе познакомиться с наукой, языками и новыми идеями.','The photographs and photographers that bring science, languages and new ideas a little closer.'),lang)}</p></section><div class="credits-grid">${credits.filter(c=>subjects[c.id]).map(c=>`<article class="credit-card">${subjectPhoto(c.id,lang)}<div><span class="eyebrow">${esc(c.id.toUpperCase())}</span><h2>${esc(text(subjects[c.id].name,lang))}</h2><p>${esc(c.title)}</p><p class="credit-author">© ${esc(c.author)}</p><div class="credit-links"><a href="${esc(c.source)}" target="_blank" rel="noopener">${text(tr('Түпнұсқа','Источник фото','Original photo'),lang)} ${icon('arrow')}</a><a href="${esc(c.licenseUrl)}" target="_blank" rel="noopener">${esc(c.license)} ${icon('arrow')}</a></div>${c.id==='kazakh'?`<small class="credit-license-note">${text(tr('Мұқабаға көрсету үшін ғана қиылған.','Кадрируется только при отображении в обложке.','Cropped only when displayed as a cover.'),lang)}</small>`:''}</div></article>`).join('')}</div><p class="credits-footnote">AshyqLab · Created by Kurmangazy Abduali</p>`;
}
function save(key,value){try{localStorage.setItem(key,value);}catch{}}
document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{lang=b.dataset.lang;save('vsh-lang',lang);render();}));
document.querySelector('#theme-toggle').addEventListener('click',()=>{theme=theme==='light'?'dark':'light';save('vsh-theme',theme);render();});
render();
