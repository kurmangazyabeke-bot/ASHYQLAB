import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config({path:'.env.local',quiet:true});dotenv.config({path:'.env.vercel.local',quiet:true});
const {query}=await import('../server/db.js');
const {ADMIN_LOGIN}=await import('../server/local-admin.js');
const base=process.env.LAB_BASE_URL||'http://localhost:3000',users=[],ids=[];
async function call(route,body,cookie='',extra={}){const response=await fetch(base+'/api/'+route,{method:'POST',headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{}),...extra},body:JSON.stringify(body)});return {status:response.status,data:await response.json(),cookie:response.headers.get('set-cookie')};}
try{
 assert.equal((await call('documents',{action:'list',userId:'guessed'})).status,401);
 assert.equal((await call('generate',{request:{contents:[]}})).status,401);
 for(let i=0;i<2;i++){
  const email='ashyq-test-'+randomUUID()+'@example.test',password=randomUUID()+'!';
  const result=await call('auth',{action:'register',name:'Cloud QA '+i,email,password});
  assert.equal(result.status,200);
  assert.equal(result.data.requiresOtp,true);
  assert.ok(result.data.challengeId);
  assert.ok(!result.cookie);
  assert.ok(result.data.devCode);
  assert.equal((await call('auth',{action:'verify_otp',challengeId:result.data.challengeId,code:'000000'})).status,400);
  const verified=await call('auth',{action:'verify_otp',challengeId:result.data.challengeId,code:result.data.devCode});
  assert.equal(verified.status,201);
  assert.ok(verified.cookie.includes('HttpOnly'));
  assert.ok(verified.cookie.includes('SameSite=Lax'));
  assert.ok(!('password_hash' in verified.data.user));
  users.push({id:verified.data.user.id,email,password,cookie:verified.cookie.split(';')[0]});
 }
 const [a,b]=users;
 assert.equal((await call('admin',{action:'list'},b.cookie)).status,403);
 assert.equal((await call('auth',{action:'profile',name:'  '},a.cookie)).status,400);
 assert.equal((await call('auth',{action:'profile',avatar:'data:image/svg+xml;base64,PHN2Zz4='},a.cookie)).status,400);
 assert.equal((await call('auth',{action:'profile',name:'Updated QA',avatarColor:'teal',school:'Test School'},a.cookie)).status,200);
 const updatedProfile=await call('auth',{action:'profile',subject:'Physics'},a.cookie);
 assert.equal(updatedProfile.data.user.name,'Updated QA');
 assert.equal(updatedProfile.data.user.school,'Test School');
 assert.equal(updatedProfile.data.user.avatarColor,'teal');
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
 const loginChallenge=await call('auth',{action:'login',email:a.email,password:a.password});assert.equal(loginChallenge.status,200);assert.equal(loginChallenge.data.requiresOtp,true);assert.ok(loginChallenge.data.challengeId);assert.ok(!loginChallenge.cookie);assert.ok(loginChallenge.data.devCode);const login=await call('auth',{action:'verify_otp',challengeId:loginChallenge.data.challengeId,code:loginChallenge.data.devCode});assert.equal(login.status,200);const newCookie=login.cookie.split(';')[0],loaded=await call('documents',{action:'get',docId},newCookie);assert.equal(loaded.data.doc.data.slides[0].points[0],'Persisted data');assert.equal((await call('games',{action:'list'},newCookie)).data.games.length,1);
 assert.equal((await call('documents',{action:'list'},newCookie,{Origin:'https://untrusted.example'})).status,403);
 await query(`INSERT INTO ashyq_works(id,owner_id,kind,title,payload,created_at,updated_at)
   SELECT $1 || '-' || seq::text,$1,'document','Archive ' || seq::text,'{}'::jsonb,$2,$2
   FROM generate_series(1,201) AS seq`,[a.id,Date.now()]);
 const firstPage=(await call('documents',{action:'list'},newCookie)).data;
 const lastPage=(await call('documents',{action:'list',after:firstPage.next},newCookie)).data;
 assert.equal(firstPage.docs.length,200);
 assert.equal(lastPage.docs.length,2);
 assert.equal(lastPage.next,null);
 assert.equal(new Set([...firstPage.docs,...lastPage.docs].map(doc=>doc.id)).size,202);
 assert.equal((await call('documents',{action:'list',after:firstPage.next},b.cookie)).data.docs.length,0);
 await call('auth',{action:'logout'},newCookie);assert.equal((await call('documents',{action:'list'},newCookie)).status,401);
 if (process.env.ASHYQ_LOCAL_ADMIN_PASSWORD && ['localhost', '127.0.0.1'].includes(new URL(base).hostname)) {
  const adminLogin = await call('auth', {action:'login', email:ADMIN_LOGIN.toUpperCase(), password:process.env.ASHYQ_LOCAL_ADMIN_PASSWORD});
  assert.equal(adminLogin.status,200);
  assert.equal(adminLogin.data.user.isAdmin,true);
  assert.equal(adminLogin.data.user.email,ADMIN_LOGIN);
  const adminCookie = adminLogin.cookie.split(';')[0];
  try {
   assert.equal((await call('admin',{action:'list'},adminCookie,{'X-Forwarded-For':'127.0.0.1'})).status,403);
   const {sections} = (await call('admin', {action:'maintenance'}, adminCookie)).data;
   if (!process.env.ASHYQ_TEST_SKIP_MAINTENANCE && sections.find(section=>section.id==='presentations')?.closed === false) {
    try {
     assert.equal((await call('admin',{action:'maintenance-save',section:'presentations',closed:true,minutes:30},b.cookie)).status,403);
     assert.equal((await call('admin',{action:'maintenance-save',section:'presentations',closed:true,minutes:-1},adminCookie)).status,400);
     assert.equal((await call('admin',{action:'maintenance-save',section:'presentations',closed:true,minutes:30},adminCookie)).status,200);
     const page = base + '/presentation.html?view=library';
     const guest = await fetch(page,{headers:{'Accept-Language':'ru'}});
     assert.equal(guest.status,503);
     assert.match(await guest.text(), /Раздел временно закрыт/);
     assert.ok(guest.headers.get('retry-after'));
     assert.equal((await fetch(page,{headers:{Cookie:a.cookie}})).status,503);
     assert.equal((await fetch(page,{headers:{Cookie:adminCookie}})).status,200);
     assert.equal((await fetch(base+'/api/slides?route=list',{headers:{Cookie:a.cookie}})).status,503);
     assert.equal((await call('documents',{action:'get',docId},a.cookie)).status,503);
     assert.equal((await fetch(base+'/docs.html')).status,200);
    } finally {
     assert.equal((await call('admin',{action:'maintenance-save',section:'presentations',closed:false},adminCookie)).status,200);
    }
    assert.equal((await fetch(base+'/presentation.html')).status,200);
   }
   const found = (await call('admin',{action:'list',search:a.email},adminCookie)).data.users;
   assert.equal(found.length,1);
   assert.equal(found[0].id,a.id);
   assert.equal(found[0].works,203);
   const details = (await call('admin',{action:'detail',userId:a.id},adminCookie)).data;
   assert.ok(details.user.lastLoginAt);
   assert.ok(!('password_hash' in details.user));
   assert.equal(details.records.find(record=>record.key==='lab:test').completed,true);
   assert.equal((await call('admin',{action:'work',userId:a.id,workId:docId},adminCookie)).data.work.kind,'presentation');
   assert.equal((await call('admin',{action:'work',userId:b.id,workId:docId},adminCookie)).status,404);
   assert.equal((await call('admin',{action:'profile',userId:a.id,subject:'Biology'},adminCookie)).data.user.subject,'Biology');
   assert.equal((await call('admin',{action:'status',userId:a.id,blocked:true},adminCookie)).status,200);
   assert.equal((await call('documents',{action:'list'},a.cookie)).status,401);
   assert.equal((await call('auth',{action:'login',email:a.email,password:a.password})).status,403);
   assert.equal((await call('admin',{action:'status',userId:a.id,blocked:false},adminCookie)).status,200);
   const unblockedLogin=await call('auth',{action:'login',email:a.email,password:a.password});
   assert.equal(unblockedLogin.status,200);
   assert.equal(unblockedLogin.data.requiresOtp,true);
   assert.equal((await call('auth',{action:'verify_otp',challengeId:unblockedLogin.data.challengeId,code:unblockedLogin.data.devCode})).status,200);
   console.log('PASS: local admin authorization, user analytics, private works, profile changes and session revocation');
  } finally {
   await call('auth',{action:'logout'},adminCookie);
  }
 }
 console.log('PASS: real Postgres registration/login, HttpOnly sessions, no passwordless bypass, owner isolation, presentation content, shared games, records, persistence, CSRF and logout');
}finally{for(const user of users){
 await query('DELETE FROM ashyq_admin_audit WHERE target_id=$1',[user.id]);
 await query('DELETE FROM ashyq_users WHERE id=$1 AND email=$2',[user.id,user.email]);
}}
