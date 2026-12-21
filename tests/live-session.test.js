import test from 'node:test';
import assert from 'node:assert/strict';
import { extractLiveItemsMeta, isValidLiveTemplate } from '../server/live-items.js';

const ALL_23_TEMPLATES = [
  'quiz', 'truefalse', 'match', 'flashcards', 'odd',
  'balloon', 'spacerace', 'blitz', 'falling', 'wheel', 'box',
  'buckets', 'ladder', 'minefield', 'timeline', 'memory',
  'wordsearch', 'cloze', 'anagram', 'sentence',
  'reaction', 'scale', 'equation'
];

test('all 23 game templates are recognized and extract non-empty matrix metadata', () => {
  assert.equal(ALL_23_TEMPLATES.length, 23);
  for (const tpl of ALL_23_TEMPLATES) {
    assert.equal(isValidLiveTemplate(tpl), true, `template ${tpl} must be valid`);
  }
  assert.equal(isValidLiveTemplate('unknown_game'), false);

  const quizMeta = extractLiveItemsMeta('quiz', [
    { q: 'Q1?', ans: ['A', 'B', 'C', 'D'], correct: 2 }
  ]);
  assert.equal(quizMeta.length, 1);
  assert.equal(quizMeta[0].label, 'Q1?');
  assert.equal(quizMeta[0].answer, 'C');

  const bucketsMeta = extractLiveItemsMeta('buckets', [
    { bucketA: 'Металдар', bucketB: 'Бейметалдар', elements: [{ text: 'Fe', b: 'A' }, { text: 'O', b: 'B' }] }
  ]);
  assert.equal(bucketsMeta.length, 2);
  assert.equal(bucketsMeta[0].answer, 'Металдар');
  assert.equal(bucketsMeta[1].answer, 'Бейметалдар');

  const clozeMeta = extractLiveItemsMeta('cloze', [
    { text: 'Процесс [фотосинтез] и газ [оттек].', options: ['азот'] }
  ]);
  assert.equal(clozeMeta.length, 2);
  assert.equal(clozeMeta[0].answer, 'фотосинтез');
  assert.equal(clozeMeta[1].answer, 'оттек');

  const wsMeta = extractLiveItemsMeta('wordsearch', [
    { words: ['АТОМ', 'КҮШ'], hint: 'Физика' }
  ]);
  assert.equal(wsMeta.length, 2);
  assert.equal(wsMeta[1].answer, 'КҮШ');
});

