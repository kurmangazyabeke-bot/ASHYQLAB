import { neon } from '@neondatabase/serverless';
let sql,initializing;
function connection(){const url=process.env.DATABASE_URL||process.env.POSTGRES_URL;if(!url){const error=new Error('Облачная база не подключена.');error.status=503;throw error;}return sql||(sql=neon(url));}
const schema=[
 `CREATE TABLE IF NOT EXISTS ashyq_users (id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT NOT NULL,password_hash TEXT,google_sub TEXT UNIQUE,profile JSONB NOT NULL DEFAULT '{}',created_at BIGINT NOT NULL)`,
 `ALTER TABLE ashyq_users ADD COLUMN IF NOT EXISTS blocked_at BIGINT, ADD COLUMN IF NOT EXISTS last_login_at BIGINT, ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE`,
 `ALTER TABLE ashyq_users ADD COLUMN IF NOT EXISTS credits INTEGER NOT NULL DEFAULT 200, ADD COLUMN IF NOT EXISTS credits_refill_month TEXT, ADD COLUMN IF NOT EXISTS instagram_bonus_claimed BOOLEAN NOT NULL DEFAULT FALSE`,
 `UPDATE ashyq_users SET credits = 200, credits_refill_month = to_char(CURRENT_DATE, 'YYYY-MM') WHERE credits_refill_month IS NULL`,
 `CREATE TABLE IF NOT EXISTS ashyq_credit_ledger (id BIGSERIAL PRIMARY KEY,user_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,delta INTEGER NOT NULL,balance_after INTEGER NOT NULL,reason TEXT NOT NULL,meta JSONB NOT NULL DEFAULT '{}',created_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_credit_ledger_user ON ashyq_credit_ledger(user_id,created_at DESC)`,
 `CREATE TABLE IF NOT EXISTS ashyq_email_otps (id TEXT PRIMARY KEY,purpose TEXT NOT NULL CHECK(purpose IN ('register','login')),email TEXT NOT NULL,user_id TEXT REFERENCES ashyq_users(id) ON DELETE CASCADE,code_hash TEXT NOT NULL,payload JSONB NOT NULL DEFAULT '{}',attempts INTEGER NOT NULL DEFAULT 0,resend_after BIGINT NOT NULL,expires_at BIGINT NOT NULL,created_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_email_otps_lookup ON ashyq_email_otps(email,expires_at)`,
 `CREATE TABLE IF NOT EXISTS ashyq_sessions (token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,expires_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_sessions_expiry ON ashyq_sessions(expires_at)`,
 `CREATE TABLE IF NOT EXISTS ashyq_works (id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('document','presentation','game')),title TEXT NOT NULL,payload JSONB NOT NULL,share_hash TEXT UNIQUE,created_at BIGINT NOT NULL,updated_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_works_owner ON ashyq_works(owner_id,updated_at DESC)`,
 `CREATE TABLE IF NOT EXISTS ashyq_slide_images (id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,mime_type TEXT NOT NULL,bytes BYTEA NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_records (owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,key TEXT NOT NULL,value JSONB NOT NULL,updated_at BIGINT NOT NULL,PRIMARY KEY(owner_id,key))`,
 `ALTER TABLE ashyq_records ADD COLUMN IF NOT EXISTS first_completed_at BIGINT`,
 `ALTER TABLE ashyq_records ADD COLUMN IF NOT EXISTS verified_at BIGINT`,
 `CREATE TABLE IF NOT EXISTS ashyq_signin_days (user_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,day INTEGER NOT NULL,PRIMARY KEY(user_id,day))`,
 `CREATE INDEX IF NOT EXISTS ashyq_signin_days_date ON ashyq_signin_days(day)`,
 `CREATE TABLE IF NOT EXISTS ashyq_admin_audit (id BIGSERIAL PRIMARY KEY,actor_id TEXT NOT NULL,target_id TEXT NOT NULL,action TEXT NOT NULL,created_at BIGINT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_maintenance (section TEXT PRIMARY KEY,until_at BIGINT,updated_at BIGINT NOT NULL,updated_by TEXT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_limits (key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at BIGINT NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS ashyq_live_sessions (id TEXT PRIMARY KEY,code TEXT UNIQUE NOT NULL,host_token_hash TEXT NOT NULL,host_user_id TEXT REFERENCES ashyq_users(id) ON DELETE SET NULL,title TEXT NOT NULL,template TEXT NOT NULL,game_payload JSONB NOT NULL,items_meta JSONB NOT NULL DEFAULT '[]',status TEXT NOT NULL DEFAULT 'lobby' CHECK(status IN ('lobby','active','ended')),mode TEXT NOT NULL DEFAULT 'game' CHECK(mode IN ('game','review')),created_at BIGINT NOT NULL,started_at BIGINT,ended_at BIGINT,expires_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_live_sessions_expiry ON ashyq_live_sessions(expires_at)`,
 `CREATE TABLE IF NOT EXISTS ashyq_live_participants (id TEXT PRIMARY KEY,session_id TEXT NOT NULL REFERENCES ashyq_live_sessions(id) ON DELETE CASCADE,player_token_hash TEXT NOT NULL,name TEXT NOT NULL,avatar TEXT NOT NULL DEFAULT '🎓',score INTEGER NOT NULL DEFAULT 0,correct_count INTEGER NOT NULL DEFAULT 0,wrong_count INTEGER NOT NULL DEFAULT 0,answered_count INTEGER NOT NULL DEFAULT 0,streak INTEGER NOT NULL DEFAULT 0,max_streak INTEGER NOT NULL DEFAULT 0,finished BOOLEAN NOT NULL DEFAULT FALSE,joined_at BIGINT NOT NULL,last_seen_at BIGINT NOT NULL,finished_at BIGINT)`,
 `CREATE INDEX IF NOT EXISTS ashyq_live_participants_session ON ashyq_live_participants(session_id,score DESC,joined_at ASC)`,
 `CREATE TABLE IF NOT EXISTS ashyq_live_answers (id BIGSERIAL PRIMARY KEY,session_id TEXT NOT NULL REFERENCES ashyq_live_sessions(id) ON DELETE CASCADE,participant_id TEXT NOT NULL REFERENCES ashyq_live_participants(id) ON DELETE CASCADE,item_index INTEGER NOT NULL,question_label TEXT NOT NULL DEFAULT '',is_correct BOOLEAN NOT NULL,points INTEGER NOT NULL DEFAULT 0,answer_text TEXT NOT NULL DEFAULT '',answered_at BIGINT NOT NULL,UNIQUE(participant_id,item_index))`,
 `CREATE INDEX IF NOT EXISTS ashyq_live_answers_session ON ashyq_live_answers(session_id,item_index)`,
 `CREATE TABLE IF NOT EXISTS ashyq_classes (id TEXT PRIMARY KEY,owner_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,name TEXT NOT NULL,code TEXT UNIQUE NOT NULL,created_at BIGINT NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS ashyq_classes_owner ON ashyq_classes(owner_id,created_at DESC)`,
 `CREATE TABLE IF NOT EXISTS ashyq_class_members (class_id TEXT NOT NULL REFERENCES ashyq_classes(id) ON DELETE CASCADE,user_id TEXT NOT NULL REFERENCES ashyq_users(id) ON DELETE CASCADE,joined_at BIGINT NOT NULL,PRIMARY KEY(class_id,user_id))`,
 `CREATE INDEX IF NOT EXISTS ashyq_class_members_user ON ashyq_class_members(user_id)`,
 `CREATE TABLE IF NOT EXISTS ashyq_assignments (id TEXT PRIMARY KEY,class_id TEXT NOT NULL REFERENCES ashyq_classes(id) ON DELETE CASCADE,lab_id TEXT NOT NULL,note TEXT NOT NULL DEFAULT '',due_at BIGINT,created_at BIGINT NOT NULL,UNIQUE(class_id,lab_id))`
];
export async function ready(){if(!initializing)initializing=connection().transaction(schema.map(statement=>connection().query(statement))).catch(error=>{initializing=null;throw error;});return initializing;}
export async function query(statement,params=[]){await ready();return connection().query(statement,params);}
export async function limited(key,max,period){const now=Date.now(),bucket=Math.floor(now/period),rows=await query(`INSERT INTO ashyq_limits(key,count,expires_at) VALUES($1,1,$2) ON CONFLICT(key) DO UPDATE SET count=ashyq_limits.count+1 RETURNING count`,[key+':'+bucket,now+period*2]);if(Number(rows[0].count)>max){const error=new Error('Слишком много запросов. Попробуйте позже.');error.status=429;throw error;}if(Math.random()<.01)await query('DELETE FROM ashyq_limits WHERE expires_at<$1',[now]);}
