import dotenv from 'dotenv';
dotenv.config({path: '.env.local', quiet: true});
const pulledEnv = {};
dotenv.config({path: '.env.vercel.local', processEnv: pulledEnv, quiet: true});
for (const key of [
 'DATABASE_URL', 'POSTGRES_URL', 'GOOGLE_AI_API_KEY', 'GEMINI_API_KEY', 'GEMINI_MODEL', 'GOOGLE_CLIENT_ID',
 'RESEND_API_KEY', 'EMAIL_FROM', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM',
 'GMAIL_USER', 'GMAIL_APP_PASSWORD'
]) {
 if (process.env[key] === undefined && pulledEnv[key] !== undefined) process.env[key] = pulledEnv[key];
}
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import auth from './api/auth.js';
import documents from './api/documents.js';
import games from './api/games.js';
import live from './api/live.js';
import check from './api/check.js';
import records from './api/records.js';
import classes from './api/classes.js';
import generate from './api/generate.js';
import health from './api/health.js';
import admin from './api/admin.js';
import slides from './api/slides.js';
import sectionPage, { serveSectionPage } from './api/section.js';
import { sectionForPage } from './server/sections.js';
import { localAdminEnabled } from './server/local-admin.js';
const root=path.dirname(fileURLToPath(import.meta.url));
const slideEnv = {};
dotenv.config({path: path.join(root, 'slideai', '.env'), processEnv: slideEnv, quiet: true});
for (const [key, value] of Object.entries(slideEnv)) {
 if (/^ALEM_[A-Z0-9_]+$/.test(key) && process.env[key] === undefined) process.env[key] = value;
}
export const app=express();app.disable('x-powered-by');
app.use(express.json({limit:'3500kb',inflate:false}));
for(const [name,handler]of Object.entries({auth,documents,games,live,check,records,classes,generate,health,admin,slides,section:sectionPage}))app.all('/api/'+name,handler);
app.use('/api',(req,res)=>res.status(404).json({error:'API не найден.'}));
app.use((req, res, next) => {
 let decoded;
 try { decoded = decodeURIComponent(req.path); } catch { return res.sendStatus(400); }
 const page = path.posix.normalize(decoded.replaceAll('\\', '/')).match(/^\/([\w-]+)(?:\.html)?\/?$/i)?.[1]?.toLowerCase();
 if (sectionForPage(page)) return serveSectionPage(req, res, page);
 next();
});
app.use(['/server', '/scripts', '/tests', '/node_modules', '/test-results', '/slideai', '/dist'], (_req,res)=>res.sendStatus(404));
app.use((req,res,next)=>{if(/^\/(\.git|\.env|\.vercel)(\/|\.|$)/.test(req.path)||/^\/package(?:-lock)?\.json$/.test(req.path))return res.sendStatus(404);next();});
app.use(express.static(root,{dotfiles:'deny',index:'index.html'}));
app.use((error,req,res,next)=>res.status(error.status||500).json({error:error.status===413?'Слишком большой запрос.':'Не удалось обработать запрос.'}));
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const port = Number(process.env.PORT || 3000);
 const host = localAdminEnabled() ? '127.0.0.1' : undefined;
 app.listen(port, host, () => console.log('AshyqLab: http://localhost:' + port + ' · API + PostgreSQL'));
}