test('end-to-end /api/live host + 2 students flow (game & review matrix)', async () => {
  const { app } = await import('../server.js');
  const { query } = await import('../server/db.js');

  const server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  let createdSessionId = null;

  async function postLive(body) {
    const res = await fetch(`${base}/api/live`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  try {
    // 1. Host creates a live session
    const created = await postLive({
      action: 'create',
      title: 'Тест Физика Live',
      template: 'quiz',
      mode: 'game',
      gamePayload: {
        title: 'Тест Физика Live',
        template: 'quiz',
        settings: { timer: 30, shuffle: true },
        items: [
          { q: 'Күш өлшем бірлігі?', ans: ['Ньютон', 'Джоуль', 'Ватт', 'Ом'], correct: 0 },
          { q: 'Жарық жылдамдығы?', ans: ['340 м/с', '300 000 км/с', '100 км/сағ', '9.8 м/с²'], correct: 1 },
          { q: 'Су формуласы?', ans: ['CO2', 'O2', 'H2O', 'NaCl'], correct: 2 }
        ]
      }
    });
    assert.equal(created.status, 200);
    assert.equal(created.data.session.code.length, 6);
    assert.equal(created.data.session.totalItems, 3);
    assert.ok(created.data.hostToken);
    const { code } = created.data.session;
    const { hostToken } = created.data;
    createdSessionId = created.data.session.id;

    // 2. Public GET /api/live?code=
    const infoRes = await fetch(`${base}/api/live?code=${code}`);
    assert.equal(infoRes.status, 200);
    const infoData = await infoRes.json();
    assert.equal(infoData.session.title, 'Тест Физика Live');
    assert.equal(infoData.session.participantCount, 0);

    // 3. Two students join
    const s1 = await postLive({ action: 'join', code, name: 'Арман', avatar: '🚀' });
    const s2 = await postLive({ action: 'join', code, name: 'Айдана', avatar: '🦊' });
    assert.equal(s1.status, 200);
    assert.equal(s2.status, 200);
    assert.equal(s1.data.session.status, 'lobby');

    // 4. Host starts game in review mode then switches to game
    const startRes = await postLive({ action: 'host_control', code, hostToken, command: 'start', mode: 'review' });
    assert.equal(startRes.status, 200);
    assert.equal(startRes.data.status, 'active');
    assert.equal(startRes.data.mode, 'review');

    // 5. Student 1 gets 3/3 right; Student 2 gets Q1 right, Q2 wrong, Q3 right
    await postLive({ action: 'answer', code, playerToken: s1.data.playerToken, itemIndex: 0, questionLabel: 'Күш өлшем бірлігі?', isCorrect: true, points: 50, answerText: 'Ньютон', totalScore: 50 });
    await postLive({ action: 'answer', code, playerToken: s1.data.playerToken, itemIndex: 1, questionLabel: 'Жарық жылдамдығы?', isCorrect: true, points: 100, answerText: '300 000 км/с', totalScore: 150 });
    await postLive({ action: 'answer', code, playerToken: s1.data.playerToken, itemIndex: 2, questionLabel: 'Су формуласы?', isCorrect: true, points: 100, answerText: 'H2O', totalScore: 250 });
    const f1 = await postLive({ action: 'finish', code, playerToken: s1.data.playerToken, totalScore: 250 });
    assert.equal(f1.status, 200);
    assert.equal(f1.data.me.rank, 1);

    await postLive({ action: 'answer', code, playerToken: s2.data.playerToken, itemIndex: 0, questionLabel: 'Күш өлшем бірлігі?', isCorrect: true, points: 50, answerText: 'Ньютон', totalScore: 50 });
    await postLive({ action: 'answer', code, playerToken: s2.data.playerToken, itemIndex: 1, questionLabel: 'Жарық жылдамдығы?', isCorrect: false, points: 0, answerText: '340 м/с', totalScore: 50 });
    await postLive({ action: 'answer', code, playerToken: s2.data.playerToken, itemIndex: 2, questionLabel: 'Су формуласы?', isCorrect: true, points: 50, answerText: 'H2O', totalScore: 100 });
    await postLive({ action: 'finish', code, playerToken: s2.data.playerToken, totalScore: 100 });

    // 6. Host reads full analytics state & matrix
    const stateRes = await postLive({ action: 'host_state', code, hostToken });
    assert.equal(stateRes.status, 200);
    assert.equal(stateRes.data.summary.participantCount, 2);
    assert.equal(stateRes.data.summary.finishedCount, 2);
    assert.equal(stateRes.data.summary.overallAccuracy, 83); // 5 / 6 = 83%
    assert.equal(stateRes.data.participants[0].name, 'Арман');
    assert.equal(stateRes.data.participants[0].score, 250);
    assert.equal(stateRes.data.participants[1].name, 'Айдана');
    assert.equal(stateRes.data.participants[1].score, 100);
    assert.equal(stateRes.data.matrix[s1.data.participantId][1].isCorrect, true);
    assert.equal(stateRes.data.matrix[s2.data.participantId][1].isCorrect, false);
    assert.equal(stateRes.data.questionStats[0].accuracyPct, 100);
    assert.equal(stateRes.data.questionStats[1].accuracyPct, 50);
    assert.equal(stateRes.data.questionStats[2].accuracyPct, 100);
    assert.equal(stateRes.data.recentFeed.length, 6);

    // 7. Unauthorized host_state rejected
    const badHost = await postLive({ action: 'host_state', code, hostToken: 'wrong-token' });
    assert.equal(badHost.status, 403);

    // 8. Host restarts session and checks clean reset
    const restartRes = await postLive({ action: 'host_control', code, hostToken, command: 'restart' });
    assert.equal(restartRes.status, 200);
    assert.equal(restartRes.data.status, 'lobby');
    const afterRestart = await postLive({ action: 'host_state', code, hostToken });
    assert.equal(afterRestart.data.summary.totalAnswers, 0);
    assert.equal(afterRestart.data.participants.length, 2);
    assert.equal(afterRestart.data.participants[0].score, 0);
  } finally {
    if (createdSessionId) {
      await query('DELETE FROM ashyq_live_sessions WHERE id = $1', [createdSessionId]).catch(() => {});
    }
    server.close();
  }
});
