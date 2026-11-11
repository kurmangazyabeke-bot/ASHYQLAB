import { randomUUID, timingSafeEqual } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { query,limited,ready } from '../server/db.js';
import { api,currentUser,publicUser,establishSession,setSessionCookie,cookieToken,hash,hashPassword,verifyPassword,failure } from '../server/security.js';
import { HOSTED_ADMIN_ID, LOCAL_ADMIN_ID, LOCAL_ADMIN_NAME, hostedAdminEnabled, localAdminAllowed } from '../server/local-admin.js';
import { updateProfile } from '../server/profile.js';

export default api(async(req,res)=>{
 const {action}=req.body;
 if(req.method==='GET')return res.json({googleClientId:process.env.GOOGLE_CLIENT_ID||''});
 if(action==='session'){const user=await currentUser(req,false);return res.json({user:user?publicUser(user):null});}
 if(action==='logout'){const token=cookieToken(req);if(token)await query('DELETE FROM ashyq_sessions WHERE token_hash=$1',[hash(token)]);setSessionCookie(res,'',0);return res.json({ok:true});}
 if (action === 'profile') {
  return res.json({user: await updateProfile(await currentUser(req), req.body)});
 }
 await ready();await limited('auth:'+hash(req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown'),30,900000);
 const login = String(req.body.email || '').trim();
 if (action === 'login' && login.toUpperCase() === LOCAL_ADMIN_NAME) {
  const password = String(req.body.password || '');
  const hosted = hostedAdminEnabled();
  const accepted = password.length <= 128 && (hosted
   ? password.length >= 16 && await verifyPassword(password, process.env.ASHYQ_ADMIN_PASSWORD_HASH)
   : localAdminAllowed(req) && timingSafeEqual(
     Buffer.from(hash(password), 'hex'), Buffer.from(hash(process.env.ASHYQ_LOCAL_ADMIN_PASSWORD), 'hex')
   ));
  if (!accepted) throw failure(401, 'Неверный логин или пароль.');
  const [admin] = await query(
   `INSERT INTO ashyq_users(id,email,name,created_at) VALUES($1,$2,$3,$4)
    ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name RETURNING *`,
   [hosted ? HOSTED_ADMIN_ID : LOCAL_ADMIN_ID, hosted ? 'ayali@ashyqlab.invalid' : 'ayali@localhost', LOCAL_ADMIN_NAME, Date.now()]
  );
  return res.json({user: await establishSession(admin, res)});
 }
 if(action==='google_auth'){
  if(!process.env.GOOGLE_CLIENT_ID)throw failure(503,'Вход через Google пока не настроен. Используйте почту и пароль.');
  let payload;try{const ticket=await new OAuth2Client(process.env.GOOGLE_CLIENT_ID).verifyIdToken({idToken:String(req.body.credential||''),audience:process.env.GOOGLE_CLIENT_ID});payload=ticket.getPayload();}catch{throw failure(401,'Не удалось подтвердить Google-аккаунт.');}
  if(!payload.email_verified)throw failure(401,'Подтвердите электронную почту в Google.');
  const email=payload.email.toLowerCase(),existing=(await query('SELECT * FROM ashyq_users WHERE email=$1',[email]))[0];if(existing&&existing.google_sub!==payload.sub)throw failure(409,'Для этого адреса используйте вход по паролю.');
  const user=existing||(await query('INSERT INTO ashyq_users(id,email,name,google_sub,profile,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6) RETURNING *',[randomUUID(),email,payload.name||email.split('@')[0],payload.sub,JSON.stringify({avatar:payload.picture||''}),Date.now()]))[0];return res.json({user:await establishSession(user,res)});
 }
 const email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
 if (email === 'ayali@ashyqlab.invalid') throw failure(400, 'Этот адрес зарезервирован.');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw failure(400,'Введите корректную электронную почту.');
 if(password.length<8||password.length>128)throw failure(400,'Пароль должен содержать от 8 до 128 символов.');
 if(action==='register'){
  const name=String(req.body.name||'').trim().slice(0,100);if(name.length<2)throw failure(400,'Укажите имя.');let user;
  try{user=(await query('INSERT INTO ashyq_users(id,email,name,password_hash,profile,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6) RETURNING *',[randomUUID(),email,name,await hashPassword(password),JSON.stringify({school:String(req.body.school||'').slice(0,160),subject:String(req.body.subject||'').slice(0,80)}),Date.now()]))[0];}catch(error){if(error.code==='23505')throw failure(409,'Этот адрес уже зарегистрирован. Войдите в аккаунт.');throw error;}
  return res.status(201).json({user:await establishSession(user,res)});
 }
 if(action==='login'){const user=(await query('SELECT * FROM ashyq_users WHERE email=$1',[email]))[0],dummy='scrypt$00000000000000000000000000000000$'+'00'.repeat(64),valid=await verifyPassword(password,user?.password_hash||dummy);if(!user||!valid)throw failure(401,'Неверная почта или пароль.');return res.json({user:await establishSession(user,res)});}
 throw failure(400,'Неизвестное действие.');
});
