/**
 * Контроллер количества запросов (Rate Limiter & Concurrency Guard) для ImageProvider.
 * Защищает Text-to-Image сервис от перегрузки, контролирует частоту запросов в минуту
 * и количество параллельных генераций.
 */

export class ImageRateLimitError extends Error {
  public readonly retryAfterMs: number;
  public readonly limitPerMinute: number;

  constructor(message: string, retryAfterMs: number, limitPerMinute: number) {
    super(message);
    this.name = "ImageRateLimitError";
    this.retryAfterMs = retryAfterMs;
    this.limitPerMinute = limitPerMinute;
  }
}

export interface ImageRateLimitSnapshot {
  limitPerMinute: number;
  usedInLastMinute: number;
  remainingInMinute: number;
  activeRequests: number;
  maxConcurrent: number;
  resetInMs: number;
}

const WINDOW_MS = 60_000;

interface LimiterState {
  timestamps: number[];
  activeCount: number;
  waitQueue: Array<() => void>;
}

const globalForRateLimiter = globalThis as unknown as {
  __slideAiImageLimiter?: LimiterState;
};

function getLimiterState(): LimiterState {
  if (!globalForRateLimiter.__slideAiImageLimiter) {
    globalForRateLimiter.__slideAiImageLimiter = {
      timestamps: [],
      activeCount: 0,
      waitQueue: [],
    };
  }
  return globalForRateLimiter.__slideAiImageLimiter;
}

function pruneOldTimestamps(state: LimiterState, now: number) {
  while (state.timestamps.length > 0 && now - state.timestamps[0] >= WINDOW_MS) {
    state.timestamps.shift();
  }
}

export function getImageRateLimitSnapshot(
  limitPerMinute = 30,
  maxConcurrent = 3
): ImageRateLimitSnapshot {
  const state = getLimiterState();
  const now = Date.now();
  pruneOldTimestamps(state, now);

  const used = state.timestamps.length;
  const remaining = Math.max(0, limitPerMinute - used);
  const oldest = state.timestamps[0];
  const resetInMs =
    used > 0 && oldest ? Math.max(0, WINDOW_MS - (now - oldest)) : 0;

  return {
    limitPerMinute,
    usedInLastMinute: used,
    remainingInMinute: remaining,
    activeRequests: state.activeCount,
    maxConcurrent,
    resetInMs,
  };
}

/**
 * Резервирует квоту на 1 запрос генерации изображения и управляет пулом параллельности.
 */
export async function withImageRequestLimit<T>(
  params: {
    limitPerMinute: number;
    maxConcurrent: number;
  },
  fn: () => Promise<T>
): Promise<T> {
  const state = getLimiterState();
  const now = Date.now();
  pruneOldTimestamps(state, now);

  if (state.timestamps.length >= params.limitPerMinute) {
    const oldest = state.timestamps[0] || now;
    const retryAfterMs = Math.max(1000, WINDOW_MS - (now - oldest));
    throw new ImageRateLimitError(
      `Превышен лимит запросов генерации изображений (${params.limitPerMinute} в минуту). Повторите через ${Math.ceil(
        retryAfterMs / 1000
      )} сек.`,
      retryAfterMs,
      params.limitPerMinute
    );
  }

  // Контроль параллельных запросов (семафор)
  if (state.activeCount >= params.maxConcurrent) {
    await new Promise<void>((resolve) => {
      state.waitQueue.push(resolve);
    });
  }

  // Повторно проверяем окно после ожидания в очереди
  const afterQueueNow = Date.now();
  pruneOldTimestamps(state, afterQueueNow);
  if (state.timestamps.length >= params.limitPerMinute) {
    const nextWaiter = state.waitQueue.shift();
    if (nextWaiter) nextWaiter();
    const oldest = state.timestamps[0] || afterQueueNow;
    const retryAfterMs = Math.max(1000, WINDOW_MS - (afterQueueNow - oldest));
    throw new ImageRateLimitError(
      `Превышен лимит запросов генерации изображений (${params.limitPerMinute} в минуту).`,
      retryAfterMs,
      params.limitPerMinute
    );
  }

  state.timestamps.push(afterQueueNow);
  state.activeCount++;

  try {
    return await fn();
  } finally {
    state.activeCount = Math.max(0, state.activeCount - 1);
    const next = state.waitQueue.shift();
    if (next) next();
  }
}

/**
 * Сброс счётчика лимитов (используется только в изолированных автотестах)
 */
export function resetImageRateLimiterForTests() {
  const state = getLimiterState();
  state.timestamps = [];
  state.activeCount = 0;
  while (state.waitQueue.length > 0) {
    const next = state.waitQueue.shift();
    if (next) next();
  }
}
