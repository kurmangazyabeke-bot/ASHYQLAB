/**
 * Серверная конфигурация Модели №2 — ALEM Plus Text-to-Image (ImageProvider).
 * Поддерживает как отдельный ALEM_IMAGE_BASE_URL / ALEM_IMAGE_API_KEY,
 * так и общий адрес ALEM_LLM_BASE_URL / общий ключ ALEM_API_KEY, если сервис использует единый шлюз.
 * Секретные ключи читаются исключительно на сервере и никогда не передаются клиенту.
 */

export interface AlemImageProviderConfig {
  apiKey: string;
  baseUrl: string;
  modelId: string;
  timeoutMs: number;
  maxRetries: number;
  maxRequestsPerMinute: number;
  maxConcurrentRequests: number;
  maxImagesPerPresentation: number;
  isConfigured: boolean;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY_VIOLATION: Конфигурация ImageProvider с секретными ключами доступна исключительно на сервере."
    );
  }
}

function normalizeUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

export function getAlemImageProviderConfig(
  overrides?: Partial<{
    apiKey: string;
    baseUrl: string;
    modelId: string;
    timeoutMs: number;
    maxRetries: number;
    maxRequestsPerMinute: number;
    maxConcurrentRequests: number;
    maxImagesPerPresentation: number;
  }>
): AlemImageProviderConfig {
  assertServerOnly();

  const sharedApiKey = (process.env.ALEM_API_KEY ?? "").trim();

  const apiKey = (
    overrides?.apiKey ??
    process.env.ALEM_IMAGE_API_KEY ??
    sharedApiKey
  ).trim();

  const baseUrl = normalizeUrl(
    overrides?.baseUrl ??
      process.env.ALEM_IMAGE_BASE_URL ??
      process.env.ALEM_LLM_BASE_URL ??
      process.env.ALEM_BASE_URL
  );

  const modelId = (
    overrides?.modelId ??
    process.env.ALEM_IMAGE_MODEL ??
    ""
  ).trim();

  const timeoutMs = overrides?.timeoutMs ?? 75_000;
  const maxRetries = overrides?.maxRetries ?? 2;
  const maxRequestsPerMinute = overrides?.maxRequestsPerMinute ?? 60;
  const maxConcurrentRequests = overrides?.maxConcurrentRequests ?? 2;
  const maxImagesPerPresentation = overrides?.maxImagesPerPresentation ?? 45;

  return {
    apiKey,
    baseUrl,
    modelId,
    timeoutMs,
    maxRetries,
    maxRequestsPerMinute,
    maxConcurrentRequests,
    maxImagesPerPresentation,
    isConfigured: Boolean(apiKey && baseUrl && modelId),
  };
}

/**
 * Публично безопасный статус ImageProvider (без секретов и ключей)
 */
export function getPublicImageProviderStatus() {
  assertServerOnly();
  const cfg = getAlemImageProviderConfig();
  return {
    mode: cfg.isConfigured
      ? ("alem-image-live" as const)
      : ("demo" as const),
    configured: cfg.isConfigured,
    baseUrlConfigured: Boolean(cfg.baseUrl),
    modelConfigured: Boolean(cfg.modelId),
    modelId: cfg.isConfigured ? cfg.modelId : null,
    limits: {
      maxRequestsPerMinute: cfg.maxRequestsPerMinute,
      maxConcurrentRequests: cfg.maxConcurrentRequests,
      maxImagesPerPresentation: cfg.maxImagesPerPresentation,
    },
  };
}
