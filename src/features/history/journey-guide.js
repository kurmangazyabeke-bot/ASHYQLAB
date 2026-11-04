import { journeys } from './exploration.js';
import { eraFor, yearLabel } from './data.js';
import { settlementsAt } from './settlements.js';

const text = (lang, kk, ru, en) => ({ kk, ru, en })[lang];
const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cityStops = ['astana', 'qyzylorda', 'astana', 'aktau', 'astana', 'astana', 'astana', 'astana'];

export function journeyPosition(id, year) {
  const years = journeys[id];
  if (!years) return null;
  const index = years.indexOf(year);
  return {
    years, index,
    previous: years.findLast(value => value < year),
    next: years.find(value => value > year),
    place: id === 'cities' && index >= 0 ? cityStops[index] : null
  };
}

export function journeyMarkup(id, year, lang) {
  const position = journeyPosition(id, year);
  if (!position) return '';
  const { years, index, previous, next, place } = position;
  const city = place && settlementsAt(year).find(item => item.id === place);
  const name = city ? city.currentName[lang] : eraFor(year).name[lang];
  const phase = city?.names.findLast(item => item.from <= year);
  const subtitle = city
    ? text(lang, `${phase.from} жылдан бергі карта атауы. Оң жақ карточкада атаулар мен дереккөз бар.`, `Название на карте действует с ${phase.from} года. История названий и источник — в карточке города.`, `The mapped name dates from ${phase.from}. The city card contains its name history and source.`)
    : eraFor(year).summary[lang];
  const stopLabel = index < 0
    ? text(lang, 'Бағыттан тыс жыл', 'Год вне маршрута', 'Between route stops')
    : text(lang, `${index + 1} / ${years.length} аялдама`, `Остановка ${index + 1} из ${years.length}`, `Stop ${index + 1} of ${years.length}`);
  return `<div class="journey-story"><div class="journey-story-number" aria-hidden="true">${index < 0 ? '↗' : String(index + 1).padStart(2, '0')}</div><div class="journey-story-copy"><span>${text(lang, 'БАҒЫТ БОЙЫНША ЗЕРТТЕУ', 'ИССЛЕДОВАНИЕ ПО МАРШРУТУ', 'A GUIDED EXPLORATION')} · ${stopLabel}</span><h2>${escape(name)}</h2><p>${escape(subtitle)}</p></div><div class="journey-step-controls"><button data-journey-action="previous" ${previous === undefined ? 'disabled' : ''} aria-label="${text(lang, 'Алдыңғы аялдама', 'Предыдущая остановка', 'Previous stop')}">←</button><button data-journey-action="next" ${next === undefined ? 'disabled' : ''} aria-label="${text(lang, 'Келесі аялдама', 'Следующая остановка', 'Next stop')}">→</button></div></div><nav class="journey-stops" aria-label="${text(lang, 'Бағыт аялдамалары', 'Остановки маршрута', 'Journey stops')}">${years.map((value, i) => `<button data-journey-year="${value}" aria-current="${i === index ? 'step' : 'false'}"><i>${i + 1}</i><span>${yearLabel(value, lang)}</span></button>`).join('')}</nav>`;
}
