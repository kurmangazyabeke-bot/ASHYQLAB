import fs from 'node:fs';
import path from 'node:path';
import { sectionForPage } from '../server/sections.js';
await import('./build-server.mjs');
await import('./build-slideai.mjs');
const root=process.cwd(),output=path.resolve(root,'dist');
if(output!==path.join(root,'dist'))throw Error('Invalid build directory');
fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});
for(const entry of fs.readdirSync(root,{withFileTypes:true})){
 if(entry.isDirectory()&&['assets','src','docs'].includes(entry.name))fs.cpSync(path.join(root,entry.name),path.join(output,entry.name),{recursive:true});
 else if(entry.isFile()&&/\.(html|css|js|png|jpg|jpeg|svg|ico|glb|gltf|webp|txt|webmanifest)$/.test(entry.name)&&entry.name!=='server.js'&&!(entry.name.endsWith('.html')&&sectionForPage(path.basename(entry.name,'.html'))))fs.copyFileSync(path.join(root,entry.name),path.join(output,entry.name));
}
console.log('Static site prepared in dist; server source, credentials and development files excluded.');
