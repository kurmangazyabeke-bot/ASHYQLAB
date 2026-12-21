import { api,currentUser,failure } from '../server/security.js';
import { query } from '../server/db.js';
import { saveWork,listWorks,getWork,deleteWork,shareGame } from '../server/works.js';
import { requireSection } from '../server/maintenance.js';
import { CREDIT_COSTS, spendCredits, refundCredits, formatCreditSummary, syncUserCredits } from '../server/credits.js';

export default api(async (req, res) => {
 const {action, game, gameId, shareToken, after} = req.body;
 const user = await currentUser(req, action !== 'get');
 if (['get', 'save', 'share'].includes(action)) await requireSection(user, 'games');
 if (action === 'get') return res.json({game: await getWork(user, gameId, true, String(shareToken || ''))});
 if (action === 'save') {
  let isNewGame = true;
  if (game?.id && /^[a-zA-Z0-9_-]{1,100}$/.test(String(game.id))) {
   const existing = await query(
    "SELECT 1 FROM ashyq_works WHERE id=$1 AND owner_id=$2 AND kind='game'",
    [String(game.id), user.id]
   );
   isNewGame = existing.length === 0;
  }
  let spendResult = null;
  if (isNewGame) {
   spendResult = await spendCredits(user, CREDIT_COSTS.game_create, 'game_create', {
    template: String(game?.template || 'quiz').slice(0, 40)
   });
  }
  try {
   const saved = await saveWork(user, game, true);
   const credits = spendResult?.credits || formatCreditSummary(await syncUserCredits(user));
   if (!credits.unlimited) res.setHeader('X-Ashyq-Credits-Remaining', String(credits.balance));
   return res.json({game: saved, credits, charged: spendResult?.charged || 0});
  } catch (err) {
   if (spendResult?.charged > 0) {
    await refundCredits(user, spendResult.charged, 'game_create', { error: err.message });
   }
   throw err;
  }
 }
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
