import { api,currentUser,failure } from '../server/security.js';
import { saveWork,listWorks,getWork,deleteWork,shareGame } from '../server/works.js';
import { requireSection } from '../server/maintenance.js';
export default api(async (req, res) => {
 const {action, game, gameId, shareToken, after} = req.body;
 const user = await currentUser(req, action !== 'get');
 if (['get', 'save', 'share'].includes(action)) await requireSection(user, 'games');
 if (action === 'get') return res.json({game: await getWork(user, gameId, true, String(shareToken || ''))});
 if (action === 'save') return res.json({game: await saveWork(user, game, true)});
 if (action === 'list') {
  const {items, next} = await listWorks(user, true, after);
  return res.json({games: items, next});
 }
 if (action === 'delete') {
  await deleteWork(user, gameId, true);
  return res.json({ok: true});
 }
 if (action === 'share') return res.json({shareToken: await shareGame(user, gameId)});
 throw failure(400, 'Неизвестное действие.');
});
