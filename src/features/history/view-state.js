const clamp = (value, min, max, fallback) => {
  if (value === null || value === undefined || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
};
const oneOf = (value, options, fallback) => options.includes(value) ? value : fallback;

export function readView(search) {
  const params = new URLSearchParams(search);
  const zoom = clamp(params.get('zoom'), 1, 5, 1);
  return {
    explore: oneOf(params.get('view'), ['events', 'places', 'territories'], 'events'),
    place: params.get('place'), polity: params.get('polity'),
    journey: oneOf(params.get('route'), ['free', 'cities', 'borders'], 'free'),
    split: clamp(params.get('split'), 10, 90, 50), zoom,
    pan: [clamp(params.get('px'), -1100 * (zoom - 1), 1100 * (zoom - 1), 0), clamp(params.get('py'), -650 * (zoom - 1), 650 * (zoom - 1), 0)],
    layers: /^[01]{4}$/.test(params.get('layers') || '') ? Object.fromEntries(['zones', 'cities', 'routes', 'modern'].map((key, index) => [key, params.get('layers')[index] === '1'])) : null,
    scope: oneOf(params.get('scope'), ['era', 'all', 'year'], null),
    category: params.get('category'), query: (params.get('q') || '').slice(0, 120)
  };
}

export function writeView(state) {
  const params = new URLSearchParams({ year: state.year });
  if (state.selected) params.set('event', state.selected);
  if (['terrain','political','paper'].includes(state.skin)) params.set('map',state.skin);
  if (state.detailContext === 'era') params.set('read', 'era');
  if (state.compare) { params.set('compare', state.compareYear); params.set('split', state.split); }
  if (state.explore !== 'events') params.set('view', state.explore);
  if (state.explore === 'places' && state.selectedPlace) params.set('place', state.selectedPlace);
  if (state.explore === 'territories' && state.selectedPolity) params.set('polity', state.selectedPolity);
  if (state.journey !== 'free') params.set('route', state.journey);
  if (state.zoom !== 1) {
    params.set('zoom', Number(state.zoom.toFixed(3)));
    params.set('px', Number(state.pan[0].toFixed(2)));
    params.set('py', Number(state.pan[1].toFixed(2)));
  }
  params.set('layers', ['zones', 'cities', 'routes', 'modern'].map(key => state.layers[key] ? '1' : '0').join(''));
  if (state.scope !== 'era') params.set('scope', state.scope);
  if (state.category !== 'all') params.set('category', state.category);
  if (state.query) params.set('q', state.query);
  return params.toString();
}
