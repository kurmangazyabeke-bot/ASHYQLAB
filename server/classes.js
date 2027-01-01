import { randomInt, randomUUID } from 'node:crypto';
import { query } from './db.js';
import { failure } from './security.js';
import { labs } from '../src/features/laboratories/catalog.js';

const MAX_CLASSES = 50;
const MAX_MEMBERS = 200;
const MAX_ASSIGNMENTS = 200;
const MAX_DUE_AHEAD_MS = 2 * 366 * 86400000;
// Letters and digits that are easy to confuse on a whiteboard are left out.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const labIds = new Set(labs.map(lab => lab.id));

// first_completed_at survives later edits of a finished lab; `completed` covers records saved before that column existed.
const CLAIMED = `COALESCE(r.first_completed_at IS NOT NULL OR r.value @> '{"completed":true}',FALSE)`;
// The server has repeated the checks itself (see lab-check.js). Older completions are only the browser's word.
const DONE = `(r.verified_at IS NOT NULL)`;
// Opening a lab already stores a blank record, so only real work counts as started.
const STARTED = `COALESCE(r.value @> '{"started":true}' OR COALESCE(r.value->>'hypothesis','')<>''
 OR COALESCE(r.value->>'conclusion','')<>'' OR COALESCE(r.value->>'attempts','0')<>'0',FALSE)`;

