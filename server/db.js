import { neon } from '@neondatabase/serverless';
let sql,initializing;
function connection(){const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;if(!url){const error=new Error('Облачная база не подключена.');error.status=503;throw error;}return sql||(sql=neon(url));}
const schema=[
 `CREATE TABLE IF NOT EXISTS ashyq_users (id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password_hash TEXT,google_sub TEXT UNIQUE,profile JSONB NOT NULL DEFAULT '{}',created_at BIGINT NOT NULL)`,
 `ALTER TABLE ashyq_users ADD COLUMN IF NOT EXISTS blocked_at BIGINT, ADD COLUMN IF NOT EXISTS last_login_at BIGINT, ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE`,
 `CREATE TABLE IF NOT EXISTS ashyq_email_otps (id TEXT PRIMARY KEY,purpose TEXT NOT NULL CHECK(purpose IN ('register','login')),email TEXT NOT NULL,user_id TEXT REFERENCES ashyq_users(id) ON DELETE CASCADE,code_hash TEXT NOT NULL,payload JSONB NOT NULL DEFAULT '{}',attempts INTEGER NOT NULL DEFAULT 0,resend_after BIGINT NOT NULL,expires_at BIGINT NOT NULL,created_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_email_otps_lookup ON ashyq_email_otps(email,expires_at)`,
 `CREATE TABLE IF NOT EXISTS ashyq_sessions (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,expires_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_sessions_expiry ON ashyq_sessions(expires_at)`,
 `CREATE TABLE IF NOT EXISTS ashyq_works (id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('document','presentation','game')),title TEXT NOT NULL,payload JSONB NOT NULL,share_hash TEXT UNIQUE,created_at BIGINT NOT NULL,updated_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_works_owner ON ashyq_works(owner_id,updated_at DESC)`,
 `CREATE TABLE IF NOT EXISTS ashyq_slide_images (id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,mime_type TEXT NOT NULL,bytes BYTEA NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_records (owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,key TEXT NOT NULL,value JSONB NOT NULL,updated_at BIGINT NOT NULL,PRIMARY KEY(owner_id,key))`,
 `ALTER TABLE ashyq_records ADD COLUMN IF NOT EXISTS first_completed_at BIGINT`,
 `CREATE TABLE IF NOT EXISTS ashyq_signin_days (user_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,day INTEGER NOT NULL,PRIMARY KEY(user_id,day))`,
 `CREATE INDEX IF NOT EXISTS ashyq_signin_days_date ON ashyq_signin_days(day)`,
 `CREATE TABLE IF NOT EXISTS ashyq_admin_audit (id BIGSERIAL PRIMARY KEY,actor_id TEXT NOT NULL,target_id TEXT NOT NULL,action TEXT NOT NULL,created_at BIGINT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_maintenance (section TEXT PRIMARY KEY,until_at BIGINT,updated_at BIGINT NOT NULL,updated_by TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_limits (key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at BIGINT NOT NULL)`
];
export async function ready(){if(!initializing)initializing=connection().transaction(schema.map(statement=>connection().query(statement))).catch(error=>{initializing=null;throw error;});return initializing;}
export async function query(statement,params=[]){await ready();return connection().query(statement,params);}
export async function limited(key,max,period){const now=Date.now(),bucket=Math.floor(now/period),rows=await query(`INSERT INTO ashyq_limits(key,count,expires_at) VALUES($1,1,$2) ON CONFLICT(key) DO UPDATE SET count=ashyq_limits.count+1 RETURNING count`,[key+':'+bucket,now+period*2]);if(Number(rows[0].count)>max){const error=new Error('Слишком много запросов. Попробуйте позже.');error.status=429;throw error;}if(Math.random()<.01)await query('DELETE FROM ashyq_limits WHERE expires_at<$1',[now]);}
