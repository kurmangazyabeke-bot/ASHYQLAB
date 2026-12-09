import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { events,eras,sources,eraFor,visibleEvents,validYear,nearbyEvents,eventPeriod } from '../src/features/history/data.js';
import { createProjection,rings,pathFor } from '../src/features/history/geography.js';
import { settlementsAt,settlements,capitalFor,changesBetween,settlementSources } from '../src/features/history/settlements.js';
import { prepareCartography,snapshotFor,borderPathFor } from '../src/features/history/cartography.js';
import { journeys,journeyStep,comparisonMarkup } from '../src/features/history/exploration.js';
import { journeyPosition } from '../src/features/history/journey-guide.js';
import { readView,writeView } from '../src/features/history/view-state.js';
import { eventStories } from '../src/features/history/event-stories.js';
import { eventDetailMarkup,relatedEvents,yearContextMarkup } from '../src/features/history/reading-view.js';

test('Cartographic borders omit artificial regional crop edges and the terrain image matches its recorded frame',()=>{
 const polygon={type:'Feature',geometry:{type:'MultiPolygon',coordinates:[[[[44,37],[80,37],[80,55],[44,55],[44,37]]]]}};
 assert.equal(borderPathFor(polygon,point=>point),'M80.00,37.00L80.00,55.00M80.00,55.00L44.00,55.00');
 const metadata=JSON.parse(fs.readFileSync(new URL('../assets/history/terrain-metadata.json',import.meta.url)));
 assert.equal(metadata.license,'Public domain');assert.equal(metadata.sourceSha256.length,64);assert.deepEqual(metadata.frame,{x:-500,y:-350,width:2100,height:1350});assert.deepEqual(metadata.pixels,[3360,2160]);
 for(const file of ['terrain-relief.jpg','terrain-night.jpg'])assert.ok(fs.statSync(new URL('../assets/history/'+file,import.meta.url)).size>100000);
});

test('All map facts have translated extended records, valid related events and a source',()=>{
 assert.equal(Object.keys(eventStories).length,events.length);
 for(const event of events){const story=eventStories[event.id];assert.ok(story);assert.ok(story.related.length);assert.equal(relatedEvents(event).length,story.related.length);assert.ok(!story.related.includes(event.id));if(story.date)assert.equal(new Date(story.date).getUTCFullYear(),event.year);
  for(const lang of ['kk','ru','en']){assert.ok(story.context[lang].length>50);assert.ok(story.connection[lang].length>40);const html=eventDetailMarkup(event,event.year,lang);assert.ok(html.includes(sources[event.source][1]));assert.ok(!html.includes('undefined'));assert.ok(html.includes('data-read-event='));}
 }
});

test('City journey stops select a settlement that exists under the correct dated name',()=>{
 for(const year of journeys.cities){const position=journeyPosition('cities',year);assert.ok(settlementsAt(year).some(place=>place.id===position.place));}
 assert.equal(journeyPosition('cities',1925).place,'qyzylorda');
 assert.equal(journeyPosition('cities',1980).place,'aktau');
 assert.equal(journeyPosition('cities',1900).previous,undefined);
 assert.equal(journeyPosition('borders',2026).next,undefined);
 assert.equal(journeyPosition('cities',1950).next,1961);
 assert.equal(journeyPosition('free',1900),null);
});

