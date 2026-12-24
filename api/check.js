import { api, currentUser, failure } from '../server/security.js';
import { limited } from '../server/db.js';
import { CREDIT_COSTS, spendCredits, refundCredits } from '../server/credits.js';

const ALLOWED_MODES = new Set(['math', 'dictation', 'general']);
const ALLOWED_LANGS = new Set(['kk', 'ru', 'en']);
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGES_PER_GROUP = 3;
const MAX_BASE64_LEN = 1_600_000; // ~1.2 MB decoded per compressed image

function sanitizeImages(rawList, maxCount = MAX_IMAGES_PER_GROUP) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  for (const item of rawList.slice(0, maxCount)) {
    if (!item || typeof item !== 'object') continue;
    const mime = String(item.mimeType || 'image/jpeg').trim().toLowerCase();
    if (!ALLOWED_MIMES.has(mime)) continue;
    let data = String(item.data || '').trim();
    const commaIdx = data.indexOf(',');
    if (data.startsWith('data:') && commaIdx > 0) data = data.slice(commaIdx + 1);
    data = data.replace(/\s+/g, '');
    if (!data || data.length > MAX_BASE64_LEN) continue;
    if (!/^[A-Za-z0-9+/=]+$/.test(data)) continue;
    out.push({ mimeType: mime, data });
  }
  return out;
}

function buildGradingSystemPrompt({ mode, lang, maxScore, subjectLabel }) {
  const langName = lang === 'ru' ? 'русском' : lang === 'en' ? 'English' : 'қазақ';
  const modeRules = mode === 'dictation'
    ? `РЕЖИМ: ПРОВЕРКА ДИКТАНТА / ПИСЬМЕННОЙ ЯЗЫКОВОЙ РАБОТЫ.
- Внимательно прочитай рукописный текст из тетради ученика (учитывай почерк, казахские буквы Ә, І, Ң, Ғ, Ү, Ұ, Қ, Ө, Һ, русские и английские буквы).
- Если учитель загрузил эталонный текст диктанта (текстом или фото) — сравни ПОСЛОВНО и ПОЗНАКОВО (пропущенные слова, лишние слова, замены букв, орфография, пунктуация, заглавные буквы).
- Если эталона нет — проверь грамотность, орфографию, пунктуацию и стиль самого текста.
- Обязательно заполни dictationStats: spellingErrors, punctuationErrors, grammarErrors.`
    : mode === 'math'
      ? `РЕЖИМ: ПРОВЕРКА МАТЕМАТИЧЕСКИХ / ФИЗИЧЕСКИХ / ХИМИЧЕСКИХ ЗАДАЧ.
- Внимательно расшифруй условие, формулы, промежуточные вычисления и итоговый ответ из тетради ученика.
- Если учитель загрузил исходную задачу/ответы (текстом или фото) — сверь условие и каждый шаг решения с задачей учителя.
- Проверь КАЖДЫЙ шаг решения: правильность формулы, подстановку чисел, арифметику, знаки, единицы измерения, конечный ответ.
- Если в промежуточном шаге есть ошибка — точно укажи на какой строке/шаге она произошла, что написал ученик и как должно быть правильно.`
      : `РЕЖИМ: УНИВЕРСАЛЬНАЯ ПРОВЕРКА ДОМАШНЕЙ / КОНТРОЛЬНОЙ РАБОТЫ.
- Внимательно расшифруй все ответы и записи ученика на фото тетради.
- Если учитель предоставил исходное задание или ключи — сравни с ними.
- Проверь правильность каждого пункта, отметь точные ошибки, исправления и сильные стороны.`;

  return `Ты — опытный, внимательный и доброжелательный школьный учитель-эксперт платформы AshyqLab.
Твоя задача: проверить работу ученика по фотографии тетради (и при наличии — по исходному заданию учителя).
Отвечай строго на языке: ${langName}.
Предмет/контекст: ${subjectLabel || mode}.
Максимальный балл: ${maxScore}.

${modeRules}

КРИТИЧЕСКИЕ ПРАВИЛА:
1. Будь максимально точным и честным. НЕ выдумывай ошибки, которых нет, и НЕ пропускай реальные ошибки.
2. Если фото слишком размытое или нечитаемое — честно укажи это в summary и снизь confidence.
3. Верни СТРОГО валидный JSON без markdown-обёрток (без \`\`\`json).

ФОРМАТ JSON:
{
  "verdict": "correct" | "partial" | "incorrect" | "unreadable",
  "score": number (от 0 до ${maxScore}),
  "maxScore": ${maxScore},
  "percentage": number (0..100),
  "suggestedGrade": "5" | "4" | "3" | "2",
  "studentTranscript": "Точный распознанный текст / шаги решения из тетради ученика",
  "taskSummary": "Кратко какая задача или диктант проверялись",
  "summary": "Общий итог проверки в 1-3 предложениях",
  "errors": [
    {
      "location": "Где ошибка (напр. 'Шаг 2', 'Предложение 3', 'Задача №1')",
      "type": "arithmetic" | "formula" | "logic" | "spelling" | "punctuation" | "grammar" | "missing" | "other",
      "studentWrote": "Что именно написал ученик",
      "correction": "Как должно быть правильно",
      "explanation": "Понятное объяснение ошибки"
    }
  ],
  "strengths": ["Что ученик сделал хорошо (1-3 пункта)"],
  "teacherComment": "Готовый вежливый и конструктивный комментарий для ученика (2-4 предложения)",
  "dictationStats": {
    "spellingErrors": number,
    "punctuationErrors": number,
    "grammarErrors": number
  }
}`;
}

