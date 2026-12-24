import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: '.env.vercel.local', quiet: true });

import checkHandler from '../api/check.js';
import { query } from '../server/db.js';
import { hash, randomToken } from '../server/security.js';
import { CREDIT_COSTS } from '../server/credits.js';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    body: null,
    headers,
    setHeader(name, value) { headers[String(name).toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; }
  };
  return res;
}

async function callCheck(body, cookie = '') {
  const req = {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      host: 'localhost:3000',
      origin: 'http://localhost:3000',
      ...(cookie ? { cookie } : {})
    },
    socket: { remoteAddress: '127.0.0.1' },
    body
  };
  const res = createMockRes();
  await checkHandler(req, res);
  return res;
}

async function renderMathNotebookJpeg() {
  // Generates a crisp lined-notebook page image with an intentional math error:
  // 2x + 4 = 10 -> 2x = 6 -> x = 4 (should be x = 3!)
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="900" height="520">
      <rect width="900" height="520" fill="#fbf9f3"/>
      <g stroke="#d5e2f2" stroke-width="1.5">
        <line x1="0" y1="80" x2="900" y2="80"/>
        <line x1="0" y1="150" x2="900" y2="150"/>
        <line x1="0" y1="220" x2="900" y2="220"/>
        <line x1="0" y1="290" x2="900" y2="290"/>
        <line x1="0" y1="360" x2="900" y2="360"/>
        <line x1="0" y1="430" x2="900" y2="430"/>
      </g>
      <line x1="95" y1="0" x2="95" y2="520" stroke="#e5a0a0" stroke-width="2"/>
      <text x="130" y="138" font-family="Georgia, serif" font-size="42" fill="#1b3a7a">Задача 1:  2x + 4 = 10</text>
      <text x="130" y="210" font-family="Georgia, serif" font-size="44" fill="#1b3a7a">2x = 10 - 4</text>
      <text x="130" y="280" font-family="Georgia, serif" font-size="44" fill="#1b3a7a">2x = 6</text>
      <text x="130" y="350" font-family="Georgia, serif" font-size="46" font-weight="bold" fill="#1b3a7a">x = 4</text>
      <text x="130" y="420" font-family="Georgia, serif" font-size="38" fill="#1b3a7a">Ответ: x = 4</text>
    </svg>`;
  const buf = await sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
  return buf.toString('base64');
}

test('AshyqCheck API: auth guard, validation, 402 credits, real Vision math photo check, and dictation check', async () => {
  assert.equal(CREDIT_COSTS.ai_notebook_check, 5);

  // 1. Unauthenticated request -> 401
  const unauth = await callCheck({ mode: 'math', studentText: '2+2=4' });
  assert.equal(unauth.statusCode, 401);

  const testUserId = 'test_checker_' + randomUUID();
  const testEmail = `${testUserId}@example.invalid`;
  const token = randomToken();
  const tokenHash = hash(token);
  const now = Date.now();
  const cookie = `ashyq_session=${encodeURIComponent(token)}`;

  try {
    await query(
      `INSERT INTO ashyq_users(id, email, name, created_at, email_verified, credits, credits_refill_month, instagram_bonus_claimed)
       VALUES($1, $2, 'AshyqCheck Teacher', $3, TRUE, 200, '2026-12', FALSE)`,
      [testUserId, testEmail, now]
    );
    await query(
      `INSERT INTO ashyq_sessions(token_hash, user_id, expires_at) VALUES($1, $2, $3)`,
      [tokenHash, testUserId, now + 3600_000]
    );

    // 2. Empty student work -> 400
    const emptyRes = await callCheck({ mode: 'math', lang: 'ru' }, cookie);
    assert.equal(emptyRes.statusCode, 400);

    // 3. Insufficient credits -> 402
    await query('UPDATE ashyq_users SET credits = 3 WHERE id = $1', [testUserId]);
    const lowRes = await callCheck({ mode: 'math', lang: 'ru', studentText: '2+2=5' }, cookie);
    assert.equal(lowRes.statusCode, 402);
    assert.equal(lowRes.body?.code, 'INSUFFICIENT_CREDITS');
    assert.equal(lowRes.body?.required, 5);

    // Restore 200 credits for live AI Vision grading tests
    await query('UPDATE ashyq_users SET credits = 200 WHERE id = $1', [testUserId]);

    if (!(process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY)) {
      throw new Error('Expected GOOGLE_AI_API_KEY or GEMINI_API_KEY to run Vision test');
    }

    // 4. Real Multimodal Vision Math Notebook Photo Grading
    const mathJpegBase64 = await renderMathNotebookJpeg();
    const mathRes = await callCheck({
      mode: 'math',
      lang: 'ru',
      subject: 'Математика · 6 класс',
      studentName: 'Тест Оқушы',
      maxScore: 10,
      taskText: 'Решите уравнение: 2x + 4 = 10',
      answerKeyText: 'x = 3',
      studentImages: [{ mimeType: 'image/jpeg', data: mathJpegBase64 }]
    }, cookie);

    assert.equal(mathRes.statusCode, 200, `Expected 200, got ${mathRes.statusCode}: ${JSON.stringify(mathRes.body)}`);
    assert.equal(mathRes.body?.ok, true);
    assert.equal(mathRes.body?.credits?.balance, 195);
    assert.equal(mathRes.headers['x-ashyq-credits-remaining'], '195');
    assert.ok(mathRes.body?.report, 'report object required');
    assert.ok(mathRes.body.report.errors.length >= 1, `Expected AI to catch x=4 error, report: ${JSON.stringify(mathRes.body.report)}`);
    assert.ok(mathRes.body.report.studentTranscript.length >= 5, 'Expected OCR transcript from notebook image');
    assert.notEqual(mathRes.body.report.verdict, 'correct', 'Should not mark x=4 as fully correct');

    // 5. Real Dictation Grading with Reference Text (Kazakh)
    const dictRes = await callCheck({
      mode: 'dictation',
      lang: 'kk',
      subject: 'Қазақ тілі · Диктант',
      studentName: 'Айжан',
      maxScore: 10,
      taskText: 'Менің Отаным — Қазақстан. Астана — өте әдемі қала.',
      studentText: 'Менің Отаным Қазқстан Астана өте әдеми қала.'
    }, cookie);

    assert.equal(dictRes.statusCode, 200, `Expected 200, got ${dictRes.statusCode}: ${JSON.stringify(dictRes.body)}`);
    assert.equal(dictRes.body?.ok, true);
    assert.equal(dictRes.body?.credits?.balance, 190);
    assert.ok(dictRes.body.report.errors.length >= 1, `Expected dictation errors detected: ${JSON.stringify(dictRes.body.report)}`);
    assert.ok(
      (dictRes.body.report.dictationStats.spellingErrors + dictRes.body.report.dictationStats.punctuationErrors) >= 1,
      'Expected spelling or punctuation errors counted'
    );
  } finally {
    await query('DELETE FROM ashyq_sessions WHERE user_id = $1', [testUserId]).catch(() => {});
    await query('DELETE FROM ashyq_users WHERE id = $1', [testUserId]).catch(() => {});
  }
});
