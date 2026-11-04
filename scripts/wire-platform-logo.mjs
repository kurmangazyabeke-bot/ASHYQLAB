import fs from 'node:fs';
import path from 'node:path';
let changed=0;
function walk(dir){
 for(const item of fs.readdirSync(dir,{withFileTypes:true})){
  if(['node_modules','.git','assets','test-results','docs','scripts','tests'].includes(item.name))continue;
  const file=path.join(dir,item.name);if(item.isDirectory()){walk(file);continue;}
  if(!/\.(html|js|css)$/.test(item.name))continue;
  const source=fs.readFileSync(file,'utf8');let next=source.replaceAll('assets/logo.png','assets/logo-book.png');
  if(item.name.endsWith('.html'))next=next.replace(/<link\b[^>]*>/gi,tag=>{
   if(/\brel\s*=\s*(?:"(?:shortcut )?icon"|'(?:shortcut )?icon'|icon(?=\s|>))/i.test(tag))return tag.replaceAll('logo-book.png','favicon-book-32.png');
   if(/\brel\s*=\s*["']apple-touch-icon["']/i.test(tag))return tag.replaceAll('logo-book.png','apple-touch-book.png');
   return tag;
  });
  if(next!==source){fs.writeFileSync(file,next);changed++;}
 }
}
walk('.');console.log(`Updated logo references in ${changed} platform files.`);