function extractJsonObject(rawText) {
  const clean = String(rawText || '').trim();
  const direct = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try {
    return JSON.parse(direct);
  } catch {
    const start = direct.indexOf('{');
    const end = direct.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(direct.slice(start, end + 1));
    }
    throw new Error('Invalid JSON');
  }
}

function normalizeReport(raw, maxScore) {
  const safeMax = Math.max(1, Math.min(100, Math.round(Number(maxScore) || 10)));
  const score = Math.max(0, Math.min(safeMax, Number(raw?.score) || 0));
  const pct = Number.isFinite(Number(raw?.percentage))
    ? Math.max(0, Math.min(100, Math.round(Number(raw.percentage))))
    : Math.round((score / safeMax) * 100);
  const verdict = ['correct', 'partial', 'incorrect', 'unreadable'].includes(raw?.verdict)
    ? raw.verdict
    : (pct >= 90 ? 'correct' : pct >= 45 ? 'partial' : 'incorrect');
  const suggestedGrade = String(raw?.suggestedGrade || (pct >= 85 ? '5' : pct >= 65 ? '4' : pct >= 40 ? '3' : '2')).slice(0, 12);

  const errors = Array.isArray(raw?.errors)
    ? raw.errors.slice(0, 40).map(e => ({
        location: String(e?.location || '').trim().slice(0, 120),
        type: String(e?.type || 'other').trim().slice(0, 32),
        studentWrote: String(e?.studentWrote || '').trim().slice(0, 300),
        correction: String(e?.correction || '').trim().slice(0, 300),
        explanation: String(e?.explanation || '').trim().slice(0, 400)
      }))
    : [];

  const strengths = Array.isArray(raw?.strengths)
    ? raw.strengths.slice(0, 8).map(s => String(s || '').trim().slice(0, 240)).filter(Boolean)
    : [];

  const ds = raw?.dictationStats && typeof raw.dictationStats === 'object' ? raw.dictationStats : {};

  return {
    verdict,
    score: Math.round(score * 10) / 10,
    maxScore: safeMax,
    percentage: pct,
    suggestedGrade,
    studentTranscript: String(raw?.studentTranscript || '').trim().slice(0, 4000),
    taskSummary: String(raw?.taskSummary || '').trim().slice(0, 400),
    summary: String(raw?.summary || '').trim().slice(0, 800),
    errors,
    strengths,
    teacherComment: String(raw?.teacherComment || '').trim().slice(0, 1000),
    dictationStats: {
      spellingErrors: Math.max(0, Math.floor(Number(ds.spellingErrors) || 0)),
      punctuationErrors: Math.max(0, Math.floor(Number(ds.punctuationErrors) || 0)),
      grammarErrors: Math.max(0, Math.floor(Number(ds.grammarErrors) || 0))
    }
  };
}

async function callGeminiVision({ key, parts, systemPrompt, deadline }) {
  const primary = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const models = [...new Set([
    primary,
    'gemini-2.5-flash',
    'gemini-3-flash-preview',
    'gemini-2.5-pro'
  ])];

  let lastStatus = 502;
  let saw429 = false;
  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 6000) break;
    const perAttemptMs = Math.min(35000, remaining);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 4096,
              responseMimeType: 'application/json'
            }
          }),
          signal: AbortSignal.timeout(perAttemptMs)
        }
      );
      const data = await response.json().catch(() => null);
      const text = data?.candidates?.[0]?.content?.parts
        ?.filter(p => !p.thought)
        .map(p => p.text || '')
        .join('')
        .trim();
      if (response.ok && text) {
        return { ok: true, text, model };
      }
      lastStatus = response.status || 502;
      if (response.status === 429) saw429 = true;
      if (![404, 408, 429, 500, 502, 503, 504].includes(response.status)) break;
    } catch {
      lastStatus = 504;
    }
  }
  return { ok: false, status: saw429 ? 429 : lastStatus };
}

