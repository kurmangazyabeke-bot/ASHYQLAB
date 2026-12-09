import { events, eras, sources, categories, categoryColors, eraFor, yearLabel, eventPeriod, nearbyEvents } from './data.js';
import { eventStories,eventPlaceLabel } from './event-stories.js';
import { copy } from './copy.js';
import { eraNotes } from './chronicle.js';

const t=(lang,kk,ru,en)=>({kk,ru,en})[lang];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const period=eventPeriod;
const date=(event,lang)=>eventStories[event.id]?.date?new Intl.DateTimeFormat({kk:'kk-KZ',ru:'ru-RU',en:'en-GB'}[lang],{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(eventStories[event.id].date+'T12:00:00Z')):period(event,lang);

export function relatedEvents(event){return (eventStories[event.id]?.related||[]).map(id=>events.find(item=>item.id===id)).filter(Boolean);}

function linkedEvent(event,lang){
 return `<button data-read-event="${event.id}" aria-controls="event-detail"><time>${esc(period(event,lang))}</time><span>${esc(event.title[lang])}<small>${esc(eventPlaceLabel(event,lang))}</small></span><b aria-hidden="true">↗</b></button>`;
}

export function yearContextMarkup(year,era,lang){
 const {previous,next}=nearbyEvents(year);
 const links=[
  [previous,t(lang,'Осы жылға дейін','До выбранного года','Before this year')],
  [next,t(lang,'Осы жылдан кейін','После выбранного года','After this year')]
 ].filter(([event])=>event);
 return `<div class="year-context-copy"><p>${esc(era.name[lang])}</p>
 <h3 id="year-context-title">${esc(yearLabel(year,lang))} · ${t(lang,'Дәуір аясында','Контекст года','Year in context')}</h3>
 <p>${t(lang,'Бұл жылға атласта жеке жазба жоқ.','В атласе нет отдельной записи за этот год.','The atlas has no separate record for this year.')} ${esc(eraNotes[era.id][lang])}</p></div>
 <div class="year-context-links chronicle-links">${links.map(([event,heading])=>`<div><small>${esc(heading)}</small>${linkedEvent(event,lang)}</div>`).join('')}</div>`;
}

export function eventDetailMarkup(event,year,lang){
 const story=eventStories[event.id],era=eraFor(event.year),source=sources[event.source],related=relatedEvents(event);
 return `<header class="reader-hero" style="--fact-accent:${categoryColors[event.category]}"><div class="reader-hero-content"><div class="detail-kicker"><span class="reader-category-symbol" aria-hidden="true">${{state:'⚑',culture:'◇',conflict:'⤨',society:'◎',science:'✧'}[event.category]}</span>${esc(categories[event.category][lang])}<span class="reader-index">${String(events.indexOf(event)+1).padStart(2,'0')} / ${events.length}</span></div><div class="detail-year">${esc(date(event,lang))}</div><h2>${esc(event.title[lang])}</h2><p class="detail-body reader-lead">${esc(event.body[lang])}</p></div><div class="reader-date-art" aria-hidden="true"><span>${event.year<0?Math.abs(event.year):event.year}</span><i></i><small>${event.year<0?'BCE':'KAZAKHSTAN / HISTORY'}</small></div></header>
 <div class="reader-fact-strip"><div><span>01</span><p><small>${t(lang,'УАҚЫТ','ВРЕМЯ','WHEN')}</small><strong>${esc(date(event,lang))}</strong></p></div><div><span>02</span><p><small>${t(lang,'ОРЫН','МЕСТО','WHERE')}</small><strong>${esc(eventPlaceLabel(event,lang))}</strong></p></div><div><span>03</span><p><small>${t(lang,'ДӘУІР','ЭПОХА','ERA')}</small><strong>${esc(era.name[lang])}</strong></p></div></div>
 <div class="reader-columns"><div class="reader-prose"><section><div class="reader-section-label">01 / ${t(lang,'ТАРИХИ КОНТЕКСТ','ИСТОРИЧЕСКИЙ КОНТЕКСТ','HISTORICAL CONTEXT')}</div><h3>${t(lang,'Оқиғаны кеңірек қарастырайық','Подробнее о событии','A closer look at the event')}</h3><p>${esc(story.context[lang])}</p></section><section class="reader-connection"><div class="reader-section-label">02 / ${t(lang,'НАЗАР АУДАРЫҢЫЗ','НА ЧТО ОБРАТИТЬ ВНИМАНИЕ','A CLOSER READING')}</div><p>${esc(story.connection[lang])}</p></section><section class="reader-related"><div class="reader-section-label">03 / ${t(lang,'БАЙЛАНЫСТЫ ОҚИҒАЛАР','СВЯЗАННЫЕ СОБЫТИЯ','CONNECTED EVENTS')}</div><div class="chronicle-links">${related.map(item=>linkedEvent(item,lang)).join('')}</div></section></div><aside class="reader-evidence"><div class="reader-evidence-title"><span aria-hidden="true">⌖</span><h3>${t(lang,'Картадағы орын','Место на карте','Location on the map')}</h3></div><div class="detail-location"><small>${copy.location[lang]}</small><p>${copy[event.precision][lang]}</p><code>${event.lat.toFixed(3)}° N · ${event.lon.toFixed(3)}° E</code></div><div class="reader-source"><small>${t(lang,'ДЕРЕККӨЗМЕН САЛЫСТЫРЫҢЫЗ','СВЕРЬТЕСЬ С ИСТОЧНИКОМ','CHECK THE SOURCE')}</small><a class="source-button" href="${esc(source[1])}" target="_blank" rel="noopener">${esc(source[0])}<span aria-hidden="true">↗</span></a><p>${t(lang,'Сілтеме даталар мен тарихи мәліметтерді өзіңіз тексеруге мүмкіндік береді.','Откройте материал, чтобы проверить датировку и исторические сведения.','Open the material to check the dates and historical information.')}</p></div><div class="detail-actions"><button data-jump="${event.year}">${copy.jump[lang]} →</button><button id="share-event">${copy.share[lang]} ↗</button></div></aside></div>`;
}

export function eraDetailMarkup(era,year,lang){
 const items=events.filter(event=>event.year<=era.to&&event.end>=era.from),refs=[...new Set(items.map(item=>item.source))];
 return `<header class="reader-hero era-reader-hero" style="--fact-accent:${era.color}"><div class="reader-hero-content"><div class="detail-kicker">${t(lang,'ДӘУІРГЕ ШОЛУ','ОБЗОР ЭПОХИ','ERA OVERVIEW')}</div><div class="detail-year">${yearLabel(era.from,lang)} — ${yearLabel(era.to,lang)}</div><h2>${esc(era.name[lang])}</h2><p class="detail-body reader-lead">${esc(era.summary[lang])}</p></div><div class="reader-date-art" aria-hidden="true"><span>${String(eras.indexOf(era)+1).padStart(2,'0')}</span><i></i><small>ASHYQLAB / ATLAS</small></div></header><div class="reader-columns"><div class="reader-prose"><section><div class="reader-section-label">${t(lang,'ДӘУІРДІ ЗЕРТТЕУ','ИССЛЕДУЙТЕ ЭПОХУ','EXPLORE THIS ERA')}</div><h3>${esc(era.subtitle[lang])}</h3><p>${esc(eraNotes[era.id][lang])}</p><p>${t(lang,'Төмендегі оқиғаны таңдаңыз: карта оның жылына ауысып, толық карточка ашылады. Шкаладағы кезеңдер — оқу кезеңдеуі; олар мемлекет шекараларының өзгеруімен әрдайым сәйкес келмейді.','Выберите событие ниже: карта перейдёт к его году и откроет подробный материал. Границы эпох обозначают учебную периодизацию и не всегда совпадают с изменениями государственных границ.','Choose an event below to move the map to its year and open its detailed record. Era boundaries are a teaching framework and do not always coincide with changes in political borders.')}</p></section><div class="chronicle-links">${items.map(item=>linkedEvent(item,lang)).join('')}</div></div><aside class="reader-evidence"><h3>${t(lang,'Дереккөздер','Источники эпохи','Era sources')}</h3><div class="era-reader-sources">${refs.map(id=>`<a href="${esc(sources[id][1])}" target="_blank" rel="noopener">${esc(sources[id][0])} ↗</a>`).join('')}</div><p class="reader-era-note">${t(lang,'Кейбір оқиғалар бірнеше дәуірді қамтитын ұзақ үдерістерді көрсетеді.','Некоторые карточки описывают длительные процессы, охватывающие несколько эпох.','Some records describe long processes that span more than one era.')}</p></aside></div>`;
}

export function eventTimelineMarkup(visible,selected,lang){
 return visible.length?visible.map(event=>`<button class="fact-timeline-card" data-timeline-event="${event.id}" aria-controls="event-detail" aria-pressed="${selected===event.id}" style="--fact-accent:${categoryColors[event.category]}"><span class="fact-timeline-date"><i></i>${esc(period(event,lang))}<b aria-hidden="true">↗</b></span><strong>${esc(event.title[lang])}</strong><small>${esc(eventPlaceLabel(event,lang))}</small><span class="fact-timeline-open">${t(lang,'Толық оқу','Читать подробнее','Read the full record')} →</span></button>`).join(''):`<p class="timeline-empty">${copy.empty[lang]}</p>`;
}
