import { api, currentUser, failure } from '../server/security.js';
import { limited } from '../server/db.js';
import { requireSection } from '../server/maintenance.js';
import { CREDIT_COSTS, spendCredits, refundCredits } from '../server/credits.js';

function normalizeBaseUrl(raw) {
  const value = String(raw || '').trim().replace(/\/+$/, '');
  if (!value) return '';
  return value.endsWith('/v1') ? value : `${value}/v1`;
}

function getAlemEndpoints() {
  const baseUrl = normalizeBaseUrl(process.env.ALEM_LLM_BASE_URL || process.env.ALEM_BASE_URL);
  if (!baseUrl) return [];
  const shared = (process.env.ALEM_API_KEY || '').trim();
  const list = [];
  const qwenKey = (process.env.ALEM_QWEN_API_KEY || shared).trim();
  const qwenModel = (process.env.ALEM_QWEN_MODEL || '').trim();
  if (qwenKey && qwenModel) list.push({ baseUrl, apiKey: qwenKey, model: qwenModel });
  const llmKey = (process.env.ALEM_LLM_API_KEY || shared).trim();
  const llmModel = (process.env.ALEM_LLM_MODEL || '').trim();
  if (llmKey && llmModel && llmModel !== qwenModel) list.push({ baseUrl, apiKey: llmKey, model: llmModel });
  return list;
}

function toOpenAiMessages(contents, systemInstruction) {
  const messages = [];
  const sysText = systemInstruction?.parts?.map(part => part?.text || '').filter(Boolean).join('\n').trim();
  if (sysText) messages.push({ role: 'system', content: sysText });
  for (const item of contents) {
    const text = Array.isArray(item?.parts)
      ? item.parts.map(part => part?.text || '').filter(Boolean).join('\n')
      : String(item?.content || '');
    if (!text) continue;
    messages.push({ role: item?.role === 'model' ? 'assistant' : 'user', content: text });
  }
  return messages;
}

async function callGeminiWithFallback({ key, body, deadline }) {
  const primary = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const models = [...new Set([
    primary,
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-2.5-flash',
    'gemini-2.5-pro'
  ])];

  let saw429 = false;
  let lastStatus = 502;
  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 4000) break;
    const perAttemptMs = Math.min(18000, remaining);
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(perAttemptMs)
        }
      );
      const data = await response.json().catch(() => null);
      if (response.ok && data?.candidates?.length) {
        return { ok: true, data };
      }
      lastStatus = response.status || 502;
      if (response.status === 429) saw429 = true;
      // Retry/fall back on transient overload, rate-limit, timeout, or retired model
      if (![404, 408, 429, 500, 502, 503, 504].includes(response.status)) {
        break;
      }
    } catch {
      lastStatus = 504;
    }
  }
  return { ok: false, status: saw429 ? 429 : lastStatus };
}

async function callAlemFallback({ contents, systemInstruction, generationConfig, deadline }) {
  const endpoints = getAlemEndpoints();
  if (!endpoints.length) return { ok: false };
  const messages = toOpenAiMessages(contents, systemInstruction);
  if (!messages.length) return { ok: false };

  for (const ep of endpoints) {
    const remaining = deadline - Date.now();
    if (remaining < 4000) break;
    const payload = {
      model: ep.model,
      messages,
      temperature: Math.min(1, Math.max(0, Number(generationConfig?.temperature) || 0.4)),
      max_tokens: Math.min(8192, Number(generationConfig?.maxOutputTokens) || 4096)
    };
    try {
      const response = await fetch(`${ep.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ep.apiKey}`
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(Math.min(24000, remaining))
      });
      const data = await response.json().catch(() => null);
      const text = data?.choices?.[0]?.message?.content;
      if (response.ok && typeof text === 'string' && text.trim()) {
        return {
          ok: true,
          data: {
            candidates: [{
              content: { role: 'model', parts: [{ text }] },
              finishReason: 'STOP'
            }]
          }
        };
      }
    } catch {
      // Try next Alem endpoint
    }
  }
  return { ok: false };
}

