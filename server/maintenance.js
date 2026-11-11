import { query } from './db.js';
import { failure, isAdminUser } from './security.js';
import { sections } from './sections.js';

export const maintenanceDurations = [0, 30, 120, 1440];

export async function closedSection(ids) {
 const [row] = await query(
  'SELECT section,until_at FROM ashyq_maintenance WHERE section=ANY($1::text[]) AND (until_at IS NULL OR until_at>$2) ORDER BY section LIMIT 1',
  [ids, Date.now()]
 );
 return row ? {section: row.section, until: row.until_at === null ? null : Number(row.until_at)} : null;
}

export async function requireSection(user, ...ids) {
 if (isAdminUser(user)) return;
 const closed = await closedSection(ids);
 if (closed) throw failure(503, 'Раздел временно закрыт. Команда AshyqLab работает над его обновлением.');
}

export async function listMaintenance() {
 const rows = await query('SELECT section,until_at FROM ashyq_maintenance WHERE until_at IS NULL OR until_at>$1', [Date.now()]);
 const active = new Map(rows.map(row => [row.section, row.until_at]));
 return Object.entries(sections).map(([id, section]) => ({
  id, label: section.label.ru, url: '/' + section.pages[0] + '.html', closed: active.has(id),
  until: active.get(id) == null ? null : Number(active.get(id))
 }));
}

export async function setMaintenance(admin, {section, closed, minutes}) {
 if (!Object.hasOwn(sections, section) || typeof closed !== 'boolean' || (closed && !maintenanceDurations.includes(minutes))) {
  throw failure(400, 'Выберите раздел и срок работ.');
 }
 const now = Date.now();
 if (closed) {
  await query(
   'INSERT INTO ashyq_maintenance(section,until_at,updated_at,updated_by) VALUES($1,$2,$3,$4) ON CONFLICT(section) DO UPDATE SET until_at=EXCLUDED.until_at,updated_at=EXCLUDED.updated_at,updated_by=EXCLUDED.updated_by',
   [section, minutes ? now + minutes * 60_000 : null, now, admin.id]
  );
 } else {
  await query('DELETE FROM ashyq_maintenance WHERE section=$1', [section]);
 }
 return listMaintenance();
}