test('Shared map views preserve their selected place, camera, filters and comparison without accepting invalid values',()=>{
 const query=writeView({year:1998,selected:'capital',compare:true,compareYear:1900,split:65,explore:'places',selectedPlace:'astana',journey:'cities',zoom:2.8,pan:[-240,70],layers:{zones:true,cities:true,routes:false,modern:false},scope:'all',category:'state',query:'Астана & карта'});
 const view=readView('?'+query);
 assert.equal(new URLSearchParams(query).get('compare'),'1900');assert.equal(view.place,'astana');assert.equal(view.explore,'places');assert.equal(view.split,65);assert.equal(view.zoom,2.8);assert.deepEqual(view.pan,[-240,70]);assert.equal(view.query,'Астана & карта');assert.equal(view.scope,'all');assert.equal(view.category,'state');assert.equal(view.layers.routes,false);
 const bad=readView('?zoom=999&px=Infinity&py=-99999&split=oops&view=bad&route=unknown&layers=broken');
 assert.equal(bad.zoom,5);assert.deepEqual(bad.pan,[0,-2600]);assert.equal(bad.split,50);assert.equal(bad.explore,'events');assert.equal(bad.journey,'free');assert.equal(bad.layers,null);
});
test('Guided routes terminate and comparison summaries preserve both historical names',()=>{
 assert.equal(journeyStep('cities',1900),1925);assert.equal(journeyStep('cities',2026),undefined);
 for(const route of Object.values(journeys))assert.deepEqual([...new Set(route)].sort((a,b)=>a-b),route);
 const html=comparisonMarkup(1900,1980,'ru');assert.ok(html.includes('Акмолинск'));assert.ok(html.includes('Целиноград'));assert.ok(html.includes('data-diff-place="astana"'));assert.ok(html.includes('выборке поселений'));
});
test('Every historical event has a cited source, a valid interval, coordinates and three translations',()=>{
 assert.equal(new Set(events.map(e=>e.id)).size,events.length);
 for(const era of eras)assert.ok(events.filter(event=>eraFor(event.year)===era).length>=3,era.id);
 for(const e of events){assert.ok(sources[e.source]?.[1].startsWith('https://'));assert.ok(e.year<=e.end);assert.ok(e.lon>=46&&e.lon<=88&&e.lat>=40&&e.lat<=56);assert.ok(['site','city','region'].includes(e.precision));for(const lang of ['ru','kk','en']){assert.ok(e.title[lang].length>5);assert.ok(e.body[lang].length>10);}}
});
test('Ancient years contain no future towns; names and capitals follow their dates',()=>{
 assert.deepEqual(settlementsAt(-1500).map(s=>s.id),['tanbaly-site']);
 assert.ok(settlementsAt(1200).some(s=>s.id==='otrar'));assert.ok(!settlementsAt(1800).some(s=>s.id==='otrar'));
 const astana=year=>settlementsAt(year).find(s=>s.id==='astana');assert.equal(astana(1800),undefined);
 assert.equal(astana(1900).currentName.ru,'Акмолинск');assert.equal(astana(1980).currentName.ru,'Целиноград');assert.equal(astana(1997).currentName.ru,'Акмола');assert.equal(astana(2020).currentName.ru,'Нур-Султан');assert.equal(astana(2026).currentName.ru,'Астана');
 assert.equal(capitalFor(-1500),null);assert.equal(capitalFor(1600),'turkestan');assert.equal(capitalFor(1921),'orenburg');assert.equal(capitalFor(1926),'qyzylorda');assert.equal(capitalFor(1980),'almaty');assert.equal(capitalFor(2000),'astana');
 assert.ok(changesBetween(1960,1961).renamed.some(s=>s.id==='astana'));assert.ok(changesBetween(1853,1854).appeared.some(s=>s.id==='almaty'));
 for(const s of settlements){assert.ok(settlementSources[s.source]);assert.ok(s.from<=s.to);assert.ok(s.names.every(n=>n.from>=s.from&&n.from<=s.to));}
});
test('Historical geometry changes between snapshots instead of recycling the modern outline',()=>{
 const geo=JSON.parse(fs.readFileSync(new URL('../assets/history/kazakhstan.geojson',import.meta.url))),data=JSON.parse(fs.readFileSync(new URL('../assets/history/polities/atlas.json',import.meta.url))),project=createProjection(geo),atlas=prepareCartography(data.snapshots,geo,project);
 assert.equal(data.snapshots.length,40);assert.equal(snapshotFor(data.snapshots,1601).snapshotYear,1600);assert.equal(snapshotFor(data.snapshots,1465).snapshotYear,1400);
 const a=atlas.layer(-1500),b=atlas.layer(1600),c=atlas.layer(2026);assert.notDeepEqual(a.features.map(f=>f.path),b.features.map(f=>f.path));assert.notDeepEqual(b.features.map(f=>f.path),c.features.map(f=>f.path));
 assert.ok(b.features.some(f=>f.properties.name==='Quazaq Khanate'));assert.ok(!a.features.some(f=>f.properties.name==='Kazakhstan'));assert.ok(c.features.some(f=>f.properties.name==='Kazakhstan'));
 assert.ok(atlas.layer(1465).features.some(f=>f.properties.editorial));assert.ok(!atlas.layer(1530).features.some(f=>f.properties.editorial));
 for(const snapshot of data.snapshots){assert.equal(snapshot.license,'GPL-3.0');assert.ok(snapshot.source.includes(data.revision));for(const feature of snapshot.features)for(const ring of feature.geometry.coordinates.flat()){assert.deepEqual(ring[0],ring.at(-1));for(const [lon,lat]of ring){assert.ok(lon>=44&&lon<=90&&lat>=37&&lat<=58);}}}
});
test('Era intervals have no gaps or overlaps and cover the selectable years',()=>{
 assert.equal(eras[0].from,-1500);assert.equal(eras.at(-1).to,2026);
 for(let i=1;i<eras.length;i++)assert.equal(eras[i].from,eras[i-1].to+1);
 assert.equal(eraFor(1465).id,'khanate');assert.equal(eraFor(1991).id,'independent');assert.equal(validYear('bad'),2026);assert.equal(validYear(-9999),-1500);assert.equal(validYear(9999),2026);
});
test('The timeline never displays future events and treats intervals as periods',()=>{
 for(const year of [-1500,-500,603,1219,1465,1731,1917,1925,1936,1991,2026])for(const e of visibleEvents(year,{scope:'all'}))assert.ok(e.year<=year);
 assert.ok(visibleEvents(1465).some(e=>e.id==='founding'));assert.ok(!visibleEvents(1464).some(e=>e.id==='founding'));
 assert.ok(visibleEvents(1970,{scope:'year'}).some(e=>e.id==='gold'));assert.ok(!visibleEvents(1971,{scope:'year'}).some(e=>e.id==='gold'));
 assert.deepEqual(visibleEvents(1997,{scope:'all',category:'science'}).map(e=>e.id),['academy','sputnik','gagarin','tereshkova']);assert.deepEqual(visibleEvents(1997,{scope:'all',query:'Гагарин'}).map(e=>e.id),['gagarin']);
});

