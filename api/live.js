import { randomBytes } from 'node:crypto';
import { api, currentUser, failure, hash, randomToken } from '../server/security.js';
import { query, limited } from '../server/db.js';
import { requireSection } from '../server/maintenance.js';
import { extractLiveItemsMeta, isValidLiveTemplate } from '../server/live-items.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const ALLOWED_AVATARS = new Set([
  '🎓', '🚀', '🦊', '🐱', '🦁', '🐼', '🦉', '⚡', '🔥', '🌟', '🧠', '🧪', '🎯', '🏆', '🎮', '💎'
]);

function generateRoomCode(len = 6) {
  const bytes = randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

function normalizeCode(raw) {
  return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
}

function cleanName(raw) {
  return String(raw || '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 36);
}

function clientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}

async function cleanupExpiredIfNeeded() {
  if (Math.random() < 0.03) {
    await query('DELETE FROM ashyq_live_sessions WHERE expires_at < $1', [Date.now()]).catch(() => {});
  }
}

async function loadSessionByCode(rawCode) {
  const code = normalizeCode(rawCode);
  if (code.length < 4) throw failure(400, 'Код сессии указан неверно.');
  const rows = await query('SELECT * FROM ashyq_live_sessions WHERE code = $1', [code]);
  const session = rows[0];
  if (!session) throw failure(404, 'Сессия с таким кодом не найдена.');
  if (Number(session.expires_at) < Date.now()) {
    await query('DELETE FROM ashyq_live_sessions WHERE id = $1', [session.id]).catch(() => {});
    throw failure(410, 'Срок действия сессии истёк.');
  }
  return session;
}

async function verifyHost(rawCode, hostToken) {
  if (!hostToken || typeof hostToken !== 'string') throw failure(403, 'Нет прав оператора.');
  const session = await loadSessionByCode(rawCode);
  if (session.host_token_hash !== hash(hostToken)) {
    throw failure(403, 'Неверный токен оператора.');
  }
  return session;
}

async function verifyPlayer(rawCode, playerToken) {
  if (!playerToken || typeof playerToken !== 'string') throw failure(403, 'Сессия участника не найдена.');
  const session = await loadSessionByCode(rawCode);
  const rows = await query(
    'SELECT * FROM ashyq_live_participants WHERE session_id = $1 AND player_token_hash = $2',
    [session.id, hash(playerToken)]
  );
  if (!rows[0]) throw failure(403, 'Участник не найден в этой комнате.');
  return { session, participant: rows[0] };
}

function serializeParticipant(p, now = Date.now()) {
  const answered = Number(p.answered_count) || 0;
  const correct = Number(p.correct_count) || 0;
  const wrong = Number(p.wrong_count) || 0;
  return {
    id: p.id,
    name: p.name,
    avatar: p.avatar || '🎓',
    score: Number(p.score) || 0,
    correctCount: correct,
    wrongCount: wrong,
    answeredCount: answered,
    accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    streak: Number(p.streak) || 0,
    maxStreak: Number(p.max_streak) || 0,
    finished: Boolean(p.finished),
    online: now - Number(p.last_seen_at || 0) < 25000,
    joinedAt: Number(p.joined_at),
    finishedAt: p.finished_at ? Number(p.finished_at) : null
  };
}

async function getRankedParticipants(sessionId) {
  const rows = await query(
    `SELECT * FROM ashyq_live_participants
     WHERE session_id = $1
     ORDER BY score DESC, correct_count DESC, wrong_count ASC, joined_at ASC`,
    [sessionId]
  );
  const now = Date.now();
  return rows.map((row, idx) => ({ ...serializeParticipant(row, now), rank: idx + 1 }));
}

export default api(async (req, res) => {
  await cleanupExpiredIfNeeded();

  if (req.method === 'GET') {
    const code = normalizeCode(req.query?.code);
    if (!code) throw failure(400, 'Укажите код комнаты.');
    const session = await loadSessionByCode(code);
    const [countRow] = await query(
      'SELECT COUNT(*)::int AS cnt FROM ashyq_live_participants WHERE session_id = $1',
      [session.id]
    );
    const itemsMeta = Array.isArray(session.items_meta) ? session.items_meta : [];
    return res.json({
      session: {
        code: session.code,
        title: session.title,
        template: session.template,
        status: session.status,
        mode: session.mode,
        participantCount: Number(countRow?.cnt || 0),
        totalItems: itemsMeta.length
      }
    });
  }

  const body = req.body || {};
  const action = String(body.action || '').trim();

  if (action === 'info') {
    const session = await loadSessionByCode(body.code);
    const [countRow] = await query(
      'SELECT COUNT(*)::int AS cnt FROM ashyq_live_participants WHERE session_id = $1',
      [session.id]
    );
    const itemsMeta = Array.isArray(session.items_meta) ? session.items_meta : [];
    return res.json({
      session: {
        code: session.code,
        title: session.title,
        template: session.template,
        status: session.status,
        mode: session.mode,
        participantCount: Number(countRow?.cnt || 0),
        totalItems: itemsMeta.length
      }
    });
  }

  if (action === 'create') {
    const user = await currentUser(req, false);
    await requireSection(user, 'games');
    await limited('live_create:' + (user?.id || clientIp(req)), 30, 10 * 60 * 1000);

    const template = String(body.template || '').trim().toLowerCase();
    if (!isValidLiveTemplate(template)) throw failure(400, 'Неизвестный тип игры.');

    const payload = body.gamePayload && typeof body.gamePayload === 'object' ? body.gamePayload : null;
    if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
      throw failure(400, 'Добавьте хотя бы один вопрос или элемент перед запуском Live-сессии.');
    }
    if (payload.items.length > 80) {
      throw failure(400, 'Максимум 80 элементов для Live-сессии.');
    }

    const sanitizedPayload = {
      title: String(body.title || payload.title || 'AshyqLab Live').trim().slice(0, 120) || 'AshyqLab Live',
      template,
      items: payload.items,
      settings: {
        timer: Math.max(0, Math.min(600, Number(payload.settings?.timer) || 45)),
        shuffle: Boolean(payload.settings?.shuffle)
      }
    };
    const serializedSize = Buffer.byteLength(JSON.stringify(sanitizedPayload), 'utf8');
    if (serializedSize > 300 * 1024) {
      throw failure(413, 'Слишком большой размер игры для Live-сессии.');
    }

    const mode = body.mode === 'review' ? 'review' : 'game';
    const itemsMeta = extractLiveItemsMeta(template, sanitizedPayload.items);
    const id = 'live_' + randomBytes(12).toString('hex');
    const hostToken = randomToken();
    const hostTokenHash = hash(hostToken);
    const now = Date.now();
    const expiresAt = now + SESSION_TTL_MS;

    let code = '';
    for (let attempt = 0; attempt < 6; attempt++) {
      const candidate = generateRoomCode(6);
      try {
        await query(
          `INSERT INTO ashyq_live_sessions
            (id, code, host_token_hash, host_user_id, title, template, game_payload, items_meta, status, mode, created_at, expires_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,'lobby',$9,$10,$11)`,
          [
            id,
            candidate,
            hostTokenHash,
            user?.id || null,
            sanitizedPayload.title,
            template,
            JSON.stringify(sanitizedPayload),
            JSON.stringify(itemsMeta),
            mode,
            now,
            expiresAt
          ]
        );
        code = candidate;
        break;
      } catch (err) {
        if (err?.code === '23505' && attempt < 5) continue;
        throw err;
      }
    }
    if (!code) throw failure(500, 'Не удалось создать код комнаты.');

    return res.json({
      hostToken,
      session: {
        id,
        code,
        title: sanitizedPayload.title,
        template,
        status: 'lobby',
        mode,
        totalItems: itemsMeta.length,
        itemsMeta,
        createdAt: now
      }
    });
  }

  if (action === 'join') {
    await limited('live_join:' + clientIp(req), 60, 5 * 60 * 1000);
    const session = await loadSessionByCode(body.code);
    if (session.status === 'ended') {
      throw failure(409, 'Эта Live-сессия уже завершена оператором.');
    }

    const name = cleanName(body.name);
    if (!name || name.length < 1) throw failure(400, 'Введите ваше имя для участия.');

    const rawAvatar = String(body.avatar || '🎓').trim();
    const avatar = ALLOWED_AVATARS.has(rawAvatar) ? rawAvatar : '🎓';

    const [countRow] = await query(
      'SELECT COUNT(*)::int AS cnt FROM ashyq_live_participants WHERE session_id = $1',
      [session.id]
    );
    if (Number(countRow?.cnt || 0) >= 200) {
      throw failure(409, 'Комната заполнена (максимум 200 участников).');
    }

    const participantId = 'pl_' + randomBytes(10).toString('hex');
    const playerToken = randomToken();
    const now = Date.now();

    await query(
      `INSERT INTO ashyq_live_participants
        (id, session_id, player_token_hash, name, avatar, joined_at, last_seen_at)
       VALUES ($1,$2,$3,$4,$5,$6,$6)`,
      [participantId, session.id, hash(playerToken), name, avatar, now]
    );

    return res.json({
      participantId,
      playerToken,
      me: { id: participantId, name, avatar, score: 0, correctCount: 0, wrongCount: 0, answeredCount: 0, finished: false },
      session: {
        id: session.id,
        code: session.code,
        title: session.title,
        template: session.template,
        status: session.status,
        mode: session.mode,
        gamePayload: session.game_payload,
        itemsMeta: Array.isArray(session.items_meta) ? session.items_meta : []
      }
    });
  }

  if (action === 'host_state') {
    const session = await verifyHost(body.code, body.hostToken);
    const participants = await getRankedParticipants(session.id);
    const answersRows = await query(
      `SELECT a.participant_id, a.item_index, a.question_label, a.is_correct, a.points, a.answer_text, a.answered_at,
              p.name AS player_name, p.avatar AS player_avatar
       FROM ashyq_live_answers a
       JOIN ashyq_live_participants p ON p.id = a.participant_id
       WHERE a.session_id = $1
       ORDER BY a.answered_at DESC`,
      [session.id]
    );

    const itemsMeta = Array.isArray(session.items_meta) ? session.items_meta : [];
    const matrix = {};
    const statsByIndex = new Map();
    itemsMeta.forEach((m, i) => {
      const idx = Number.isInteger(m?.index) ? m.index : i;
      statsByIndex.set(idx, {
        index: idx,
        label: String(m?.label || `Сұрақ #${idx + 1}`),
        answer: String(m?.answer || ''),
        totalAnswered: 0,
        correctCount: 0,
        wrongCount: 0,
        accuracyPct: 0
      });
    });

    for (const row of answersRows) {
      if (!matrix[row.participant_id]) matrix[row.participant_id] = {};
      const idx = Number(row.item_index);
      matrix[row.participant_id][idx] = {
        isCorrect: Boolean(row.is_correct),
        points: Number(row.points) || 0,
        answerText: String(row.answer_text || ''),
        answeredAt: Number(row.answered_at)
      };

      if (!statsByIndex.has(idx)) {
        statsByIndex.set(idx, {
          index: idx,
          label: String(row.question_label || `Тапсырма #${idx + 1}`),
          answer: '',
          totalAnswered: 0,
          correctCount: 0,
          wrongCount: 0,
          accuracyPct: 0
        });
      }
      const stat = statsByIndex.get(idx);
      stat.totalAnswered += 1;
      if (row.is_correct) stat.correctCount += 1;
      else stat.wrongCount += 1;
    }

    const questionStats = [...statsByIndex.values()]
      .sort((a, b) => a.index - b.index)
      .map(s => ({
        ...s,
        accuracyPct: s.totalAnswered > 0 ? Math.round((s.correctCount / s.totalAnswered) * 100) : 0
      }));

    const recentFeed = answersRows.slice(0, 15).map(r => ({
      participantId: r.participant_id,
      playerName: r.player_name,
      playerAvatar: r.player_avatar || '🎓',
      itemIndex: Number(r.item_index),
      questionLabel: r.question_label || statsByIndex.get(Number(r.item_index))?.label || `#${Number(r.item_index) + 1}`,
      isCorrect: Boolean(r.is_correct),
      points: Number(r.points) || 0,
      answerText: String(r.answer_text || ''),
      answeredAt: Number(r.answered_at)
    }));

    const totalAnswers = answersRows.length;
    const totalCorrect = answersRows.reduce((acc, r) => acc + (r.is_correct ? 1 : 0), 0);
    const finishedCount = participants.filter(p => p.finished).length;

    return res.json({
      session: {
        id: session.id,
        code: session.code,
        title: session.title,
        template: session.template,
        status: session.status,
        mode: session.mode,
        totalItems: Math.max(itemsMeta.length, questionStats.length),
        itemsMeta,
        createdAt: Number(session.created_at),
        startedAt: session.started_at ? Number(session.started_at) : null,
        endedAt: session.ended_at ? Number(session.ended_at) : null
      },
      summary: {
        participantCount: participants.length,
        onlineCount: participants.filter(p => p.online).length,
        finishedCount,
        totalAnswers,
        overallAccuracy: totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0
      },
      participants,
      matrix,
      questionStats,
      recentFeed
    });
  }

  if (action === 'host_control') {
    const session = await verifyHost(body.code, body.hostToken);
    const command = String(body.command || '').trim();
    const now = Date.now();

    if (command === 'start') {
      const nextMode = body.mode === 'review' ? 'review' : body.mode === 'game' ? 'game' : session.mode;
      await query(
        `UPDATE ashyq_live_sessions
         SET status = 'active', mode = $2, started_at = COALESCE(started_at, $3), ended_at = NULL
         WHERE id = $1`,
        [session.id, nextMode, now]
      );
      return res.json({ ok: true, status: 'active', mode: nextMode });
    }

    if (command === 'end') {
      await query(
        `UPDATE ashyq_live_sessions SET status = 'ended', ended_at = $2 WHERE id = $1`,
        [session.id, now]
      );
      return res.json({ ok: true, status: 'ended' });
    }

    if (command === 'restart') {
      await query('DELETE FROM ashyq_live_answers WHERE session_id = $1', [session.id]);
      await query(
        `UPDATE ashyq_live_participants
         SET score = 0, correct_count = 0, wrong_count = 0, answered_count = 0, streak = 0, max_streak = 0, finished = FALSE, finished_at = NULL
         WHERE session_id = $1`,
        [session.id]
      );
      await query(
        `UPDATE ashyq_live_sessions SET status = 'lobby', started_at = NULL, ended_at = NULL WHERE id = $1`,
        [session.id]
      );
      return res.json({ ok: true, status: 'lobby' });
    }

    if (command === 'set_mode') {
      const nextMode = body.mode === 'review' ? 'review' : 'game';
      await query('UPDATE ashyq_live_sessions SET mode = $2 WHERE id = $1', [session.id, nextMode]);
      return res.json({ ok: true, mode: nextMode });
    }

    if (command === 'kick') {
      const pid = String(body.participantId || '').trim();
      if (!pid) throw failure(400, 'Не указан участник.');
      await query('DELETE FROM ashyq_live_participants WHERE id = $1 AND session_id = $2', [pid, session.id]);
      return res.json({ ok: true });
    }

    throw failure(400, 'Неизвестная команда оператора.');
  }

  if (action === 'player_state') {
    const { session, participant } = await verifyPlayer(body.code, body.playerToken);
    const now = Date.now();
    await query('UPDATE ashyq_live_participants SET last_seen_at = $2 WHERE id = $1', [participant.id, now]);
    const ranked = await getRankedParticipants(session.id);
    const me = ranked.find(p => p.id === participant.id) || serializeParticipant(participant, now);
    return res.json({
      status: session.status,
      mode: session.mode,
      title: session.title,
      template: session.template,
      participantCount: ranked.length,
      totalItems: Array.isArray(session.items_meta) ? session.items_meta.length : 0,
      me,
      leaderboard: ranked.slice(0, 10)
    });
  }

  if (action === 'answer') {
    const { session, participant } = await verifyPlayer(body.code, body.playerToken);
    if (session.status === 'ended') {
      throw failure(409, 'Сессия уже завершена.');
    }

    const itemIndex = Math.max(0, Math.min(200, Math.floor(Number(body.itemIndex) || 0)));
    const isCorrect = Boolean(body.isCorrect);
    const points = Math.max(0, Math.min(5000, Math.floor(Number(body.points) || 0)));
    const questionLabel = String(body.questionLabel || '').trim().slice(0, 160);
    const answerText = String(body.answerText || '').trim().slice(0, 160);
    const allowRetry = Boolean(body.allowRetry);
    const now = Date.now();

    if (allowRetry) {
      await query(
        `INSERT INTO ashyq_live_answers
          (session_id, participant_id, item_index, question_label, is_correct, points, answer_text, answered_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (participant_id, item_index) DO UPDATE SET
           is_correct = CASE WHEN EXCLUDED.is_correct THEN TRUE ELSE ashyq_live_answers.is_correct END,
           points = GREATEST(ashyq_live_answers.points, EXCLUDED.points),
           answer_text = CASE WHEN EXCLUDED.answer_text <> '' THEN EXCLUDED.answer_text ELSE ashyq_live_answers.answer_text END,
           answered_at = EXCLUDED.answered_at`,
        [session.id, participant.id, itemIndex, questionLabel, isCorrect, points, answerText, now]
      );
    } else {
      await query(
        `INSERT INTO ashyq_live_answers
          (session_id, participant_id, item_index, question_label, is_correct, points, answer_text, answered_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (participant_id, item_index) DO NOTHING`,
        [session.id, participant.id, itemIndex, questionLabel, isCorrect, points, answerText, now]
      );
    }

    const [agg] = await query(
      `SELECT
         COUNT(*)::int AS answered_count,
         COUNT(*) FILTER (WHERE is_correct)::int AS correct_count,
         COUNT(*) FILTER (WHERE NOT is_correct)::int AS wrong_count,
         COALESCE(SUM(points), 0)::int AS sum_points
       FROM ashyq_live_answers
       WHERE participant_id = $1`,
      [participant.id]
    );

    const nextStreak = isCorrect ? (Number(participant.streak) || 0) + 1 : 0;
    const nextMaxStreak = Math.max(Number(participant.max_streak) || 0, nextStreak);
    const reportedScore = Math.max(0, Math.min(1000000, Math.floor(Number(body.totalScore) || 0)));
    const nextScore = Math.max(Number(participant.score) || 0, Number(agg?.sum_points || 0), reportedScore);
    const markFinished = Boolean(body.finished) || Boolean(participant.finished);

    await query(
      `UPDATE ashyq_live_participants
       SET score = $2,
           correct_count = $3,
           wrong_count = $4,
           answered_count = $5,
           streak = $6,
           max_streak = $7,
           finished = $8,
           finished_at = CASE WHEN $8 AND finished_at IS NULL THEN $9 ELSE finished_at END,
           last_seen_at = $9
       WHERE id = $1`,
      [
        participant.id,
        nextScore,
        Number(agg?.correct_count || 0),
        Number(agg?.wrong_count || 0),
        Number(agg?.answered_count || 0),
        nextStreak,
        nextMaxStreak,
        markFinished,
        now
      ]
    );

    const ranked = await getRankedParticipants(session.id);
    const me = ranked.find(p => p.id === participant.id);
    return res.json({ ok: true, me, participantCount: ranked.length });
  }

  if (action === 'finish') {
    const { session, participant } = await verifyPlayer(body.code, body.playerToken);
    const now = Date.now();
    const reportedScore = Math.max(0, Math.min(1000000, Math.floor(Number(body.totalScore) || 0)));
    const nextScore = Math.max(Number(participant.score) || 0, reportedScore);

    await query(
      `UPDATE ashyq_live_participants
       SET score = $2, finished = TRUE, finished_at = COALESCE(finished_at, $3), last_seen_at = $3
       WHERE id = $1`,
      [participant.id, nextScore, now]
    );

    const ranked = await getRankedParticipants(session.id);
    const me = ranked.find(p => p.id === participant.id);
    return res.json({
      ok: true,
      me,
      participantCount: ranked.length,
      leaderboard: ranked.slice(0, 10)
    });
  }

  throw failure(400, 'Неизвестное действие Live-сессии.');
});
