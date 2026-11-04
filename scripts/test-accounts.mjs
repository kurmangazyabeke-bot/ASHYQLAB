import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config({path:'.env.local',quiet:true});dotenv.config({path:'.env.vercel.local',quiet:true});
const {query}=await import('../server/db.js');
const base=process.env.LAB_BASE_URL||'http://localhost:3000',users=[],ids=[];
async function call(route,body,cookie='',extra={}){const response=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...extra},body:JSON.stringify(body)});return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')};}
try{
 assert.equal((await call('documents',{action:'list',userId:'guessed'})).status,401);
 assert.equal((await call('generate',{request:{contents:[]}})).status,401);
 for(let i=0;i<2;i++){const email='ashyq-test-'+randomUUID()+'@example.test',password=randomUUID()+'!';const result=await call('auth',{action:'register',name:'Cloud QA '+i,email,password});assert.equal(result.status,201);assert.ok(result.cookie.includes('HttpOnly'));assert.ok(result.cookie.includes('SameSite=Lax'));assert.ok(!('password_hash' in result.data.user));users.push({id:result.data.user.id,email,password,cookie:result.cookie.split(';')[0]});}
 const [a,b]=users;
 assert.equal((await call('auth',{action:'login',email:a.email})).status,400);
 assert.equal((await call('auth',{action:'login',email:a.email,password:'incorrect-password'})).status,401);
 assert.equal((await call('auth',{action:'google_auth',email:a.email,user:{email:a.email}})).status>=400,true);
 const docId=randomUUID();ids.push(docId);const saved=await call('documents',{action:'save',userId:b.id,doc:{id:docId,title:'Physics cloud deck',docType:'presentation',data:{title:'Real deck',slides:[{title:'First slide',points:['Persisted data']}]},html:'<h1>Hello</h1><script>bad()</script><img src="x" onerror="bad()">'}},a.cookie);assert.equal(saved.status,200);assert.equal(saved.data.doc.userId,a.id);assert.ok(!saved.data.doc.html.includes('script'));assert.ok(!saved.data.doc.html.includes('onerror'));
 assert.equal((await call('documents',{action:'get',docId},b.cookie)).status,404);
 assert.equal((await call('documents',{action:'delete',docId,userId:a.id},b.cookie)).status,404);
 assert.equal((await call('documents',{action:'save',doc:{id:docId,title:'stolen'}},b.cookie)).status,404);
 const gameId=randomUUID();ids.push(gameId);const game=await call('games',{action:'save',game:{id:gameId,title:'Cloud quiz',template:'quiz',items:[{q:'2+2',ans:['3','4'],correct:1}]}},a.cookie);assert.equal(game.status,200);
 assert.equal((await call('games',{action:'get',gameId})).status,404);
 const shared=await call('games',{action:'share',gameId},a.cookie);assert.equal(shared.status,200);assert.equal((await call('games',{action:'get',gameId,shareToken:shared.data.shareToken})).data.game.title,'Cloud quiz');
 assert.equal((await call('records',{action:'save',key:'lab:test',value:{completed:true}},a.cookie)).status,200);assert.equal((await call('records',{action:'list'},b.cookie)).data.records.length,0);
 const login=await call('auth',{action:'login',email:a.email,password:a.password});assert.equal(login.status,200);const newCookie=login.cookie.split(';')[0],loaded=await call('documents',{action:'get',docId},newCookie);assert.equal(loaded.data.doc.data.slides[0].points[0],'Persisted data');assert.equal((await call('games',{action:'list'},newCookie)).data.games.length,1);
 assert.equal((await call('documents',{action:'list'},newCookie,{Origin:'https://untrusted.example'})).status,403);
 await call('auth',{action:'logout'},newCookie);assert.equal((await call('documents',{action:'list'},newCookie)).status,401);
 console.log('PASS: real Postgres registration/login, HttpOnly sessions, no passwordless bypass, owner isolation, presentation content, shared games, records, persistence, CSRF and logout');
}finally{for(const user of users)await query('DELETE FROM ashyq_users WHERE id=$1 AND email=$2',[user.id,user.email]);}