test('An uncovered year links to dated context without adding future map markers',()=>{
 const year=2006,{previous,next}=nearbyEvents(year);
 assert.equal(previous.id,'aral');
 assert.equal(next.id,'saryarka');
 assert.equal(visibleEvents(year,{scope:'year'}).length,0);
 assert.ok(!visibleEvents(year,{scope:'all'}).some(event=>event.id===next.id));
 for(const lang of ['kk','ru','en']){
  const html=yearContextMarkup(year,eraFor(year),lang);
  assert.ok(html.includes(previous.title[lang])&&html.includes(next.title[lang]));
 }
 const berel=events.find(event=>event.id==='berel');
 assert.match(eventPeriod(berel,'ru'),/^≈/);
 assert.ok(visibleEvents(-350,{scope:'year',query:'Бұқтырма'}).includes(berel));
});
test('The map uses the complete attributed country boundary and one projection for markers and land',()=>{
 const geo=JSON.parse(fs.readFileSync(new URL('../assets/history/kazakhstan.geojson',import.meta.url))),metadata=JSON.parse(fs.readFileSync(new URL('../assets/history/boundary-metadata.json',import.meta.url))),project=createProjection(geo),points=rings(geo).flat();
 assert.ok(points.length>50000);assert.equal(metadata.boundaryISO,'KAZ');assert.ok(metadata.boundaryLicense.includes('Open Database'));
 for(const point of points){const [x,y]=project(point);assert.ok(Number.isFinite(x)&&Number.isFinite(y));assert.ok(x>=60&&x<=1040&&y>=80&&y<=580);}
 assert.ok(pathFor(geo,project).length>500000);const [astanaX,astanaY]=project([71.43,51.13]),[almatyX,almatyY]=project([76.95,43.25]);assert.ok(astanaY<almatyY&&astanaX<almatyX);
 const original=[71.43,51.13],restored=project.invert(project(original));original.forEach((value,i)=>assert.ok(Math.abs(value-restored[i])<1e-9));
});
