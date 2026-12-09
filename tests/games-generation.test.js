import test from 'node:test';
import assert from 'node:assert/strict';
import {gameExamples, gamePrompt, parseGameItems, requestGameText} from '../src/features/games/generation.js';

test('all 23 engines have generation formats, including the specialized games', () => {
  assert.equal(Object.keys(gameExamples).length, 23);
  for (const template of ['buckets', 'memory', 'timeline', 'reaction', 'scale']) {
    assert.match(gamePrompt('Химия', template), new RegExp(Object.keys(gameExamples[template])[0]));
  }
  const fall = parseGameItems('[{"q":"Судың формуласы?","correct":"H2O","wrong":["CO2","O2"]}]', 'falling');
  assert.equal(fall[0].correct, 'H2O');
});

test('rejects broken JSON and incompatible or incomplete answers before replacing the draft', () => {
  const invalid = [
    ['not JSON', 'balloon'],
    ['[]', 'balloon'],
    ['[{"q":"Q","target":"A"}]', 'balloon'],
    ['[{"q":"Q","target":"A","distractors":["A","B"]}]', 'balloon'],
    ['[{"q":"Q","ans":["A","B"],"correct":4}]', 'quiz'],
    ['[{"q":"Q","ans":["A","B"],"correct":0.5}]', 'quiz'],
    ['[{"formula":"F=ma","q":"Q","correct":"A","options":["B","C"]}]', 'equation'],
    ['[{"text":"Өсімдіктер [оттек] бөледі.","options":["азот"]}]', 'cloze']
  ];
  for (const [value, template] of invalid) assert.throws(() => parseGameItems(value, template), /неполные данные/);
  assert.deepEqual(parseGameItems('```json\n[{"statement":"Суда оттек бар","isTrue":true}]\n```', 'truefalse'), [{statement: 'Суда оттек бар', isTrue: true}]);
});

test('sends an authenticated same-origin request and reads all visible response parts', async () => {
  const answer = await requestGameText('Химия', 'Teacher helper', {json: true, fetcher: async (url, options) => {
    assert.equal(url, '/api/generate');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.headers.Authorization, undefined);
    const body = JSON.parse(options.body);
    assert.equal(body.section, 'games');
    assert.equal(body.request.generationConfig.responseMimeType, 'application/json');
    return Response.json({candidates: [{content: {parts: [{text: 'private reasoning', thought: true}, {text: '[1,'}, {text: '2]'}]}}]});
  }});
  assert.equal(answer, '[1,2]');
});

test('reports backend, timeout, and empty/truncated failures without returning fake content', async () => {
  for (const [status, message] of [[401, 'Войдите в аккаунт.'], [429, 'Лимит генерации временно исчерпан.'], [503, 'Генерация пока не настроена.']]) {
    await assert.rejects(requestGameText('topic', '', {fetcher: async () => Response.json({error: message}, {status})}), {message});
  }
  await assert.rejects(requestGameText('topic', '', {fetcher: async () => { throw new DOMException('Timeout', 'TimeoutError'); }}), /не успел/);
  await assert.rejects(requestGameText('topic', '', {fetcher: async () => Response.json({candidates: []})}), /не вернул/);
  await assert.rejects(requestGameText('topic', '', {fetcher: async () => Response.json({candidates: [{finishReason: 'MAX_TOKENS', content: {parts: [{text: '[{'}]}}]})}), /слишком длинным/);
});
