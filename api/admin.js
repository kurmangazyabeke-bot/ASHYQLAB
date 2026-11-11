import { query } from '../server/db.js';
import { api, currentUser, failure, isAdminUser, publicUser } from '../server/security.js';
import { ADMIN_IDS } from '../server/local-admin.js';
import { listMaintenance, setMaintenance } from '../server/maintenance.js';
import { updateProfile } from '../server/profile.js';
import { activityReport, auditPage } from '../server/admin-reports.js';

const PAGE_SIZE = 25;
const WORK_PAGE_SIZE = 50;

function pageOffset(value) {
 const offset = Number(value);
 return Number.isSafeInteger(offset) && offset >= 0 ? offset : 0;
}

async function listUsers(search, offset) {
 const rows = await query(
  `SELECT u.id,u.name,u.email,u.created_at,u.last_login_at,u.blocked_at,
          (SELECT count(*)::int FROM ashyq_works WHERE owner_id=u.id) AS works
   FROM ashyq_users u WHERE u.id<>ALL($1::text[])
   AND strpos(lower(u.name || ' ' || u.email),lower($2))>0
   ORDER BY u.created_at DESC,u.id DESC LIMIT $3 OFFSET $4`,
  [ADMIN_IDS, String(search || '').trim().slice(0, 150), PAGE_SIZE + 1, offset]
 );
 return {users: rows.slice(0, PAGE_SIZE), next: rows.length > PAGE_SIZE ? offset + PAGE_SIZE : null};
}

async function summary() {
 const [totals] = await query(
  `SELECT
   (SELECT count(*)::int FROM ashyq_users WHERE id<>ALL($1::text[])) AS users,
   (SELECT count(*)::int FROM ashyq_users WHERE id<>ALL($1::text[]) AND last_login_at >= $2) AS recent,
   (SELECT count(*)::int FROM ashyq_works WHERE owner_id<>ALL($1::text[])) AS works,
   (SELECT count(*)::int FROM ashyq_records WHERE owner_id<>ALL($1::text[]) AND key LIKE 'lab:%' AND value @> '{"completed":true}') AS completed`,
  [ADMIN_IDS, Date.now() - 7 * 86400000]
 );
 return totals;
}

async function getAccount(id) {
 const [user] = await query(
  'SELECT id,name,email,profile,created_at,last_login_at,blocked_at FROM ashyq_users WHERE id=$1 AND id<>ALL($2::text[])',
  [id, ADMIN_IDS]
 );
 if (!user) throw failure(404, 'Пользователь не найден.');
 return user;
}

async function getActivity(id) {
 const [counts, records] = await Promise.all([
  query(`SELECT kind,count(*)::int AS count,max(updated_at) AS latest
         FROM ashyq_works WHERE owner_id=$1 GROUP BY kind`, [id]),
  query(`SELECT key,updated_at,
           CASE WHEN key LIKE 'lab:%' THEN value @> '{"completed":true}' END AS completed,
           CASE WHEN key='favorites' AND jsonb_typeof(value)='array' THEN jsonb_array_length(value) END AS favorites
         FROM ashyq_records WHERE owner_id=$1 ORDER BY updated_at DESC,key`, [id])
 ]);
 return {counts, records};
}

async function listAccountWorks(id, offset) {
 const works = await query(
  `SELECT id,title,kind,created_at,updated_at FROM ashyq_works WHERE owner_id=$1
   ORDER BY updated_at DESC,id DESC LIMIT $2 OFFSET $3`,
  [id, WORK_PAGE_SIZE + 1, offset]
 );
 return {works: works.slice(0, WORK_PAGE_SIZE), next: works.length > WORK_PAGE_SIZE ? offset + WORK_PAGE_SIZE : null};
}

export default api(async (req, res) => {
 const admin = await currentUser(req, false);
 if (!isAdminUser(admin)) throw failure(403, 'Доступно только администратору.');
 const {action, userId, workId, key, search, offset, blocked} = req.body;
 if (action === 'summary') return res.json({totals: await summary()});
 if (action === 'list') return res.json(await listUsers(search, pageOffset(offset)));
 if (action === 'analytics') return res.json(await activityReport(req.body));
 if (action === 'audit') return res.json(await auditPage(req.body));
 if (action === 'maintenance') return res.json({sections: await listMaintenance()});
 if (action === 'maintenance-save') return res.json({sections: await setMaintenance(admin, req.body)});

 const user = await getAccount(String(userId || ''));
 if (action === 'detail') {
  const [activity, library] = await Promise.all([getActivity(user.id), listAccountWorks(user.id, 0)]);
  return res.json({
   user: {...publicUser(user), lastLoginAt: user.last_login_at, blockedAt: user.blocked_at},
   ...activity, ...library
  });
 }
 if (action === 'works') return res.json(await listAccountWorks(user.id, pageOffset(offset)));
 if (action === 'work') {
  const [work] = await query(
   `WITH item AS (SELECT id,title,kind,payload FROM ashyq_works WHERE owner_id=$1 AND id=$2),
    audit AS (INSERT INTO ashyq_admin_audit(actor_id,target_id,action,created_at)
     SELECT $3,$1,'view_work',$4 FROM item)
    SELECT * FROM item`,
   [user.id, String(workId || ''), admin.id, Date.now()]
  );
  if (!work) throw failure(404, 'Работа не найдена.');
  return res.json({work});
 }
 if (action === 'record') {
  const [record] = await query(
   `WITH item AS (SELECT key,value,updated_at FROM ashyq_records WHERE owner_id=$1 AND key=$2),
    audit AS (INSERT INTO ashyq_admin_audit(actor_id,target_id,action,created_at)
     SELECT $3,$1,'view_record',$4 FROM item)
    SELECT * FROM item`,
   [user.id, String(key || ''), admin.id, Date.now()]
  );
  if (!record) throw failure(404, 'Запись не найдена.');
  return res.json({record});
 }
 if (action === 'profile') return res.json({user: await updateProfile(user, req.body, admin.id)});
 if (action === 'status') {
  if (typeof blocked !== 'boolean') throw failure(400, 'Укажите статус аккаунта.');
  const [updated] = await query(
   `WITH changed AS (
     UPDATE ashyq_users SET blocked_at=$2 WHERE id=$1 RETURNING id,blocked_at
    ), revoked AS (
     DELETE FROM ashyq_sessions s USING changed c WHERE s.user_id=c.id AND c.blocked_at IS NOT NULL
    ), audit AS (
     INSERT INTO ashyq_admin_audit(actor_id,target_id,action,created_at)
     SELECT $3,id,CASE WHEN blocked_at IS NULL THEN 'unblock' ELSE 'block' END,$4 FROM changed
    )
    SELECT blocked_at FROM changed`,
   [user.id, blocked ? Date.now() : null, admin.id, Date.now()]
  );
  if (!updated) throw failure(404, 'Пользователь не найден.');
  return res.json({blockedAt: updated.blocked_at});
 }
 throw failure(400, 'Неизвестное действие.');
});
