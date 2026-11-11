import { api,currentUser,failure } from '../server/security.js';
import { saveWork,listWorks,getWork,deleteWork,documentKind } from '../server/works.js';
import { requireSection } from '../server/maintenance.js';

const sectionForDocument = doc => documentKind(doc) === 'presentation' ? 'presentations' : 'documents';
export default api(async (req, res) => {
 const user = await currentUser(req);
 const {action, doc, docId, after} = req.body;
 if (action === 'save') {
  await requireSection(user, sectionForDocument(doc));
  return res.json({doc: await saveWork(user, doc)});
 }
 if (action === 'list') {
  const {items, next} = await listWorks(user, false, after);
  return res.json({docs: items, next});
 }
 if (action === 'get') {
  const doc = await getWork(user, docId);
  await requireSection(user, sectionForDocument(doc));
  return res.json({doc});
 }
 if (action === 'delete') {
  await deleteWork(user, docId);
  return res.json({ok: true});
 }
 throw failure(400, 'Неизвестное действие.');
});