export default api(async (req, res) => {
  const user = await currentUser(req);
  const section = req.body.section;
  await requireSection(
    user,
    ...(['documents', 'games', 'presentations'].includes(section)
      ? [section]
      : ['documents', 'games', 'presentations'])
  );
  await limited('generation:' + user.id, 30, 900000);

  const key = (process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY || '').trim();
  const hasAlem = getAlemEndpoints().length > 0;
  if (!key && !hasAlem) {
    throw failure(503, 'Генерация пока не настроена. Попробуйте позже.');
  }

  const request = req.body.request || {};
  const provider = req.body.provider || 'gemini';
  let contents;
  let systemInstruction;
  let generationConfig;

  if (provider === 'openai') {
    const messages = Array.isArray(request.messages) ? request.messages : [];
    systemInstruction = {
      parts: [{ text: messages.filter(item => item.role === 'system').map(item => String(item.content)).join('\n') }]
    };
    contents = messages
      .filter(item => item.role !== 'system')
      .map(item => ({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(item.content) }]
      }));
    generationConfig = {
      temperature: Math.min(1, Math.max(0, Number(request.temperature) || 0.4)),
      ...(request.response_format?.type === 'json_object' ? { responseMimeType: 'application/json' } : {})
    };
  } else {
    contents = request.contents;
    systemInstruction = request.system_instruction || request.systemInstruction;
    generationConfig = request.generationConfig || {};
  }

  if (!Array.isArray(contents) || !contents.length || JSON.stringify(contents).length > 100000) {
    throw failure(400, 'Некорректный запрос генерации.');
  }

  const feature = String(req.body.feature || '').trim().toLowerCase();
  let cost = CREDIT_COSTS.ai_action; // 5 credits default for AI tools & chat
  let reason = 'ai_action';
  if (feature === 'document_create') {
    cost = CREDIT_COSTS.document_create; // 15 credits
    reason = 'document_create';
  } else if (feature === 'presentation_create') {
    cost = CREDIT_COSTS.presentation_create; // 20 credits
    reason = 'presentation_create';
  } else if (feature === 'ai_game_generate' || section === 'games') {
    cost = CREDIT_COSTS.ai_game_generate; // 5 credits
    reason = feature || 'ai_game_generate';
  } else if (feature === 'ai_doc_edit') {
    cost = CREDIT_COSTS.ai_doc_edit; // 5 credits
    reason = 'ai_doc_edit';
  }

  const spendResult = await spendCredits(user, cost, reason, { section: section || 'ai', feature: reason });

  const body = {
    contents,
    generationConfig: {
      temperature: 0.4,
      ...generationConfig,
      maxOutputTokens: Math.min(16000, Number(generationConfig.maxOutputTokens) || 12000)
    }
  };
  if (systemInstruction?.parts?.some(part => part.text)) {
    body.systemInstruction = systemInstruction;
  }

  const deadline = Date.now() + 52000;
  let result = key ? await callGeminiWithFallback({ key, body, deadline }) : { ok: false, status: 503 };

  if (!result.ok && hasAlem) {
    const alem = await callAlemFallback({ contents, systemInstruction, generationConfig: body.generationConfig, deadline });
    if (alem.ok) result = alem;
  }

  if (!result.ok) {
    if (spendResult?.charged > 0) {
      await refundCredits(user, spendResult.charged, reason, { status: result.status });
    }
    throw failure(
      result.status === 429 ? 429 : 502,
      result.status === 429
        ? 'Лимит генерации временно исчерпан. Попробуйте позже.'
        : 'Сервис генерации временно недоступен.'
    );
  }

  if (spendResult?.credits && !spendResult.credits.unlimited) {
    res.setHeader('X-Ashyq-Credits-Remaining', String(spendResult.credits.balance));
  }

  if (provider === 'openai') {
    const text = result.data.candidates?.[0]?.content?.parts
      ?.filter(part => !part.thought)
      .map(part => part.text || '')
      .join('') || '';
    return res.json({ choices: [{ message: { content: text } }], credits: spendResult?.credits });
  }
  res.json({ ...result.data, credits: spendResult?.credits });
});