export const normalizeCode = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
export const createCode = () => Array.from({length: 6}, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
const time = value => value === null || value === undefined ? null : Number(value);

export function className(value) {
 const name = String(value || '').trim().slice(0, 80);
 if (!name) throw failure(400, 'Укажите название класса.');
 return name;
}

export function assignmentFields({labId, note, dueAt}, now = Date.now()) {
 if (!labIds.has(labId)) throw failure(400, 'Выберите опыт из каталога.');
 if (dueAt !== null && dueAt !== undefined
   && (!Number.isSafeInteger(dueAt) || dueAt <= 0 || dueAt > now + MAX_DUE_AHEAD_MS)) {
  throw failure(400, 'Укажите корректный срок.');
 }
 return {labId, note: String(note || '').trim().slice(0, 500), dueAt: dueAt ?? null};
}

export function progressOf(row) {
 return {
  status: row.done ? 'done' : row.claimed ? 'unverified' : row.started ? 'started' : 'none',
  completedAt: row.done || row.claimed ? time(row.completed_at) : null
 };
}

const assignment = row => ({id: row.id, labId: row.lab_id, note: row.note, dueAt: time(row.due_at), createdAt: Number(row.created_at)});

async function withUniqueCode(run) {
 for (let attempt = 0; ; attempt++) {
  try {
   return await run(createCode());
  } catch (error) {
   if (error.code !== '23505' || attempt >= 5) throw error;
  }
 }
}

async function ownedClass(user, classId) {
 const [row] = await query('SELECT * FROM ashyq_classes WHERE id=$1 AND owner_id=$2', [String(classId || ''), user.id]);
 if (!row) throw failure(404, 'Класс недоступен.');
 return row;
}

export async function listClasses(user) {
 const [teaching, learning, assigned] = await Promise.all([
  query(
   `SELECT c.id,c.name,c.code,
     (SELECT count(*)::int FROM ashyq_class_members m WHERE m.class_id=c.id) AS members,
     (SELECT count(*)::int FROM ashyq_assignments a WHERE a.class_id=c.id) AS assignments
    FROM ashyq_classes c WHERE c.owner_id=$1 ORDER BY c.created_at DESC`,
   [user.id]
  ),
  query(
   `SELECT c.id,c.name,u.name AS teacher FROM ashyq_class_members m
    JOIN ashyq_classes c ON c.id=m.class_id JOIN ashyq_users u ON u.id=c.owner_id
    WHERE m.user_id=$1 ORDER BY m.joined_at DESC`,
   [user.id]
  ),
  query(
   `SELECT a.*,${DONE} AS done,${CLAIMED} AS claimed,${STARTED} AS started,COALESCE(r.first_completed_at,r.verified_at) AS completed_at
    FROM ashyq_class_members m JOIN ashyq_assignments a ON a.class_id=m.class_id
    LEFT JOIN ashyq_records r ON r.owner_id=m.user_id AND r.key='lab:' || a.lab_id
    WHERE m.user_id=$1 ORDER BY a.due_at ASC NULLS LAST,a.created_at DESC`,
   [user.id]
  )
 ]);
 return {
  teaching,
  learning: learning.map(item => ({
   ...item,
   assignments: assigned.filter(row => row.class_id === item.id).map(row => ({...assignment(row), ...progressOf(row)}))
  }))
 };
}

export async function classDetail(user, classId) {
 const owned = await ownedClass(user, classId);
 const [members, assignments, progress] = await Promise.all([
  query(
   `SELECT u.id,u.name,m.joined_at FROM ashyq_class_members m JOIN ashyq_users u ON u.id=m.user_id
    WHERE m.class_id=$1 ORDER BY lower(u.name),u.id`,
   [owned.id]
  ),
  query('SELECT * FROM ashyq_assignments WHERE class_id=$1 ORDER BY created_at DESC,id', [owned.id]),
  query(
   `SELECT a.id AS assignment_id,r.owner_id AS user_id,${DONE} AS done,${CLAIMED} AS claimed,${STARTED} AS started,COALESCE(r.first_completed_at,r.verified_at) AS completed_at
    FROM ashyq_assignments a JOIN ashyq_class_members m ON m.class_id=a.class_id
    JOIN ashyq_records r ON r.owner_id=m.user_id AND r.key='lab:' || a.lab_id
    WHERE a.class_id=$1`,
   [owned.id]
  )
 ]);
 return {
  id: owned.id, name: owned.name, code: owned.code,
  members: members.map(row => ({id: row.id, name: row.name, joinedAt: Number(row.joined_at)})),
  assignments: assignments.map(row => ({
   ...assignment(row),
   progress: Object.fromEntries(progress.filter(item => item.assignment_id === row.id).map(item => [item.user_id, progressOf(item)]))
  }))
 };
}

export async function createClass(user, input) {
 const name = className(input.name);
 const rows = await withUniqueCode(code => query(
  `INSERT INTO ashyq_classes(id,owner_id,name,code,created_at)
   SELECT $1,$2,$3,$4,$5 WHERE (SELECT count(*) FROM ashyq_classes WHERE owner_id=$2)<$6 RETURNING id`,
  [randomUUID(), user.id, name, code, Date.now(), MAX_CLASSES]
 ));
 if (!rows.length) throw failure(409, 'Достигнут предел: 50 классов.');
 return rows[0].id;
}

export async function renameClass(user, {classId, name}) {
 const owned = await ownedClass(user, classId);
 await query('UPDATE ashyq_classes SET name=$1 WHERE id=$2', [className(name), owned.id]);
}

export async function renewCode(user, {classId}) {
 const owned = await ownedClass(user, classId);
 await withUniqueCode(code => query('UPDATE ashyq_classes SET code=$1 WHERE id=$2', [code, owned.id]));
}

export async function deleteClass(user, {classId}) {
 const owned = await ownedClass(user, classId);
 await query('DELETE FROM ashyq_classes WHERE id=$1', [owned.id]);
}

export async function findClass(user, {code}) {
 const [row] = await query(
  `SELECT c.id,c.name,u.name AS teacher,c.owner_id=$2 AS own,
    EXISTS(SELECT 1 FROM ashyq_class_members m WHERE m.class_id=c.id AND m.user_id=$2) AS joined
   FROM ashyq_classes c JOIN ashyq_users u ON u.id=c.owner_id WHERE c.code=$1`,
  [normalizeCode(code), user.id]
 );
 if (!row) throw failure(404, 'Класс с таким кодом не найден. Проверьте код у учителя.');
 return row;
}

export async function joinClass(user, input) {
 const found = await findClass(user, input);
 if (found.own) throw failure(400, 'Это ваш класс. Код нужен ученикам.');
 if (found.joined) return found.id;
 const rows = await query(
  `INSERT INTO ashyq_class_members(class_id,user_id,joined_at)
   SELECT $1,$2,$3 WHERE (SELECT count(*) FROM ashyq_class_members WHERE class_id=$1)<$4
   ON CONFLICT(class_id,user_id) DO UPDATE SET joined_at=ashyq_class_members.joined_at RETURNING class_id`,
  [found.id, user.id, Date.now(), MAX_MEMBERS]
 );
 if (!rows.length) throw failure(409, 'В классе уже 200 учеников.');
 return found.id;
}

export async function leaveClass(user, {classId}) {
 await query('DELETE FROM ashyq_class_members WHERE class_id=$1 AND user_id=$2', [String(classId || ''), user.id]);
}

export async function removeMember(user, {classId, userId}) {
 const owned = await ownedClass(user, classId);
 await query('DELETE FROM ashyq_class_members WHERE class_id=$1 AND user_id=$2', [owned.id, String(userId || '')]);
}

// Assigning the same lab again updates its deadline and note.
export async function assignLab(user, input) {
 const owned = await ownedClass(user, input.classId);
 const {labId, note, dueAt} = assignmentFields(input);
 const rows = await query(
  `INSERT INTO ashyq_assignments(id,class_id,lab_id,note,due_at,created_at)
   SELECT $1,$2,$3,$4,$5::bigint,$6
   WHERE (SELECT count(*) FROM ashyq_assignments WHERE class_id=$2 AND lab_id<>$3)<$7
   ON CONFLICT(class_id,lab_id) DO UPDATE SET note=EXCLUDED.note,due_at=EXCLUDED.due_at RETURNING id`,
  [randomUUID(), owned.id, labId, note, dueAt, Date.now(), MAX_ASSIGNMENTS]
 );
 if (!rows.length) throw failure(409, 'Достигнут предел: 200 заданий в классе.');
}

export async function unassignLab(user, {classId, assignmentId}) {
 const owned = await ownedClass(user, classId);
 await query('DELETE FROM ashyq_assignments WHERE id=$1 AND class_id=$2', [String(assignmentId || ''), owned.id]);
}
