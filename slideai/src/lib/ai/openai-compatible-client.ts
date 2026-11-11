import { AlemEndpointConfig, AlemModelRole } from "@/lib/ai/config";
import { logAiEvent, redactSecrets } from "@/lib/ai/logger";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export class AiProviderError extends Error {
  public readonly role: AlemModelRole;
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly retryable: boolean;

  constructor(params: {
    message: string;
    role: AlemModelRole;
    code: string;
    statusCode?: number;
    retryable: boolean;
  }) {
    super(params.message);
    this.name = "AiProviderError";
    this.role = params.role;
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.retryable = params.retryable;
  }
}

export interface EndpointConnectionCheckResult {
  role: AlemModelRole;
  configured: boolean;
  ok: boolean;
  statusCode?: number;
  latencyMs: number;
  modelId: string | null;
  modelFound?: boolean;
  error?: string;
}

interface RoleSemaphoreState {
  active: number;
  queue: Array<() => void>;
}

const roleSemaphores: Record<AlemModelRole, RoleSemaphoreState> = {
  qwen: { active: 0, queue: [] },
  "alem-llm": { active: 0, queue: [] },
};

async function withRoleConcurrencyLimit<T>(
  role: AlemModelRole,
  maxConcurrent: number,
  fn: () => Promise<T>
): Promise<T> {
  const limit = Math.max(1, maxConcurrent || 2);
  const state = roleSemaphores[role];

  if (state.active >= limit) {
    await new Promise<void>((resolve) => {
      state.queue.push(resolve);
    });
  }

  state.active++;
  try {
    return await fn();
  } finally {
    state.active = Math.max(0, state.active - 1);
    const next = state.queue.shift();
    if (next) next();
  }
}

export function buildChatCompletionsUrl(baseUrl: string): string {
  const clean = baseUrl.replace(/\/+$/, "");
  if (clean.endsWith("/chat/completions")) {
    return clean;
  }
  if (/\/v\d+$/i.test(clean) || clean.endsWith("/openai")) {
    return `${clean}/chat/completions`;
  }
  return `${clean}/v1/chat/completions`;
}

export function buildModelsListUrl(baseUrl: string): string {
  const clean = baseUrl.replace(/\/+$/, "").replace(/\/chat\/completions$/i, "");
  if (clean.endsWith("/models")) {
    return clean;
  }
  if (/\/v\d+$/i.test(clean) || clean.endsWith("/openai")) {
    return `${clean}/models`;
  }
  return `${clean}/v1/models`;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

/**
 * Проверка доступности модели ALEM Plus на сервере (GET /models) без раскрытия секретов.
 */
export async function verifyEndpointConnection(
  endpoint: AlemEndpointConfig,
  fetchImpl: typeof fetch = fetch
): Promise<EndpointConnectionCheckResult> {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY_VIOLATION: Проверка подключения AI-провайдера разрешена только на сервере."
    );
  }

  const startedAt = Date.now();
  if (!endpoint.isConfigured || !endpoint.baseUrl || !endpoint.apiKey || !endpoint.modelId) {
    return {
      role: endpoint.role,
      configured: false,
      ok: false,
      latencyMs: 0,
      modelId: null,
      error: "API-ключ, Base URL или Model ID не заданы (активен режим «Демо»).",
    };
  }

  const url = buildModelsListUrl(endpoint.baseUrl);
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    Math.min(endpoint.timeoutMs, 15_000)
  );

  try {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${endpoint.apiKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      return {
        role: endpoint.role,
        configured: true,
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelId: endpoint.modelId,
        error: `Шлюз вернул HTTP ${res.status}`,
      };
    }

    const json = (await res.json().catch(() => ({}))) as {
      data?: Array<{ id?: string }>;
    };
    const ids = Array.isArray(json.data)
      ? json.data.map((m) => String(m?.id || ""))
      : [];
    const modelFound =
      ids.length === 0 || ids.includes(endpoint.modelId);

    return {
      role: endpoint.role,
      configured: true,
      ok: modelFound,
      statusCode: res.status,
      latencyMs,
      modelId: endpoint.modelId,
      modelFound,
      ...(modelFound
        ? {}
        : {
            error: `Модель «${endpoint.modelId}» не найдена в списке доступных моделей ключа.`,
          }),
    };
  } catch (err) {
    clearTimeout(timeoutId);
    const safeErr = redactSecrets(
      err instanceof Error ? err.message : "Ошибка соединения"
    );
    return {
      role: endpoint.role,
      configured: true,
      ok: false,
      latencyMs: Date.now() - startedAt,
      modelId: endpoint.modelId,
      error: String(safeErr),
    };
  }
}

/**
 * Независимый серверный клиент OpenAI-совместимого протокола для текстовых моделей ALEM Plus
 * (Qwen 3.8 и AlemLLM).
 * Поддерживает контроль параллельных запросов, таймауты, повторные попытки с экспоненциальной задержкой
 * и логирование без секретов.
 */
