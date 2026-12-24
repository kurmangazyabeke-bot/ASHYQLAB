import { query } from './db.js';
import { failure, isAdminUser } from './security.js';

export const FREE_INITIAL_CREDITS = 200;
export const FREE_MAX_CREDITS = 200;
export const MONTHLY_REFILL_AMOUNT = 100;
export const INSTAGRAM_BONUS_AMOUNT = 50;

export const CREDIT_COSTS = Object.freeze({
  lab_experiment: 0,
  ai_action: 5,
  ai_chat: 5,
  ai_game_generate: 5,
  ai_doc_edit: 5,
  ai_slide_regenerate: 5,
  ai_image_generate: 5,
  ai_notebook_check: 5,
  document_create: 15,
  game_create: 15,
  presentation_create: 20
});

export function currentMonthKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function monthsBetween(fromKey, toKey) {
  const m1 = /^(\d{4})-(\d{2})$/.exec(String(fromKey || ''));
  const m2 = /^(\d{4})-(\d{2})$/.exec(String(toKey || ''));
  if (!m1 || !m2) return 0;
  const diff = (Number(m2[1]) - Number(m1[1])) * 12 + (Number(m2[2]) - Number(m1[2]));
  return Math.max(0, diff);
}

/**
 * Pure calculation for automatic monthly credit refill on free accounts.
 * - Adds MONTHLY_REFILL_AMOUNT (+100) per elapsed calendar month.
 * - Never exceeds FREE_MAX_CREDITS (200) via monthly refill.
 * - If balance is already >= 200 (e.g. 200 or 250 with Instagram bonus), adds 0.
 */
export function computeMonthlyRefill(balance, lastMonthKey, targetMonthKey = currentMonthKey()) {
  const cur = Math.max(0, Math.floor(Number(balance) || 0));
  const elapsed = monthsBetween(lastMonthKey, targetMonthKey);
  if (elapsed <= 0) return { nextBalance: cur, added: 0, elapsedMonths: 0 };
  if (cur >= FREE_MAX_CREDITS) return { nextBalance: cur, added: 0, elapsedMonths: elapsed };
  const nextBalance = Math.min(FREE_MAX_CREDITS, cur + MONTHLY_REFILL_AMOUNT * elapsed);
  return { nextBalance, added: nextBalance - cur, elapsedMonths: elapsed };
}

export function formatCreditSummary(user) {
  const unlimited = isAdminUser(user);
  const balance = unlimited ? null : Math.max(0, Math.floor(Number(user?.credits ?? FREE_INITIAL_CREDITS)));
  return {
    balance,
    unlimited,
    maxFree: FREE_MAX_CREDITS,
    monthlyRefill: MONTHLY_REFILL_AMOUNT,
    instagramBonusAmount: INSTAGRAM_BONUS_AMOUNT,
    instagramBonusClaimed: Boolean(user?.instagram_bonus_claimed),
    refillMonth: user?.credits_refill_month || currentMonthKey(),
    costs: CREDIT_COSTS
  };
}

/**
 * Ensures the user's monthly credit refill is up to date and returns the fresh user row.
 */
export async function syncUserCredits(user, nowMs = Date.now()) {
  if (!user || !user.id) return user;
  if (isAdminUser(user)) return user;

  const thisMonth = currentMonthKey(nowMs);
  const lastMonth = user.credits_refill_month;

  // Legacy/new row without refill month initialized yet
  if (!lastMonth) {
    const [updated] = await query(
      `UPDATE ashyq_users
       SET credits = COALESCE(credits, $2), credits_refill_month = $3
       WHERE id = $1
       RETURNING *`,
      [user.id, FREE_INITIAL_CREDITS, thisMonth]
    );
    return updated || user;
  }

  const elapsed = monthsBetween(lastMonth, thisMonth);
  if (elapsed <= 0) return user;

  const { nextBalance, added } = computeMonthlyRefill(user.credits, lastMonth, thisMonth);
  const rows = await query(
    `UPDATE ashyq_users
     SET credits = $2, credits_refill_month = $3
     WHERE id = $1 AND credits_refill_month = $4
     RETURNING *`,
    [user.id, nextBalance, thisMonth, lastMonth]
  );

  if (rows[0]) {
    if (added > 0) {
      await query(
        `INSERT INTO ashyq_credit_ledger(user_id, delta, balance_after, reason, meta, created_at)
         VALUES($1, $2, $3, 'monthly_refill', $4::jsonb, $5)`,
        [user.id, added, nextBalance, JSON.stringify({ from: lastMonth, to: thisMonth, elapsed }), nowMs]
      ).catch(() => {});
    }
    return rows[0];
  }

  // Concurrent request already refilled; re-read fresh row
  const [fresh] = await query('SELECT * FROM ashyq_users WHERE id = $1', [user.id]);
  return fresh || user;
}

/**
 * Atomically deducts credits for a paid action.
 * Throws HTTP 402 with clear message if balance is insufficient.
 */
