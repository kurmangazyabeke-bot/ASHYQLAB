/**
 * Серверная конфигурация текстовых моделей ALEM Plus AI Provider Layer.
 * Подключены строго две текстовые модели платформы:
 *  - Модель №1: Qwen 3.8 (основная генерация структуры, содержания, промптов, заметок)
 *  - Модель №3: AlemLLM (лингвистическая проверка и адаптация казахского языка)
 * (Модель №2 — Text-to-Image настраивается отдельно в image-config.ts).
 *
 * Секретные ключи читаются исключительно на сервере и никогда не передаются клиенту.
 * Точные идентификаторы моделей (Model ID) и адреса API берутся строго из переменных окружения.
 */

export type AlemModelRole = "qwen" | "alem-llm";

export interface AlemEndpointConfig {
  role: AlemModelRole;
  displayName: string;
  baseUrl: string;
  apiKey: string;
  modelId: string;
  timeoutMs: number;
  maxRetries: number;
  maxConcurrentRequests: number;
  isConfigured: boolean;
}

export interface AlemProviderSuiteConfig {
  baseUrl: string;
  qwen: AlemEndpointConfig;
  alemLlm: AlemEndpointConfig;
  hasAnyGenerationModel: boolean;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY_VIOLATION: Конфигурация ALEM Plus с секретными ключами доступна исключительно на сервере."
    );
  }
}

function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

export function getAlemSuiteConfig(
  overrides?: Partial<{
    baseUrl: string;
    sharedApiKey: string;
    qwenApiKey: string;
    qwenModel: string;
    alemLlmApiKey: string;
    alemLlmModel: string;
    timeoutMs: number;
    maxRetries: number;
    maxConcurrentRequests: number;
  }>
): AlemProviderSuiteConfig {
  assertServerOnly();

  // Основная переменная ALEM_LLM_BASE_URL (с поддержкой обратной совместимости ALEM_BASE_URL)
  const baseUrl = normalizeBaseUrl(
    overrides?.baseUrl ??
      process.env.ALEM_LLM_BASE_URL ??
      process.env.ALEM_BASE_URL
  );

  const envTimeout = Number(process.env.ALEM_TIMEOUT_MS || "");
  const envRetries = Number(process.env.ALEM_MAX_RETRIES ?? "");
  const envConcurrency = Number(process.env.ALEM_MAX_CONCURRENT_REQUESTS || "");

  const timeoutMs =
    overrides?.timeoutMs ??
    (Number.isFinite(envTimeout) && envTimeout >= 3000 ? envTimeout : 90_000);
  const maxRetries =
    overrides?.maxRetries ??
    (Number.isFinite(envRetries) && envRetries >= 0 && process.env.ALEM_MAX_RETRIES !== undefined
      ? envRetries
      : 2);
  const maxConcurrentRequests =
    overrides?.maxConcurrentRequests ??
    (Number.isFinite(envConcurrency) && envConcurrency >= 1 ? envConcurrency : 2);

  // Поддержка как индивидуальных ключей для каждой модели, так и единого общего ключа ALEM_API_KEY
  const sharedApiKey = (
    overrides?.sharedApiKey ??
    process.env.ALEM_API_KEY ??
    ""
  ).trim();

  const qwenApiKey = (
    overrides?.qwenApiKey ??
    process.env.ALEM_QWEN_API_KEY ??
    sharedApiKey
  ).trim();
  const qwenModel = (
    overrides?.qwenModel ??
    process.env.ALEM_QWEN_MODEL ??
    ""
  ).trim();

  const alemLlmApiKey = (
    overrides?.alemLlmApiKey ??
    process.env.ALEM_LLM_API_KEY ??
    sharedApiKey
  ).trim();
  const alemLlmModel = (
    overrides?.alemLlmModel ??
    process.env.ALEM_LLM_MODEL ??
    ""
  ).trim();

  const qwen: AlemEndpointConfig = {
    role: "qwen",
    displayName: "Qwen 3.8 (Основная генерация)",
    baseUrl,
    apiKey: qwenApiKey,
    modelId: qwenModel,
    timeoutMs,
    maxRetries,
    maxConcurrentRequests,
    isConfigured: Boolean(baseUrl && qwenApiKey && qwenModel),
  };

  const alemLlm: AlemEndpointConfig = {
    role: "alem-llm",
    displayName: "AlemLLM (Обработка казахского языка)",
    baseUrl,
    apiKey: alemLlmApiKey,
    modelId: alemLlmModel,
    timeoutMs,
    maxRetries,
    maxConcurrentRequests,
    isConfigured: Boolean(baseUrl && alemLlmApiKey && alemLlmModel),
  };

  return {
    baseUrl,
    qwen,
    alemLlm,
    hasAnyGenerationModel: qwen.isConfigured,
  };
}

/**
 * Публично безопасный статус конфигурации (без ключей и секретов) для отображения режима работы в UI
 */
export function getPublicAlemStatus() {
  assertServerOnly();
  const cfg = getAlemSuiteConfig();
  return {
    mode: cfg.hasAnyGenerationModel ? ("alem-live" as const) : ("demo" as const),
    baseUrlConfigured: Boolean(cfg.baseUrl),
    models: {
      qwen: {
        role: "primary-generation",
        configured: cfg.qwen.isConfigured,
        modelId: cfg.qwen.isConfigured ? cfg.qwen.modelId : null,
      },
      alemLlm: {
        role: "kazakh-proofreading",
        configured: cfg.alemLlm.isConfigured,
        modelId: cfg.alemLlm.isConfigured ? cfg.alemLlm.modelId : null,
      },
    },
  };
}
