import { randomBytes,scrypt as derive,timingSafeEqual,createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';
import { ADMIN_IDS, ENV_ADMIN_IDS, ADMIN_LOGIN, HOSTED_ADMIN_ID, LOCAL_ADMIN_ID, hostedAdminEnabled, localAdminEnabled, localAdminAllowed } from './local-admin.js';
import { activityDay } from './activity-days.js';
const scrypt=promisify(derive);
export const hash=value=>createHash('sha256').update(String(value)).digest('hex');
export const randomToken=()=>randomBytes(32).toString('base64url');
export function failure(status,message){const error=new Error(message);error.status=status;return error;}
export function isAdminUser(user){return ADMIN_IDS.includes(user?.id);}
export async function hashPassword(password){const salt=randomBytes(16).toString('hex'),key=await scrypt(password,salt,64,{N:16384,r:8,p:1,maxmem:64*1024*1024});return 'scrypt$'+salt+'$'+key.toString('hex');}
export async function verifyPassword(password,stored){const [scheme,salt,encoded]=String(stored||'').split('$');if(scheme!=='scrypt'||!salt||!encoded)return false;const key=await scrypt(password,salt,64,{N:16384,r:8,p:1,maxmem:64*1024*1024}),expected=Buffer.from(encoded,'hex');return expected.length===key.length&&timingSafeEqual(expected,key);}
export function publicUser(user) {
 const {school, subject, role, avatar, avatarColor} = user.profile || {};
 const admin = isAdminUser(user);
 const now = new Date();
 const fallbackMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
 return {
  id: user.id, email: ENV_ADMIN_IDS.includes(user.id) ? ADMIN_LOGIN : user.email, name: user.name, school, subject, role, avatar, avatarColor,
  isAdmin: admin,
  credits: {
   balance: admin ? null : Math.max(0, Math.floor(Number(user.credits ?? 200))),
   unlimited: admin,
   maxFree: 200,
   monthlyRefill: 100,
   instagramBonusAmount: 50,
   instagramBonusClaimed: Boolean(user.instagram_bonus_claimed),
   refillMonth: user.credits_refill_month || fallbackMonth
  },
  createdAt: new Date(Number(user.created_at)).toISOString()
 };
}
export function cookieToken(req){try{return decodeURIComponent((req.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith('ashyq_session='))?.slice(14)||'');}catch{return '';}}
export function setSessionCookie(res,token,maxAge=2592000){res.setHeader('Set-Cookie',`ashyq_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.VERCEL||process.env.NODE_ENV==='production'?'; Secure':''}`);}

function sessionHashes(token) {
 const ordinary = hash(token);
 const hosted = hostedAdminEnabled();
 const adminId = hosted ? HOSTED_ADMIN_ID : localAdminEnabled() ? LOCAL_ADMIN_ID : null;
 const credential = hosted ? process.env.ASHYQ_ADMIN_PASSWORD_HASH : process.env.ASHYQ_LOCAL_ADMIN_PASSWORD;
 const admin = adminId ? hash(JSON.stringify([adminId, ADMIN_LOGIN, credential, token])) : null;
 return {ordinary, admin, adminId};
}

export async function revokeSession(req) {
 const token = cookieToken(req);
 if (!token) return;
 const {ordinary, admin} = sessionHashes(token);
 await query('DELETE FROM ashyq_sessions WHERE token_hash IN ($1,$2)', [ordinary, admin]);
}

export async function establishSession(user, res) {
 const token = randomToken();
 const now = Date.now();
 const maxAge = isAdminUser(user) ? 28800 : 2592000;
 const keys = sessionHashes(token);
 const environmentAdmin = ENV_ADMIN_IDS.includes(user.id);
 if (environmentAdmin && user.id !== keys.adminId) throw failure(403, 'Доступно только администратору.');
 const sessions = await query(
  `WITH active_user AS (
    UPDATE ashyq_users SET last_login_at=$3 WHERE id=$2 AND blocked_at IS NULL RETURNING id
   ), signin AS (
    INSERT INTO ashyq_signin_days(user_id,day)
    SELECT id,$5 FROM active_user WHERE id<>ALL($6::text[]) ON CONFLICT DO NOTHING
   )
   INSERT INTO ashyq_sessions(token_hash,user_id,expires_at)
   SELECT $1,id,$4 FROM active_user RETURNING user_id`,
  [environmentAdmin ? keys.admin : keys.ordinary, user.id, now, now + maxAge * 1000, activityDay(now), ADMIN_IDS]
 );
 if (!sessions.length) throw failure(403, 'Аккаунт заблокирован.');
 setSessionCookie(res, token, maxAge);
 return publicUser(user);
}
export async function currentUser(req, required = true) {
 const token = cookieToken(req);
 if (token) {
  const {ordinary, admin, adminId} = sessionHashes(token);
  const [user] = await query(
   `SELECT u.* FROM ashyq_users u JOIN ashyq_sessions s ON s.user_id=u.id
    WHERE s.expires_at>$3 AND u.blocked_at IS NULL
    AND ((s.token_hash=$1 AND u.id<>ALL($4::text[])) OR (s.token_hash=$2 AND u.id=$5))`,
   [ordinary, admin, Date.now(), ENV_ADMIN_IDS, adminId]
  );
  if (user && (user.id !== LOCAL_ADMIN_ID || localAdminAllowed(req))
      && (user.id !== HOSTED_ADMIN_ID || hostedAdminEnabled())) return user;
 }
 if (required) throw failure(401, 'Войдите в аккаунт или зарегистрируйтесь.');
 return null;
}
export function api(handler){return async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');try{if(!['GET','POST'].includes(req.method))throw failure(405,'Метод не поддерживается.');if(req.method==='POST'){if(!String(req.headers['content-type']||'').startsWith('application/json'))throw failure(415,'Требуется JSON.');if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)throw failure(403,'Недопустимый источник запроса.');}if(typeof req.body==='string')req.body=JSON.parse(req.body);req.body||={};await handler(req,res);}catch(error){const status=error.status||500;if(status===500)console.error('API request failed:',error.code||error.name);const payload={error:status===500?'Не удалось выполнить запрос. Повторите попытку.':error.message};if(error.code==='INSUFFICIENT_CREDITS'){payload.code=error.code;payload.required=error.required;payload.available=error.available;}res.status(status).json(payload);}};}
