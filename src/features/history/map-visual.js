const t=(lang,kk,ru,en)=>({kk,ru,en})[lang];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rasterCache=new Map();
export async function embedMapRasters(svg){
 await Promise.all([...svg.querySelectorAll('image')].map(async node=>{
  const href=node.getAttribute('href');if(!href||href.startsWith('data:'))return;
  if(!rasterCache.has(href))rasterCache.set(href,fetch(href).then(response=>{if(!response.ok)throw Error('Terrain export: '+response.status);return response.blob();}).then(blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);})).catch(error=>{rasterCache.delete(href);throw error;}));
  node.setAttribute('href',await rasterCache.get(href));
 }));
}

export function createMapVisual({onNavigate,onSkinChange,onRead,onCategory,resolveHover}){
 const $=selector=>document.querySelector(selector),stage=$('#map-stage');let lang='kk',skin='terrain',zoom=1,pan=[0,0],overviewManual=false;
 const allowed=['terrain','political','paper'],requested=new URLSearchParams(location.search).get('map');
 try{skin=localStorage.getItem('ashyq-map-skin-v1')||skin;}catch{}
 if(allowed.includes(requested))skin=requested;if(!allowed.includes(skin))skin='terrain';
 function setSkin(value){skin=value;stage.dataset.skin=skin;$('#terrain-image').setAttribute('href',skin==='paper'?'assets/history/terrain-relief.jpg':'assets/history/terrain-night.jpg');$('#overview-terrain').setAttribute('href',$('#terrain-image').getAttribute('href'));stage.querySelectorAll('[data-map-skin]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mapSkin===skin)));try{localStorage.setItem('ashyq-map-skin-v1',skin);}catch{}}
 setSkin(skin);
 for(const button of stage.querySelectorAll('[data-map-skin]'))button.addEventListener('click',()=>{setSkin(button.dataset.mapSkin);onSkinChange();});
 $('#map-selection').addEventListener('click',onRead);
 $('#map-legend').addEventListener('click',event=>{const button=event.target.closest('[data-map-category]');if(button)onCategory(button.dataset.mapCategory);});
 function overviewLayout(){if(!overviewManual)$('#overview-toggle').setAttribute('aria-expanded',String(!matchMedia('(max-width:600px)').matches));}
 overviewLayout();window.addEventListener('resize',overviewLayout);
 $('#overview-toggle').addEventListener('click',()=>{overviewManual=true;$('#overview-toggle').setAttribute('aria-expanded',String($('#overview-toggle').getAttribute('aria-expanded')!=='true'));});
 $('#overview-map').addEventListener('click',event=>{const matrix=$('#overview-map').getScreenCTM();if(matrix){const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());onNavigate([point.x,point.y],Math.max(zoom,1.65));}});
 $('#overview-map').addEventListener('keydown',event=>{const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(!directions[event.key])return;event.preventDefault();const direction=directions[event.key];onNavigate([550-pan[0]/zoom+direction[0]*130/zoom,325-pan[1]/zoom+direction[1]*90/zoom],Math.max(zoom,1.65));});
 function hideTooltip(){$('#map-tooltip').hidden=true;}
 function showTooltip(target,x,y){if(matchMedia('(hover:none)').matches)return;const content=resolveHover(target);if(!content){hideTooltip();return;}const tip=$('#map-tooltip');tip.innerHTML=`<span>${esc(content.caption)}</span><strong>${esc(content.title)}</strong><small>${esc(content.subtitle)}</small>`;tip.hidden=false;const rect=stage.getBoundingClientRect();tip.style.left=Math.max(10,Math.min(rect.width-tip.offsetWidth-10,x-rect.left+16))+'px';tip.style.top=Math.max(66,Math.min(rect.height-tip.offsetHeight-15,y-rect.top+16))+'px';}
 $('#history-map').addEventListener('pointermove',event=>{if(event.buttons)return hideTooltip();const target=event.target.closest('[data-event],[data-place],[data-polity]');if(target)showTooltip(target,event.clientX,event.clientY);else hideTooltip();});
 $('#history-map').addEventListener('focusin',event=>{const target=event.target.closest('[data-event],[data-place],[data-polity]');if(target){const rect=target.getBoundingClientRect();showTooltip(target,rect.x+rect.width/2,rect.y+Math.min(30,rect.height));}});
 for(const name of ['pointerleave','pointerdown','focusout'])$('#history-map').addEventListener(name,hideTooltip);
 function render({language,features,selection,category,categories,categoryColors,visible}){
  lang=language;const names={terrain:t(lang,'Рельеф','Рельеф','Terrain'),political:t(lang,'Саяси','Политическая','Political'),paper:t(lang,'Атлас','Бумага','Paper')};
  stage.querySelectorAll('[data-map-skin] span').forEach(span=>span.textContent=names[span.parentElement.dataset.mapSkin]);
  $('#map-style-label').textContent=t(lang,'КАРТА КӨРІНІСІ','ВИД КАРТЫ','MAP STYLE');
  $('#overview-toggle span').textContent=t(lang,'Шолу картасы','Обзор карты','Overview');$('#overview-map').setAttribute('aria-label',t(lang,'Картада жылжу үшін басыңыз немесе бағыт пернелерін қолданыңыз','Нажмите или используйте стрелки для перемещения по карте','Click or use arrow keys to navigate the map'));
  $('#overview-geography').innerHTML=features.map(feature=>`<path d="${feature.path}" fill="${feature.properties.name==='Kazakhstan'?'#d6b66c':'#91aaa2'}" fill-opacity=".4"/>`).join('');
  const badge=$('#map-selection');badge.hidden=!selection;if(selection)badge.innerHTML=`<span class="map-selection-icon" aria-hidden="true">${selection.icon||'⌖'}</span><span><small>${esc(selection.caption)}</small><strong>${esc(selection.title)}</strong></span><b aria-hidden="true">↗</b>`;
  $('#map-legend').innerHTML=`<span class="map-legend-label">${t(lang,'КАРТА АҢЫЗЫ','ЛЕГЕНДА КАРТЫ','MAP KEY')}</span>`+Object.entries(categories).filter(([id])=>visible.some(event=>event.category===id)||category===id).map(([id,name])=>`<button data-map-category="${id}" aria-pressed="${category===id}" style="--legend-color:${categoryColors[id]}"><i></i>${esc(name[lang])}</button>`).join('')+`<span class="map-symbol-key"><i>★</i>${t(lang,'астана','столица','capital')} <i>◇</i>${t(lang,'мұра','наследие','heritage')}</span>`;
  $('#map-relief-credit').textContent=t(lang,'Рельеф · Natural Earth','Рельеф · Natural Earth','Relief · Natural Earth');
  $('#relief-method-copy').textContent=t(lang,'Табиғи негіз: Natural Earth II, 1:50 млн, public domain. Рельеф барлық дәуірге ортақ; тарихи жағалау өзгерістері модельденбейді.','Природная подложка: Natural Earth II, 1:50 млн, public domain. Рельеф общий для всех эпох; исторические изменения береговой линии не моделируются.','Physical background: Natural Earth II, 1:50 million, public domain. It is shared across eras; historical shoreline changes are not modelled.');
  hideTooltip();
 }
 function updateCamera(nextZoom,nextPan){zoom=nextZoom;pan=nextPan;const rect=$('#overview-viewport');rect.setAttribute('x',550+(-550-pan[0])/zoom);rect.setAttribute('y',325+(-325-pan[1])/zoom);rect.setAttribute('width',1100/zoom);rect.setAttribute('height',650/zoom);$('#map-zoom-level').textContent=zoom.toFixed(1)+'×';}
 return {render,updateCamera,getSkin:()=>skin};
}