export async function spendCredits(user, cost, reason, meta = {}) {
  if (!user || !user.id) throw failure(401, 'Войдите в аккаунт или зарегистрируйтесь.');
  const amount = Math.max(0, Math.floor(Number(cost) || 0));
  if (amount <= 0 || isAdminUser(user)) {
    return {
      charged: 0,
      unlimited: isAdminUser(user),
      credits: formatCreditSummary(user)
    };
  }

  const synced = await syncUserCredits(user);
  const rows = await query(
    `UPDATE ashyq_users
     SET credits = credits - $2
     WHERE id = $1 AND credits >= $2
     RETURNING *`,
    [synced.id, amount]
  );

  if (!rows[0]) {
    const [latest] = await query('SELECT credits, instagram_bonus_claimed FROM ashyq_users WHERE id = $1', [synced.id]);
    const avail = Math.max(0, Number(latest?.credits ?? 0));
    const bonusTip = !latest?.instagram_bonus_claimed
      ? ' Вы можете получить +50 бонусных кредитов за переход в наш Instagram (@ashyqlab).'
      : '';
    const err = failure(
      402,
      `Недостаточно кредитов: требуется ${amount}, доступно ${avail}.${bonusTip}`
    );
    err.code = 'INSUFFICIENT_CREDITS';
    err.required = amount;
    err.available = avail;
    throw err;
  }

  const updated = rows[0];
  await query(
    `INSERT INTO ashyq_credit_ledger(user_id, delta, balance_after, reason, meta, created_at)
     VALUES($1, $2, $3, $4, $5::jsonb, $6)`,
    [updated.id, -amount, Number(updated.credits), String(reason || 'action'), JSON.stringify(meta || {}), Date.now()]
  ).catch(() => {});

  return {
    charged: amount,
    unlimited: false,
    user: updated,
    credits: formatCreditSummary(updated)
  };
}

/**
 * Refunds credits if an upstream AI/generation call fails after deduction.
 */
export async function refundCredits(user, amount, reason, meta = {}) {
  const refund = Math.max(0, Math.floor(Number(amount) || 0));
  if (!user || !user.id || refund <= 0 || isAdminUser(user)) return null;
  const rows = await query(
    `UPDATE ashyq_users SET credits = credits + $2 WHERE id = $1 RETURNING *`,
    [user.id, refund]
  );
  const updated = rows[0];
  if (updated) {
    await query(
      `INSERT INTO ashyq_credit_ledger(user_id, delta, balance_after, reason, meta, created_at)
       VALUES($1, $2, $3, $4, $5::jsonb, $6)`,
      [updated.id, refund, Number(updated.credits), 'refund:' + String(reason || 'error'), JSON.stringify(meta || {}), Date.now()]
    ).catch(() => {});
  }
  return updated;
}

/**
 * One-time +50 credits bonus for visiting AshyqLab Instagram.
 */
export async function claimInstagramBonus(user) {
  if (!user || !user.id) throw failure(401, 'Войдите в аккаунт, чтобы получить бонусные 50 кредитов.');
  if (isAdminUser(user)) {
    return {
      ok: true,
      awarded: false,
      alreadyClaimed: true,
      delta: 0,
      credits: formatCreditSummary(user)
    };
  }

  const synced = await syncUserCredits(user);
  const rows = await query(
    `UPDATE ashyq_users
     SET credits = credits + $2, instagram_bonus_claimed = TRUE
     WHERE id = $1 AND instagram_bonus_claimed = FALSE
     RETURNING *`,
    [synced.id, INSTAGRAM_BONUS_AMOUNT]
  );

  if (!rows[0]) {
    const [latest] = await query('SELECT * FROM ashyq_users WHERE id = $1', [synced.id]);
    return {
      ok: true,
      awarded: false,
      alreadyClaimed: true,
      delta: 0,
      credits: formatCreditSummary(latest || synced)
    };
  }

  const updated = rows[0];
  await query(
    `INSERT INTO ashyq_credit_ledger(user_id, delta, balance_after, reason, meta, created_at)
     VALUES($1, $2, $3, 'instagram_bonus', '{"source":"instagram"}'::jsonb, $4)`,
    [updated.id, INSTAGRAM_BONUS_AMOUNT, Number(updated.credits), Date.now()]
  ).catch(() => {});

  return {
    ok: true,
    awarded: true,
    alreadyClaimed: false,
    delta: INSTAGRAM_BONUS_AMOUNT,
    credits: formatCreditSummary(updated)
  };
}

export async function getCreditHistory(user, limit = 20) {
  if (!user || !user.id) return [];
  const cap = Math.max(1, Math.min(50, Math.floor(Number(limit) || 20)));
  const rows = await query(
    `SELECT id, delta, balance_after, reason, meta, created_at
     FROM ashyq_credit_ledger
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT $2`,
    [user.id, cap]
  );
  return rows.map(r => ({
    id: Number(r.id),
    delta: Number(r.delta),
    balanceAfter: Number(r.balance_after),
    reason: r.reason,
    meta: r.meta || {},
    createdAt: new Date(Number(r.created_at)).toISOString()
  }));
}
