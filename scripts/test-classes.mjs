import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import dotenv from 'dotenv';
dotenv.config({path: '.env.local', quiet: true});
dotenv.config({path: '.env.vercel.local', quiet: true});
const {query} = await import('../server/db.js');
const {hash, randomToken} = await import('../server/security.js');
const {labs} = await import('../src/features/laboratories/catalog.js');
const {parametersFor} = await import('../src/features/laboratories/models.js');
const {measurement} = await import('../src/features/laboratories/measurement-data.js');
const {correctComprehension} = await import('../src/features/laboratories/comprehension.js');
const base = process.env.LAB_BASE_URL || 'http://localhost:3000';
const users = [];

async function createUser(name) {
 const user = {id: randomUUID(), email: 'class-qa-' + randomUUID() + '@example.test', token: randomToken()};
 await query('INSERT INTO ashyq_users(id,email,name,created_at,email_verified) VALUES($1,$2,$3,$4,TRUE)', [user.id, user.email, name, Date.now()]);
 users.push(user);
 await query('INSERT INTO ashyq_sessions(token_hash,user_id,expires_at) VALUES($1,$2,$3)', [hash(user.token), user.id, Date.now() + 3600000]);
 return user;
}
async function call(user, body, route = 'classes') {
 const response = await fetch(base + '/api/' + route, {
  method: 'POST',
  headers: {'Content-Type': 'application/json', ...(user ? {Cookie: 'ashyq_session=' + user.token} : {})},
  body: JSON.stringify(body)
 });
 return {status: response.status, data: await response.json()};
}
const ok = async (...args) => {
 const result = await call(...args);
 assert.equal(result.status, 200, JSON.stringify(result.data));
 return result.data;
};
const saveLab = (user, lab, value) => ok(user, {action: 'save', key: 'lab:' + lab, value}, 'records');

const lab = labs.find(item => item.id === 'physics-8-1');
const honest = () => ({
 hypothesis: 'Ток растёт крупнее', conclusion: 'Ток пропорционален напряжению', completed: true,
 samples: [3, 6, 9].map(u => measurement(lab, {...parametersFor(lab), u}, 0)),
 quiz: {answers: correctComprehension(lab).map(String)}
});

