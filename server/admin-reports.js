import { query } from './db.js';
import { activityDay, DAY_MS, DAY_OFFSET_MS } from './activity-days.js';
import { ADMIN_IDS } from './local-admin.js';

export async function activityReport({days, userId = null, subject, grade}) {
 const length = Number(days) === 30 ? 30 : 7;
 const last = activityDay(Date.now());
 const first = last - length + 1;
 const start = first * DAY_MS - DAY_OFFSET_MS;
 const end = (last + 1) * DAY_MS - DAY_OFFSET_MS;
 const rows = await query(
  `WITH users AS (
    SELECT id,created_at,last_login_at FROM ashyq_users
    WHERE id<>ALL($1::text[]) AND ($2::text IS NULL OR id=$2)
   ), signins AS (
    SELECT s.user_id,s.day FROM ashyq_signin_days s JOIN users u ON u.id=s.user_id
    WHERE s.day BETWEEN $3 AND $4
    UNION
    SELECT id,((last_login_at+$7)/$8)::int FROM users WHERE last_login_at >= $5 AND last_login_at < $6
   ), registrations AS (
    SELECT ((created_at+$7)/$8)::int AS day,count(*)::int AS total FROM users
    WHERE created_at >= $5 AND created_at < $6 GROUP BY 1
   ), daily_signins AS (
    SELECT day,count(*)::int AS total FROM signins GROUP BY day
   ), works AS (
    SELECT ((w.created_at+$7)/$8)::int AS day,
     count(*) FILTER (WHERE kind='document')::int AS documents,
     count(*) FILTER (WHERE kind='presentation')::int AS presentations,
     count(*) FILTER (WHERE kind='game')::int AS games
    FROM ashyq_works w JOIN users u ON u.id=w.owner_id
    WHERE w.created_at >= $5 AND w.created_at < $6
      AND ($9='' OR strpos(lower(coalesce(w.payload->>'subject','')),lower($9))>0)
      AND ($10='' OR lower(trim(coalesce(w.payload->>'grade','')))=lower($10)
        OR ($10 ~ '^[0-9]{1,2}$' AND lower(trim(w.payload->>'grade'))
          IN ($10 || '-сынып', $10 || ' сынып', $10 || ' класс', 'grade ' || $10)))
    GROUP BY 1
   ), completions AS (
    SELECT ((r.first_completed_at+$7)/$8)::int AS day,count(*)::int AS total
    FROM ashyq_records r JOIN users u ON u.id=r.owner_id
    WHERE r.first_completed_at >= $5 AND r.first_completed_at < $6 GROUP BY 1
   )
   SELECT d.day,coalesce(registrations.total,0) AS registrations,
    coalesce(daily_signins.total,0) AS signins,coalesce(works.documents,0) AS documents,
    coalesce(works.presentations,0) AS presentations,coalesce(works.games,0) AS games,
    coalesce(completions.total,0) AS completed,
    (SELECT count(DISTINCT user_id)::int FROM signins) AS active
   FROM generate_series($3::int,$4::int) AS d(day)
   LEFT JOIN registrations USING(day) LEFT JOIN daily_signins USING(day)
   LEFT JOIN works USING(day) LEFT JOIN completions USING(day) ORDER BY d.day`,
  [ADMIN_IDS, userId, first, last, start, end, DAY_OFFSET_MS, DAY_MS,
   String(subject || '').trim().slice(0, 80), String(grade || '').trim().slice(0, 40)]
 );
 return {days: rows.map(({active, ...row}) => row), active: rows[0]?.active || 0};
}

export async function auditPage({before, filter, userId}) {
 const actions = ['profile', 'block', 'unblock', 'view_work', 'view_record'];
 const cursor = /^\d{1,18}$/.test(String(before ?? '')) ? before : null;
 const rows = await query(
  `SELECT a.id,a.action,a.target_id,a.created_at,u.name AS target_name
   FROM ashyq_admin_audit a LEFT JOIN ashyq_users u ON u.id=a.target_id
   WHERE a.actor_id=ANY($1::text[]) AND ($2::bigint IS NULL OR a.id<$2)
    AND ($3::text IS NULL OR a.action=$3) AND ($4::text IS NULL OR a.target_id=$4)
   ORDER BY a.id DESC LIMIT 26`,
  [ADMIN_IDS, cursor, actions.includes(filter) ? filter : null, userId || null]
 );
 return {entries: rows.slice(0, 25), next: rows.length > 25 ? rows[24].id : null};
}
