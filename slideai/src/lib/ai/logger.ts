/**
 * Безопасный серверный логгер AI Provider Layer без утечки секретов и API-ключей.
 */

const SENSITIVE_KEY_PATTERN =
  /(api[-_]?key|secret|token|authorization|password|bearer|credential)/i;

const BEARER_VALUE_PATTERN = /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const SK_KEY_PATTERN = /\b(sk|ak)-[A-Za-z0-9\-_]{8,}\b/gi;

function sanitizeString(input: string): string {
  let cleaned = input
    .replace(BEARER_VALUE_PATTERN, "Bearer [REDACTED]")
    .replace(SK_KEY_PATTERN, "[REDACTED_KEY]");

  // Дополнительная маскировка точных значений секретных ключей из переменных окружения
  if (typeof process !== "undefined" && process.env) {
    const envSecrets = [
      process.env.ALEM_API_KEY,
      process.env.ALEM_QWEN_API_KEY,
      process.env.ALEM_IMAGE_API_KEY,
      process.env.ALEM_LLM_API_KEY,
    ];
    for (const secret of envSecrets) {
      const trimmed = (secret || "").trim();
      if (trimmed.length >= 6 && cleaned.includes(trimmed)) {
        cleaned = cleaned.split(trimmed).join("[REDACTED_ENV_KEY]");
      }
    }
  }

  return cleaned;
}

export function redactSecrets(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[MAX_DEPTH]";
  if (value === null || value === undefined) return value;

  if (typeof value === "string") {
    return sanitizeString(value);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: sanitizeString(value.message),
    };
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactSecrets(item, depth + 1));
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = v ? "[REDACTED]" : "[EMPTY]";
      } else {
        out[k] = redactSecrets(v, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

export type AiLogLevel = "info" | "warn" | "error";

export function logAiEvent(
  level: AiLogLevel,
  event: string,
  meta?: Record<string, unknown>
): void {
  const payload = {
    ts: new Date().toISOString(),
    layer: "ALEM_AI_PROVIDER",
    level,
    event,
    ...(meta ? { meta: redactSecrets(meta) } : {}),
  };

  const formatted = `[SlideAI:ALEM] ${JSON.stringify(payload)}`;
  if (level === "error") {
    console.error(formatted);
  } else if (level === "warn") {
    console.warn(formatted);
  } else {
    console.info(formatted);
  }
}