try {
 const [teacher, student, late, stranger] = [await createUser('Учитель'), await createUser('Айша'), await createUser('Болат'), await createUser('Чужой')];
 assert.equal((await call(null, {action: 'list'})).status, 401);
 assert.equal((await call(teacher, {action: 'create', name: '  '})).status, 400);
 const created = (await ok(teacher, {action: 'create', name: '8 «Б»'})).class;
 const classId = created.id;
 assert.match(created.code, /^[A-HJKMNP-Z2-9]{6}$/);

 // Joining by code: normalised, idempotent, never for the owner.
 const typed = ' ' + created.code.slice(0, 3).toLowerCase() + '-' + created.code.slice(3);
 const found = (await ok(student, {action: 'find', code: typed})).found;
 assert.deepEqual([found.name, found.teacher, found.own, found.joined], ['8 «Б»', 'Учитель', false, false]);
 assert.ok(!('code' in found));
 assert.equal((await call(student, {action: 'join', code: 'NOPE22'})).status, 404);
 assert.equal((await call(teacher, {action: 'join', code: created.code})).status, 400);
 await ok(student, {action: 'join', code: typed});
 assert.equal((await ok(student, {action: 'join', code: typed})).learning.length, 1);
 await ok(late, {action: 'join', code: created.code});

 // Only the owner can read or change the class; students see no classmates or code.
 for (const user of [student, stranger]) {
  for (const body of [
   {action: 'detail'}, {action: 'rename', name: 'x'}, {action: 'renew-code'}, {action: 'delete'},
   {action: 'assign', labId: 'physics-8-1'}, {action: 'unassign', assignmentId: 'x'}, {action: 'remove-member', userId: late.id}
  ]) assert.equal((await call(user, {...body, classId})).status, 404, body.action);
 }

 // Assignments reference real labs; assigning twice edits the deadline.
 assert.equal((await call(teacher, {action: 'assign', classId, labId: 'missing-1'})).status, 400);
 assert.equal((await call(teacher, {action: 'assign', classId, labId: 'physics-8-1', dueAt: 'soon'})).status, 400);
 const past = Date.now() - 1000;
 await ok(teacher, {action: 'assign', classId, labId: 'physics-8-1', note: 'До урока'});
 let detail = (await ok(teacher, {action: 'assign', classId, labId: 'physics-8-1', dueAt: past, note: 'Новый срок'})).class;
 assert.deepEqual(detail.assignments.map(item => [item.labId, item.dueAt, item.note]), [['physics-8-1', past, 'Новый срок']]);
 await ok(teacher, {action: 'assign', classId, labId: 'physics-7-1'});

 // Merely opening a lab is not progress; completion survives later edits.
 await saveLab(student, 'physics-8-1', {started: false, hypothesis: '', conclusion: '', completed: false, attempts: 0});
 const learning = async user => Object.fromEntries((await ok(user, {action: 'list'})).learning[0].assignments.map(item => [item.labId, item]));
 assert.equal((await learning(student))['physics-8-1'].status, 'none');
 await saveLab(student, 'physics-8-1', {hypothesis: 'Ток растёт крупнее', completed: false});
 assert.equal((await learning(student))['physics-8-1'].status, 'started');
 // The browser's word is not enough: a bare flag and edited readings are stored as unfinished.
 let reply = await saveLab(student, 'physics-8-1', {hypothesis: 'Ток растёт крупнее', completed: true, quiz: {passed: true}});
 assert.deepEqual(reply, {ok: true, verified: false, missing: ['notes', 'measurements', 'questions']});
 const forged = honest();
 forged.samples[2].values[0] += 1;
 assert.deepEqual((await saveLab(student, 'physics-8-1', forged)).missing, ['measurements']);
 assert.equal((await learning(student))['physics-8-1'].status, 'started');
 assert.equal((await ok(student, {action: 'list'}, 'records')).records[0].value.completed, false);
 reply = await saveLab(student, 'physics-8-1', honest());
 assert.equal(reply.verified, true);
 await saveLab(student, 'physics-8-1', {hypothesis: 'Ток растёт ещё крупнее', completed: false});
 await saveLab(stranger, 'physics-8-1', {completed: true});
 const task = (await learning(student))['physics-8-1'];
 assert.equal(task.status, 'done');
 assert.ok(task.completedAt > past);
 detail = (await ok(teacher, {action: 'detail', classId})).class;
 const progress = detail.assignments.find(item => item.labId === 'physics-8-1').progress;
 assert.deepEqual(Object.keys(progress), [student.id]);
 assert.equal(progress[student.id].status, 'done');
 assert.ok(!JSON.stringify(detail).includes('@example.test'));
 assert.deepEqual((await ok(teacher, {action: 'list'})).teaching.map(item => [item.members, item.assignments]), [[2, 2]]);

 // A lab finished before server checks existed is shown as not confirmed, not as completed.
 await query(`INSERT INTO ashyq_records(owner_id,key,value,updated_at,first_completed_at) VALUES($1,'lab:physics-8-1','{"completed":true}',$2,$2)`, [late.id, Date.now()]);
 assert.equal((await learning(late))['physics-8-1'].status, 'unverified');

 // Removing a student, changing the code, leaving and deleting.
 detail = (await ok(teacher, {action: 'remove-member', classId, userId: late.id})).class;
 assert.equal(detail.members.length, 1);
 const renewed = (await ok(teacher, {action: 'renew-code', classId})).class.code;
 assert.notEqual(renewed, created.code);
 assert.equal((await call(late, {action: 'join', code: created.code})).status, 404);
 assert.equal((await ok(teacher, {action: 'rename', classId, name: '9 «Б»'})).class.name, '9 «Б»');
 detail = (await ok(teacher, {action: 'unassign', classId, assignmentId: detail.assignments[0].id})).class;
 assert.equal(detail.assignments.length, 1);
 assert.equal((await ok(student, {action: 'leave', classId})).learning.length, 0);
 await ok(student, {action: 'join', code: renewed});
 assert.equal((await ok(teacher, {action: 'delete', classId})).teaching.length, 0);
 assert.equal((await ok(student, {action: 'list'})).learning.length, 0);
 assert.equal((await ok(student, {action: 'list'}, 'records')).records.length, 1);
 console.log('PASS: class ownership, join codes, assignments, completion status and cleanup');
} finally {
 for (const user of users) await query('DELETE FROM ashyq_users WHERE id=$1 AND email=$2', [user.id, user.email]);
}
