import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  FREE_INITIAL_CREDITS, FREE_MAX_CREDITS, MONTHLY_REFILL_AMOUNT, INSTAGRAM_BONUS_AMOUNT,
  CREDIT_COSTS, computeMonthlyRefill, currentMonthKey, syncUserCredits, spendCredits, refundCredits, claimInstagramBonus
} from '../server/credits.js';
import { HOSTED_ADMIN_ID } from '../server/local-admin.js';

test('credit pricing constants and monthly auto-refill cap rules', () => {
  assert.equal(FREE_INITIAL_CREDITS, 200);
  assert.equal(FREE_MAX_CREDITS, 200);
  assert.equal(MONTHLY_REFILL_AMOUNT, 100);
  assert.equal(INSTAGRAM_BONUS_AMOUNT, 50);
  assert.equal(CREDIT_COSTS.lab_experiment, 0);
  assert.equal(CREDIT_COSTS.ai_action, 5);
  assert.equal(CREDIT_COSTS.document_create, 15);
  assert.equal(CREDIT_COSTS.game_create, 15);
  assert.equal(CREDIT_COSTS.presentation_create, 20);

  // User spent down to 10 credits -> after 1 month receives +100 => 110
  const m1 = computeMonthlyRefill(10, '2026-12', '2027-01');
  assert.equal(m1.added, 100);
  assert.equal(m1.nextBalance, 110);

  // Inactive user with 10 credits after 12 months -> capped strictly at 200 (NEVER 1000!)
  const m12 = computeMonthlyRefill(10, '2026-12', '2027-12');
  assert.equal(m12.nextBalance, 200);
  assert.equal(m12.added, 190);

  // User with 200 credits after 6 months -> stays 200 (+0)
  const full = computeMonthlyRefill(200, '2026-12', '2027-06');
  assert.equal(full.nextBalance, 200);
  assert.equal(full.added, 0);

  // Same month -> no refill
  const same = computeMonthlyRefill(50, '2026-12', '2026-12');
  assert.equal(same.nextBalance, 50);
  assert.equal(same.added, 0);
});

test('PostgreSQL credits lifecycle: refill, spend, 402 insufficient, refund, Instagram +50 once, and unlimited admin', async () => {
  const dotenv = await import('dotenv');
  dotenv.config({ path: '.env.local', quiet: true });
  dotenv.config({ path: '.env.vercel.local', quiet: true });
  const { query } = await import('../server/db.js');

  const testUserId = 'test_cred_' + randomUUID();
  const testEmail = `${testUserId}@example.invalid`;
  const now = Date.now();

  try {
    // 1. Insert new free user with 200 credits, backdated 1 month with 10 credits to test auto-refill
    const [created] = await query(
      `INSERT INTO ashyq_users(id, email, name, created_at, email_verified, credits, credits_refill_month, instagram_bonus_claimed)
       VALUES($1, $2, 'Credit Tester', $3, TRUE, 10, '2026-01', FALSE) RETURNING *`,
      [testUserId, testEmail, now]
    );

    // 2. Auto-refill across multiple elapsed months caps at 200 (never 1000!)
    const refilled = await syncUserCredits(created, Date.UTC(2026, 11, 21));
    assert.equal(Number(refilled.credits), 200);
    assert.equal(refilled.credits_refill_month, '2026-12');

    // 3. Spend 20 (presentation), 15 (document), 15 (game), 5 (AI) => 145 remaining
    const r1 = await spendCredits(refilled, CREDIT_COSTS.presentation_create, 'presentation_create');
    assert.equal(r1.credits.balance, 180);
    const r2 = await spendCredits(r1.user, CREDIT_COSTS.document_create, 'document_create');
    assert.equal(r2.credits.balance, 165);
    const r3 = await spendCredits(r2.user, CREDIT_COSTS.game_create, 'game_create');
    assert.equal(r3.credits.balance, 150);
    const r4 = await spendCredits(r3.user, CREDIT_COSTS.ai_action, 'ai_action');
    assert.equal(r4.credits.balance, 145);

    // 4. Refund works cleanly on upstream error
    const afterRefund = await refundCredits(r4.user, 5, 'ai_action');
    assert.equal(Number(afterRefund.credits), 150);

    // 5. Instagram +50 bonus awarded ONCE, second claim does not add again
    const ig1 = await claimInstagramBonus(afterRefund);
    assert.equal(ig1.awarded, true);
    assert.equal(ig1.delta, 50);
    assert.equal(ig1.credits.balance, 200);
    assert.equal(ig1.credits.instagramBonusClaimed, true);

    const ig2 = await claimInstagramBonus(afterRefund);
    assert.equal(ig2.awarded, false);
    assert.equal(ig2.alreadyClaimed, true);
    assert.equal(ig2.credits.balance, 200);

    // 6. Insufficient credits throws HTTP 402 with INSUFFICIENT_CREDITS
    await query('UPDATE ashyq_users SET credits = 4 WHERE id = $1', [testUserId]);
    const [lowUser] = await query('SELECT * FROM ashyq_users WHERE id = $1', [testUserId]);
    await assert.rejects(
      () => spendCredits(lowUser, 15, 'game_create'),
      err => err.status === 402 && err.code === 'INSUFFICIENT_CREDITS' && err.available === 4 && err.required === 15
    );

    // 7. Admin account is unlimited and never charged
    const fakeAdmin = { id: HOSTED_ADMIN_ID, credits: 0 };
    const adminSpend = await spendCredits(fakeAdmin, 20, 'presentation_create');
    assert.equal(adminSpend.charged, 0);
    assert.equal(adminSpend.unlimited, true);
    assert.equal(adminSpend.credits.unlimited, true);
  } finally {
    await query('DELETE FROM ashyq_users WHERE id = $1', [testUserId]).catch(() => {});
  }
});
