import { text,tr } from './i18n.js';
import { icon } from './icons.js';
export function microscopeMarkup(lang='kk'){
  const t=(kk,ru,en)=>text(tr(kk,ru,en),lang);
  return `<div class="microscope-viewer" data-microscope data-language="${lang}"><div class="microscope-glow"></div><span class="microscope-badge">${icon('flask')} ${t('3D МИКРОСКОП','3D МИКРОСКОП','3D MICROSCOPE')}</span><img class="microscope-fallback" src="assets/subjects/biology.jpg" alt="${t('Зертханалық микроскоп','Лабораторный микроскоп','Laboratory microscope')}" width="1280" height="853"><canvas class="microscope-canvas" tabindex="0" role="img" aria-label="${t('3D микроскоп. Айналдыру үшін сүйреңіз немесе бағыттау пернелерін пайдаланыңыз.','3D-микроскоп. Перетаскивайте или используйте стрелки для вращения.','3D microscope. Drag or use arrow keys to rotate.')}" aria-describedby="microscope-instructions"></canvas><div class="microscope-loading" role="status">${t('3D модель жүктелуде…','Загружается 3D-модель…','Loading the 3D model…')}</div><button class="microscope-fullscreen" type="button" data-microscope-action="fullscreen" aria-label="${t('Толық экран','На весь экран','Full screen')}" title="${t('Толық экран','На весь экран','Full screen')}">${icon('expand')}</button><div class="microscope-bottom"><span id="microscope-instructions" class="microscope-instructions">${icon('rotate')} ${t('Айналдыру үшін сүйреңіз','Перетащите, чтобы вращать','Drag to rotate')}</span><div class="microscope-tools"><button type="button" data-microscope-action="out" aria-label="${t('Кішірейту','Отдалить','Zoom out')}">−</button><button type="button" data-microscope-action="reset" aria-label="${t('Көріністі қалпына келтіру','Вернуть исходный ракурс','Reset view')}">${icon('reset')}</button><button type="button" data-microscope-action="in" aria-label="${t('Үлкейту','Приблизить','Zoom in')}">+</button></div></div></div>`;
}
export function localizeMicroscope(host,lang){
  const template=document.createElement('template');template.innerHTML=microscopeMarkup(lang);
  const translated=template.content.querySelector('[data-microscope]');host.dataset.language=lang;
  for(const selector of ['.microscope-badge','.microscope-instructions'])host.querySelector(selector).innerHTML=translated.querySelector(selector).innerHTML;
  host.querySelector('canvas').setAttribute('aria-label',translated.querySelector('canvas').getAttribute('aria-label'));
  host.querySelector('.microscope-fallback').alt=translated.querySelector('.microscope-fallback').alt;
  host.querySelectorAll('[data-microscope-action]').forEach(button=>{
    const source=translated.querySelector('[data-microscope-action="'+button.dataset.microscopeAction+'"]');
    const label=button.dataset.microscopeAction==='fullscreen'&&document.fullscreenElement===host?text(tr('Толық экраннан шығу','Выйти из полноэкранного режима','Exit full screen'),lang):source.getAttribute('aria-label');
    button.setAttribute('aria-label',label);if(button.hasAttribute('title'))button.title=label;
  });
  if(host.dataset.ready!=='true')host.querySelector('.microscope-loading').textContent=host.dataset.ready==='fallback'?text(tr('3D көрініс бұл құрылғыда қолжетімсіз','3D-просмотр недоступен на этом устройстве','3D viewing is unavailable on this device'),lang):translated.querySelector('.microscope-loading').textContent;
}
export function mountMicroscopes(root=document){
  let stopped=false;const disposers=[];
  for(const host of root.querySelectorAll('[data-microscope]')){
    import('./microscope3d.js').then(({createMicroscope})=>{
      if(stopped||!host.isConnected)return;
      try{disposers.push(createMicroscope(host));}catch{host.dataset.ready='fallback';host.querySelector('.microscope-loading').textContent=text(tr('3D көрініс бұл құрылғыда қолжетімсіз','3D-просмотр недоступен на этом устройстве','3D viewing is unavailable on this device'),host.dataset.language);}
    }).catch(()=>{if(host.isConnected){host.dataset.ready='fallback';host.querySelector('.microscope-loading').textContent=text(tr('3D модель жүктелмеді','Не удалось загрузить 3D-модель','The 3D model could not be loaded'),host.dataset.language);}});
  }
  return ()=>{stopped=true;disposers.forEach(dispose=>dispose());};
}
