import { api, currentUser, failure } from '../server/security.js';
import { query } from '../server/db.js';
import { requireSection } from '../server/maintenance.js';
import { missingWork } from '../server/lab-check.js';

export default api(async (req, res) => {
 const user = await currentUser(req);
 const {action, key, value} = req.body;
 if (action === 'list') {
  const records = await query(
   'SELECT key,value,updated_at FROM ashyq_records WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 400',
   [user.id]
  );
  return res.json({records});
 }
 if (!/^(lab:[a-zA-Z0-9_-]+|favorites|preferences|history-atlas)$/.test(String(key))) {
  throw failure(400, 'Некорректный тип данных.');
 }
 if (action === 'save') {
  if (key.startsWith('lab:')) await requireSection(user, 'laboratories');
  if (key === 'history-atlas') await requireSection(user, 'history');
  const json = JSON.stringify(value);
  if (!json || Buffer.byteLength(json) > 300000) throw failure(413, 'Слишком большой объём данных.');
  const now = Date.now();
  const finishing = key.startsWith('lab:') && value?.completed === true;
  // null means the record is not a catalog lab and has nothing to check.
  const missing = finishing ? missingWork(key.slice(4), value) : null;
  const rejected = Boolean(missing?.length);
  const stored = rejected ? JSON.stringify({...value, completed: false}) : json;
  const completion = finishing && !rejected ? now : null;
  const verified = missing && !rejected ? now : null;
  await query(
   `INSERT INTO ashyq_records(owner_id,key,value,updated_at,first_completed_at,verified_at)
    VALUES($1,$2,$3::jsonb,$4,$5,$6)
    ON CONFLICT(owner_id,key) DO UPDATE SET value=EXCLUDED.value,updated_at=EXCLUDED.updated_at,
      first_completed_at=COALESCE(ashyq_records.first_completed_at,
        CASE WHEN NOT (ashyq_records.value @> '{"completed":true}') THEN EXCLUDED.first_completed_at END),
      verified_at=COALESCE(ashyq_records.verified_at,EXCLUDED.verified_at)`,
   [user.id, key, stored, now, completion, verified]
  );
  return res.json({ok: true, ...(missing ? {verified: !rejected, missing} : {})});
 }
 throw failure(400, 'Неизвестное действие.');
});