export default api(async (req, res) => {
  if (req.method !== 'POST') throw failure(405, 'Метод не поддерживается.');
  const user = await currentUser(req);
  await limited('notebook_check:' + user.id, 40, 900000);

  const key = (process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || '').trim();
  if (!key) throw failure(503, 'Сервис AI-проверки пока не настроен на сервере.');

  const body = req.body || {};
  const mode = ALLOWED_MODES.has(body.mode) ? body.mode : 'general';
  const lang = ALLOWED_LANGS.has(body.lang) ? body.lang : 'kk';
  const maxScore = Math.max(1, Math.min(100, Math.round(Number(body.maxScore) || 10)));
  const subjectLabel = String(body.subject || '').trim().slice(0, 80);
  const studentName = String(body.studentName || '').trim().slice(0, 80);
  const taskText = String(body.taskText || '').trim().slice(0, 6000);
  const answerKeyText = String(body.answerKeyText || '').trim().slice(0, 4000);
  const studentText = String(body.studentText || '').trim().slice(0, 6000);

  const taskImages = sanitizeImages(body.taskImages, 2);
  const studentImages = sanitizeImages(body.studentImages, 3);

  if (studentImages.length === 0 && !studentText) {
    throw failure(400, 'Загрузите фото тетради ученика (или введите текст ответа) для проверки.');
  }

  const spendResult = await spendCredits(user, CREDIT_COSTS.ai_notebook_check, 'ai_notebook_check', {
    mode,
    studentName: studentName || undefined,
    images: studentImages.length
  });

  const parts = [];
  if (taskText || answerKeyText || taskImages.length > 0) {
    let refHeader = '=== ЭТАЛОННОЕ ЗАДАНИЕ УЧИТЕЛЯ ===\n';
    if (taskText) refHeader += `Условие задачи / Текст диктанта:\n${taskText}\n`;
    if (answerKeyText) refHeader += `Ключ / Ожидаемый ответ учителя:\n${answerKeyText}\n`;
    if (taskImages.length > 0) refHeader += `Ниже приложены фото задания учителя (${taskImages.length} шт.):\n`;
    parts.push({ text: refHeader });
    for (const img of taskImages) {
      parts.push({ inline_data: { mime_type: img.mimeType, data: img.data } });
    }
  } else {
    parts.push({ text: 'Учитель не приложил отдельный эталон — определи условие и проверь работу ученика напрямую по его тетради.' });
  }

  let studentHeader = `\n=== РАБОТА УЧЕНИКА${studentName ? ' (' + studentName + ')' : ''} ===\n`;
  if (studentText) studentHeader += `Текстовый ответ ученика:\n${studentText}\n`;
  if (studentImages.length > 0) studentHeader += `Ниже приложены фото тетради ученика (${studentImages.length} шт.):\n`;
  parts.push({ text: studentHeader });
  for (const img of studentImages) {
    parts.push({ inline_data: { mime_type: img.mimeType, data: img.data } });
  }
  parts.push({ text: '\nПроверь работу ученика максимально внимательно и верни JSON строго по схеме.' });

  const systemPrompt = buildGradingSystemPrompt({ mode, lang, maxScore, subjectLabel });
  const result = await callGeminiVision({ key, parts, systemPrompt, deadline: Date.now() + 52000 });

  if (!result.ok) {
    if (spendResult?.charged > 0) {
      await refundCredits(user, spendResult.charged, 'ai_notebook_check', { status: result.status });
    }
    throw failure(
      result.status === 429 ? 429 : 502,
      result.status === 429
        ? 'Лимит AI-проверки временно исчерпан. Повторите через минуту.'
        : 'Сервис AI-проверки временно недоступен. Кредиты возвращены.'
    );
  }

  let parsed;
  try {
    parsed = extractJsonObject(result.text);
  } catch {
    if (spendResult?.charged > 0) {
      await refundCredits(user, spendResult.charged, 'ai_notebook_check', { error: 'invalid_json' });
    }
    throw failure(502, 'AI вернул некорректный формат отчёта. Повторите проверку — кредиты возвращены.');
  }

  const report = normalizeReport(parsed, maxScore);
  if (spendResult?.credits && !spendResult.credits.unlimited) {
    res.setHeader('X-Ashyq-Credits-Remaining', String(spendResult.credits.balance));
  }

  return res.json({
    ok: true,
    studentName: studentName || '',
    mode,
    report,
    credits: spendResult?.credits
  });
});
