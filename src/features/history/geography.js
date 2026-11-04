// Albers equal-area conic projection, standard parallels 42° / 53° N.
const rad=Math.PI/180,n=(Math.sin(42*rad)+Math.sin(53*rad))/2,C=Math.cos(42*rad)**2+2*n*Math.sin(42*rad),rho0=Math.sqrt(C-2*n*Math.sin(48*rad))/n;
const raw=([lon,lat])=>{const rho=Math.sqrt(C-2*n*Math.sin(lat*rad))/n,theta=n*(lon-67)*rad;return [rho*Math.sin(theta),rho*Math.cos(theta)-rho0];};
export function rings(geo){const all=geo.type==='FeatureCollection'?geo.features:geo.type==='Feature'?[geo]:[{geometry:geo}];return all.flatMap(f=>f.geometry.type==='MultiPolygon'?f.geometry.coordinates.flat():f.geometry.coordinates);}
export function createProjection(geo){const points=rings(geo).flat().map(raw),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(960/(maxX-minX),470/(maxY-minY)),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
 const project=point=>{const [x,y]=raw(point);return [550+(x-cx)*scale,330+(y-cy)*scale];};
 project.invert=([px,py])=>{const x=(px-550)/scale+cx,y=(py-330)/scale+cy+rho0,rho=Math.hypot(x,y),theta=Math.atan2(x,y);return [67+theta/n/rad,Math.asin((C-(rho*n)**2)/(2*n))/rad];};return project;
}
export const pathFor=(geo,project)=>rings(geo).map(ring=>ring.map((p,i)=>(i?'L':'M')+project(p).map(v=>v.toFixed(2)).join(',')).join('')+'Z').join('');
export const routePath=(points,project)=>points.map((p,i)=>(i?'L':'M')+project(p).map(v=>v.toFixed(1)).join(',')).join('');
export const cities=[['Астана',71.43,51.13],['Алматы',76.95,43.25],['Түркістан',68.27,43.30],['Семей',80.25,50.41],['Атырау',51.92,47.10],['Ақтау',51.17,43.65],['Қызылорда',65.50,44.85],['Қостанай',63.62,53.21],['Қарағанды',73.10,49.80],['Өскемен',82.61,49.95],['Орал',51.37,51.23],['Павлодар',76.97,52.29],['Орынбор',55.10,51.77]];
// Illustrative connection network, not a surveyed caravan road alignment.
export const silkRoute=[[68.30,42.85],[69.77,42.30],[71.37,42.90],[73.7,43.1],[76.95,43.25],[77.24,43.30],[80.25,45.65]];
