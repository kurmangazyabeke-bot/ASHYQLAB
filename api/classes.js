import { api, currentUser, failure } from '../server/security.js';
import { limited } from '../server/db.js';
import {
 listClasses, classDetail, createClass, renameClass, renewCode, deleteClass,
 findClass, joinClass, leaveClass, removeMember, assignLab, unassignLab
} from '../server/classes.js';

const changes = {
 rename: renameClass, 'renew-code': renewCode, 'remove-member': removeMember, assign: assignLab, unassign: unassignLab
};

export default api(async (req, res) => {
 const user = await currentUser(req);
 const {action, classId} = req.body;
 if (action === 'list') return res.json(await listClasses(user));
 if (action === 'detail') return res.json({class: await classDetail(user, classId)});
 if (action === 'create') return res.json({class: await classDetail(user, await createClass(user, req.body))});
 if (action === 'find' || action === 'join') {
  // Codes are short, so guessing them is rate limited per account.
  await limited('class-code:' + user.id, 30, 900000);
  if (action === 'find') return res.json({found: await findClass(user, req.body)});
  await joinClass(user, req.body);
  return res.json(await listClasses(user));
 }
 if (action === 'leave') {
  await leaveClass(user, req.body);
  return res.json(await listClasses(user));
 }
 if (action === 'delete') {
  await deleteClass(user, req.body);
  return res.json(await listClasses(user));
 }
 if (Object.hasOwn(changes, action)) {
  await changes[action](user, req.body);
  return res.json({class: await classDetail(user, classId)});
 }
 throw failure(400, 'Неизвестное действие.');
});