export async function callOpenAiCompatibleChat(params: {
  endpoint: AlemEndpointConfig;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  preferJsonMode?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<{ content: string; durationMs: number; attempts: number }> {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY_VIOLATION: Вызов AI-провайдера разрешён только на сервере."
    );
  }

  const {
    endpoint,
    messages,
    temperature = 0.4,
    maxTokens = 6144,
    preferJsonMode = true,
    fetchImpl = fetch,
  } = params;

  if (!endpoint.isConfigured || !endpoint.baseUrl || !endpoint.apiKey || !endpoint.modelId) {
    throw new AiProviderError({
      message: `Модель ${endpoint.displayName} не настроена (отсутствует Base URL, API Key или Model ID).`,
      role: endpoint.role,
      code: "PROVIDER_NOT_CONFIGURED",
      retryable: false,
    });
  }

  return withRoleConcurrencyLimit(
    endpoint.role,
    endpoint.maxConcurrentRequests,
    async () => {
      const url = buildChatCompletionsUrl(endpoint.baseUrl);
      const maxAttempts = Math.max(1, endpoint.maxRetries + 1);
      const startTime = Date.now();
      let useJsonResponseFormat = preferJsonMode;
      // Для Qwen 3.8 отключаем служебную цепочку рассуждений (enable_thinking: false),
      // чтобы токены ответа шли напрямую в структурированный JSON без задержек
      let disableThinkingKwargs = endpoint.role === "qwen";
      let lastError: AiProviderError | null = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), endpoint.timeoutMs);

        try {
          logAiEvent("info", "provider_request_start", {
            role: endpoint.role,
            modelId: endpoint.modelId,
            endpointHost: (() => {
              try {
                return new URL(url).host;
              } catch {
                return "custom-host";
              }
            })(),
            attempt,
            maxAttempts,
            timeoutMs: endpoint.timeoutMs,
          });

          const bodyPayload: Record<string, unknown> = {
            model: endpoint.modelId,
            messages,
            temperature,
            max_tokens: maxTokens,
          };

          if (useJsonResponseFormat) {
            bodyPayload.response_format = { type: "json_object" };
          }

          if (disableThinkingKwargs) {
            bodyPayload.chat_template_kwargs = { enable_thinking: false };
          }

          const response = await fetchImpl(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: `Bearer ${endpoint.apiKey}`,
            },
            body: JSON.stringify(bodyPayload),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            const errorText = await response.text().catch(() => "");

            // Автоматический повтор без chat_template_kwargs, если прокси отклоняет дополнительное поле
            if (
              (response.status === 400 || response.status === 422) &&
              disableThinkingKwargs &&
              /chat_template_kwargs|enable_thinking|extra/i.test(errorText)
            ) {
              disableThinkingKwargs = false;
              logAiEvent("warn", "provider_thinking_kwargs_unsupported_retrying", {
                role: endpoint.role,
                modelId: endpoint.modelId,
              });
              attempt--;
              continue;
            }

            // Если модель не поддерживает response_format: json_object (HTTP 400/422), повторяем без этого поля
            if (
              (response.status === 400 || response.status === 422) &&
              useJsonResponseFormat &&
              /response_format|json_object/i.test(errorText)
            ) {
              useJsonResponseFormat = false;
              logAiEvent("warn", "provider_json_mode_unsupported_retrying", {
                role: endpoint.role,
                modelId: endpoint.modelId,
              });
              attempt--;
              continue;
            }

            const retryable = isRetryableStatus(response.status);
            lastError = new AiProviderError({
              message: `Ошибка ответа ${endpoint.displayName}: HTTP ${response.status}`,
              role: endpoint.role,
              code: `HTTP_${response.status}`,
              statusCode: response.status,
              retryable,
            });

            logAiEvent("warn", "provider_http_error", {
              role: endpoint.role,
              modelId: endpoint.modelId,
              status: response.status,
              attempt,
              retryable,
            });

            if (retryable && attempt < maxAttempts) {
              const backoffMs = 600 * Math.pow(2, attempt - 1);
              await sleep(backoffMs);
              continue;
            }

            throw lastError;
          }

          const json = (await response.json()) as {
            choices?: { message?: { content?: string } }[];
          };

          const content = json?.choices?.[0]?.message?.content;
          if (typeof content !== "string" || !content.trim()) {
            throw new AiProviderError({
              message: `Модель ${endpoint.displayName} вернула пустое поле choices[0].message.content`,
              role: endpoint.role,
              code: "EMPTY_COMPLETION",
              retryable: true,
            });
          }

          const durationMs = Date.now() - startTime;
          logAiEvent("info", "provider_request_success", {
            role: endpoint.role,
            modelId: endpoint.modelId,
            attempt,
            durationMs,
            outputLength: content.length,
          });

          return { content, durationMs, attempts: attempt };
        } catch (err) {
          clearTimeout(timeoutId);

          if (err instanceof AiProviderError && !err.retryable) {
            throw err;
          }

          const isAbort =
            err instanceof Error &&
            (err.name === "AbortError" || /aborted|timeout/i.test(err.message));

          lastError =
            err instanceof AiProviderError
              ? err
              : new AiProviderError({
                  message: isAbort
                    ? `Превышен таймаут ожидания (${endpoint.timeoutMs} мс) от ${endpoint.displayName}`
                    : `Сетевой сбой при обращении к ${endpoint.displayName}`,
                  role: endpoint.role,
                  code: isAbort ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
                  retryable: true,
                });

          logAiEvent("warn", "provider_attempt_failed", {
            role: endpoint.role,
            modelId: endpoint.modelId,
            attempt,
            code: lastError.code,
            error: lastError,
          });

          if (attempt < maxAttempts) {
            const backoffMs = 600 * Math.pow(2, attempt - 1);
            await sleep(backoffMs);
            continue;
          }
        }
      }

      throw (
        lastError ||
        new AiProviderError({
          message: `Не удалось получить ответ от ${endpoint.displayName}`,
          role: endpoint.role,
          code: "UNKNOWN_PROVIDER_FAILURE",
          retryable: false,
        })
      );
    }
  );
}
