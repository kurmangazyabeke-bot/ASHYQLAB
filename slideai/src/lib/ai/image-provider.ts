import crypto from "node:crypto";
import sharp from "sharp";
import {
  AlemImageProviderConfig,
  getAlemImageProviderConfig,
} from "@/lib/ai/image-config";
import { withImageRequestLimit } from "@/lib/ai/image-rate-limiter";
import { logAiEvent, redactSecrets } from "@/lib/ai/logger";
import { getImageStyleConfig, getStyleById } from "@/lib/styles";
import { ImageStyleMode } from "@/types/presentation";
import { readImageBytes } from "@/lib/read-image-bytes";

export class ImageProviderError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;
  public readonly retryable: boolean;

  constructor(params: {
    message: string;
    code: string;
    statusCode?: number;
    retryable: boolean;
  }) {
    super(params.message);
    this.name = "ImageProviderError";
    this.code = params.code;
    this.statusCode = params.statusCode;
    this.retryable = params.retryable;
  }
}

export interface GenerateRawImageInput {
  prompt: string;
  negativePrompt: string;
  styleMode: ImageStyleMode;
  styleId?: string;
  slotIndex?: number;
  seedHint?: string;
}

export interface GeneratedRawImageOutput {
  bytes: Buffer;
  mimeType: string;
  isDemo: boolean;
  provider: "alem-t2i" | "demo";
  durationMs: number;
  attempts: number;
}

function assertServerOnly() {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY_VIOLATION: Вызов ImageProvider разрешён исключительно на сервере."
    );
  }
}

/**
 * Не предполагает, что Text-to-Image использует тот же endpoint, что и текстовые модели.
 * Если в ALEM_IMAGE_BASE_URL указан конкретный путь сервиса (например, /generate, /text-to-image, /v1/images/...),
 * использует его напрямую без изменений. Только для чистого корневого хоста добавляет стандартный /images/generations.
 */
export function resolveImageEndpointUrl(baseUrl: string): string {
  const clean = baseUrl.replace(/\/+$/, "");
  try {
    const parsed = new URL(clean);
    const pathname = parsed.pathname.replace(/\/+$/, "");
    if (!pathname || pathname === "" || /^\/v\d+$/i.test(pathname)) {
      return `${clean}/images/generations`;
    }
    return clean;
  } catch {
    return clean;
  }
}

function isRetryableHttpStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function detectMimeFromBuffer(buf: Buffer, fallback = "image/png"): string {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return "image/png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  const head = buf.subarray(0, 120).toString("utf8").trim();
  if (head.startsWith("<svg") || head.startsWith("<?xml")) {
    return "image/svg+xml";
  }
  return fallback;
}

function decodeBase64ImageCandidate(raw: string): {
  bytes: Buffer;
  mimeType: string;
} {
  const trimmed = raw.trim();
  const dataUrlMatch = trimmed.match(
    /^data:(image\/[a-zA-Z0-9.+/-]+);base64,([\s\S]+)$/i
  );
  if (dataUrlMatch) {
    const mimeType = dataUrlMatch[1].toLowerCase();
    const bytes = Buffer.from(dataUrlMatch[2].replace(/\s/g, ""), "base64");
    return { bytes, mimeType };
  }

  const bytes = Buffer.from(trimmed.replace(/\s/g, ""), "base64");
  const mimeType = detectMimeFromBuffer(bytes, "image/png");
  return { bytes, mimeType };
}

/**
 * Универсальный парсер ответа сервиса Text-to-Image.
 * Поддерживает бинарные ответы image/*, base64-поля (b64_json, base64, image, images[], data[])
 * и скачивание по временной ссылке url, чтобы при подключении точной спецификации ALEM Plus
 * адаптер работал гибко и безопасно.
 */
async function extractImageFromApiResponse(params: {
  response: Response;
  endpointUrl: string;
  timeoutMs: number;
  fetchImpl: typeof fetch;
}): Promise<{ bytes: Buffer; mimeType: string }> {
  const { response, endpointUrl, timeoutMs, fetchImpl } = params;
  const contentType = (response.headers.get("content-type") || "").toLowerCase();

  // Вариант 1: Сервер вернул готовый бинарный поток изображения
  if (contentType.startsWith("image/")) {
    const bytes = await readImageBytes(response, 12 * 1024 * 1024);
    if (!bytes) {
      throw new ImageProviderError({
        message: "Сервис Text-to-Image вернул пустой или слишком большой файл.",
        code: "EMPTY_IMAGE_BINARY",
        retryable: true,
      });
    }
    return { bytes, mimeType: contentType.split(";")[0].trim() };
  }

  // Защита от возврата HTML-страницы шлюза вместо данных
  const textBody = await response.text();
  if (/^<!doctype\s+html/i.test(textBody.trim()) || /^<html\b/i.test(textBody.trim())) {
    throw new ImageProviderError({
      message: "Шлюз Text-to-Image вернул HTML-страницу вместо изображения.",
      code: "IMAGE_HTML_REJECTED",
      retryable: false,
    });
  }

  let json: Record<string, unknown>;
  try {
    json = JSON.parse(textBody) as Record<string, unknown>;
  } catch {
    throw new ImageProviderError({
      message: "Некорректный формат ответа от сервиса Text-to-Image (ожидался JSON или image/*).",
      code: "INVALID_IMAGE_RESPONSE",
      retryable: false,
    });
  }

  // Поиск base64 или URL в распространённых структурах Text-to-Image API
  let base64Candidate: string | undefined;
  let urlCandidate: string | undefined;

  const inspectItem = (item: unknown) => {
    if (!item) return;
    if (typeof item === "string") {
      if (/^https?:\/\//i.test(item)) {
        urlCandidate = urlCandidate || item;
      } else if (item.length > 64) {
        base64Candidate = base64Candidate || item;
      }
      return;
    }
    if (typeof item === "object") {
      const obj = item as Record<string, unknown>;
      for (const b64Key of ["b64_json", "base64", "image_base64", "image", "bytes"]) {
        if (typeof obj[b64Key] === "string" && (obj[b64Key] as string).length > 32) {
          base64Candidate = base64Candidate || (obj[b64Key] as string);
        }
      }
      for (const urlKey of ["url", "image_url", "output_url", "uri"]) {
        if (typeof obj[urlKey] === "string" && /^https?:\/\//i.test(obj[urlKey] as string)) {
          urlCandidate = urlCandidate || (obj[urlKey] as string);
        }
      }
    }
  };

  inspectItem(json);
  if (Array.isArray(json.data)) json.data.forEach(inspectItem);
  if (Array.isArray(json.images)) json.images.forEach(inspectItem);
  if (Array.isArray(json.output)) json.output.forEach(inspectItem);
  if (Array.isArray(json.artifacts)) json.artifacts.forEach(inspectItem);
  if (json.result) inspectItem(json.result);

  if (base64Candidate) {
    return decodeBase64ImageCandidate(base64Candidate);
  }

  if (urlCandidate) {
    const download = new URL(urlCandidate);
    if (download.protocol !== "https:" || download.username || download.password
        || download.origin !== new URL(endpointUrl).origin) {
      throw new ImageProviderError({
        message: "Ссылка на изображение находится за пределами настроенного сервиса.",
        code: "IMAGE_URL_ORIGIN_REJECTED",
        retryable: false,
      });
    }
    const dlController = new AbortController();
    const dlTimer = setTimeout(() => dlController.abort(), timeoutMs);
    try {
      const imgRes = await fetchImpl(download, {
        method: "GET",
        signal: dlController.signal,
        redirect: "error",
      });
      if (!imgRes.ok) {
        throw new ImageProviderError({
          message: `Не удалось скачать сгенерированное изображение по URL (HTTP ${imgRes.status}).`,
          code: `IMAGE_DOWNLOAD_HTTP_${imgRes.status}`,
          statusCode: imgRes.status,
          retryable: isRetryableHttpStatus(imgRes.status),
        });
      }
      const dlType = (imgRes.headers.get("content-type") || "").toLowerCase();
      if (dlType.includes("text/html")) {
        throw new ImageProviderError({
          message: "По ссылке изображения получена HTML-страница вместо графического файла.",
          code: "IMAGE_URL_HTML_REJECTED",
          retryable: false,
        });
      }
      const bytes = await readImageBytes(imgRes, 12 * 1024 * 1024);
      if (!bytes) throw new ImageProviderError({
        message: "Сервис вернул пустой или слишком большой файл.",
        code: "IMAGE_DOWNLOAD_SIZE",
        retryable: false,
      });
      const mimeType = dlType.startsWith("image/")
        ? dlType.split(";")[0].trim()
        : detectMimeFromBuffer(bytes, "image/png");
      return { bytes, mimeType };
    } finally {
      clearTimeout(dlTimer);
    }
  }

  throw new ImageProviderError({
    message:
      "Ответ сервиса Text-to-Image не содержит данных изображения (b64_json / base64 / images / url).",
    code: "IMAGE_PAYLOAD_MISSING",
    retryable: false,
  });
}

/**
 * Генератор высококачественных тематических демо-визуалов 16:9 (1280×720)
 * без встроенного текста и водяных знаков для всех 6 режимов стилизации,
 * когда API-ключ ALEM_IMAGE_API_KEY ещё не задан.
 */
function buildStudioDemoSvg16x9(params: {
  prompt: string;
  styleMode: ImageStyleMode;
  styleId?: string;
  slotIndex?: number;
  seedHint?: string;
}): Buffer {
  const theme = getStyleById(params.styleId);
  const hashHex = crypto
    .createHash("sha256")
    .update(
      `${params.prompt}|${params.styleMode}|${params.styleId || ""}|${
        params.slotIndex ?? 0
      }|${params.seedHint || ""}`
    )
    .digest("hex");

  const seedNum = (offset: number, mod: number) =>
    parseInt(hashHex.slice(offset, offset + 4), 16) % mod;

  const primary = theme.accentHex;
  const secondary = theme.secondaryAccentHex;
  const p3 = theme.chartPalette[2] || primary;
  const p4 = theme.chartPalette[3] || secondary;
  const uid = hashHex.slice(0, 8);

  const cx1 = 260 + seedNum(0, 760);
  const cy1 = 140 + seedNum(4, 420);
  const cx2 = 220 + seedNum(8, 820);
  const cy2 = 160 + seedNum(12, 400);
  const rot = -18 + seedNum(16, 37);

  let sceneLayers = "";

  switch (params.styleMode) {
    case "photorealistic": {
      // Архитектурная перспектива естественного света, глубина резкости (бокэ) и стеклянные грани
      const horizonY = 430 + seedNum(20, 90);
      sceneLayers = `
        <rect width="1280" height="720" fill="url(#bg-${uid})" />
        <ellipse cx="${cx1}" cy="${horizonY - 120}" rx="560" ry="260" fill="url(#glowA-${uid})" opacity="0.72" />
        <polygon points="0,${horizonY} 1280,${horizonY - 60} 1280,720 0,720" fill="${theme.isDark ? "#0B1325" : "#E2E8F0"}" opacity="0.88" />
        <g opacity="0.55">
          <polygon points="${180 + seedNum(2, 120)},${horizonY} ${380 + seedNum(6, 120)},120 ${540 + seedNum(6, 120)},120 ${640 + seedNum(2, 120)},${horizonY}" fill="url(#beam-${uid})" />
          <polygon points="${560 + seedNum(10, 140)},${horizonY} ${760 + seedNum(14, 120)},90 ${960 + seedNum(14, 120)},90 ${1080 + seedNum(10, 100)},${horizonY}" fill="url(#beam-${uid})" />
        </g>
        <g transform="translate(${360 + seedNum(18, 220)}, ${170 + seedNum(22, 60)})">
          <rect x="0" y="30" width="320" height="260" rx="22" fill="${primary}" fill-opacity="0.16" stroke="${primary}" stroke-opacity="0.45" stroke-width="2" />
          <rect x="90" y="0" width="300" height="270" rx="22" fill="${secondary}" fill-opacity="0.14" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5" />
          <circle cx="240" cy="135" r="76" fill="url(#glowB-${uid})" opacity="0.85" />
        </g>
        <circle cx="${190 + seedNum(24, 240)}" cy="${160 + seedNum(26, 180)}" r="${38 + seedNum(28, 44)}" fill="${primary}" opacity="0.22" filter="url(#blurSoft-${uid})" />
        <circle cx="${920 + seedNum(26, 220)}" cy="${210 + seedNum(28, 220)}" r="${52 + seedNum(20, 56)}" fill="${p3}" opacity="0.24" filter="url(#blurSoft-${uid})" />
        <line x1="0" y1="${horizonY}" x2="1280" y2="${horizonY - 60}" stroke="${primary}" stroke-opacity="0.5" stroke-width="2" />
      `;
      break;
    }

    case "cinematic": {
      // Анаморфотные световые лучи, глубокая драматургия теней и кинематографичный контровой свет
      sceneLayers = `
        <rect width="1280" height="720" fill="#060913" />
        <radialGradient id="cineSpot-${uid}" cx="55%" cy="42%" r="62%">
          <stop offset="0%" stop-color="${primary}" stop-opacity="0.52" />
          <stop offset="48%" stop-color="${secondary}" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#05070F" stop-opacity="0" />
        </radialGradient>
        <rect width="1280" height="720" fill="url(#cineSpot-${uid})" />
        <g transform="rotate(${rot} 640 360)">
          <rect x="-120" y="${290 + seedNum(4, 110)}" width="1520" height="8" fill="${primary}" opacity="0.55" filter="url(#blurSoft-${uid})" />
          <rect x="-120" y="${305 + seedNum(8, 110)}" width="1520" height="2.5" fill="#FFFFFF" opacity="0.7" />
        </g>
        <polygon points="0,720 0,470 ${420 + seedNum(10, 180)},360 ${840 + seedNum(14, 180)},430 1280,330 1280,720" fill="#090E1E" opacity="0.92" />
        <polygon points="0,720 ${280 + seedNum(16, 200)},460 ${720 + seedNum(18, 200)},510 1280,410 1280,720" fill="#040711" opacity="0.96" />
        <circle cx="${620 + seedNum(20, 180)}" cy="${270 + seedNum(22, 90)}" r="${88 + seedNum(24, 36)}" fill="url(#glowA-${uid})" opacity="0.9" />
      `;
      break;
    }

    case "futuristic": {
      // Кибер-архитектурная сетка, неоновые узлы и стеклянные монолиты
      sceneLayers = `
        <rect width="1280" height="720" fill="#060B19" />
        <circle cx="${cx1}" cy="${cy1}" r="360" fill="url(#glowA-${uid})" opacity="0.65" />
        <circle cx="${cx2}" cy="${cy2}" r="310" fill="url(#glowB-${uid})" opacity="0.55" />
        <g stroke="${primary}" stroke-opacity="0.16" stroke-width="1">
          <line x1="0" y1="180" x2="1280" y2="180" />
          <line x1="0" y1="360" x2="1280" y2="360" />
          <line x1="0" y1="540" x2="1280" y2="540" />
          <line x1="320" y1="0" x2="320" y2="720" />
          <line x1="640" y1="0" x2="640" y2="720" />
          <line x1="960" y1="0" x2="960" y2="720" />
        </g>
        <g transform="translate(640, 360) rotate(${rot})">
          <circle cx="0" cy="0" r="210" fill="none" stroke="${primary}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="18 10" />
          <circle cx="0" cy="0" r="148" fill="${primary}" fill-opacity="0.08" stroke="${secondary}" stroke-opacity="0.65" stroke-width="2.5" />
          <polygon points="0,-110 95,55 -95,55" fill="url(#glowA-${uid})" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="1.8" />
          <circle cx="0" cy="-110" r="9" fill="#FFFFFF" />
          <circle cx="95" cy="55" r="9" fill="${primary}" />
          <circle cx="-95" cy="55" r="9" fill="${secondary}" />
        </g>
      `;
      break;
    }

    case "minimal": {
      // Швейцарский минимализм, чистый воздух и уравновешенная геометрия
      const bgLight = theme.isDark ? "#111827" : "#F8FAFC";
      const cardTone = theme.isDark ? "#1E293B" : "#FFFFFF";
      sceneLayers = `
        <rect width="1280" height="720" fill="${bgLight}" />
        <circle cx="${860 + seedNum(2, 160)}" cy="${240 + seedNum(6, 160)}" r="240" fill="${primary}" opacity="0.10" />
        <rect x="${280 + seedNum(8, 140)}" y="${150 + seedNum(12, 70)}" width="460" height="410" rx="36" fill="${cardTone}" stroke="${primary}" stroke-opacity="0.22" stroke-width="2" />
        <circle cx="${520 + seedNum(14, 180)}" cy="${350 + seedNum(18, 60)}" r="${108 + seedNum(20, 32)}" fill="${primary}" opacity="0.86" />
        <circle cx="${610 + seedNum(16, 150)}" cy="${390 + seedNum(22, 60)}" r="88" fill="${secondary}" opacity="0.72" />
        <line x1="220" y1="560" x2="1060" y2="560" stroke="${primary}" stroke-opacity="0.28" stroke-width="2" />
      `;
      break;
    }

    case "illustration": {
      // Журнальная многослойная цифровая иллюстрация с плавными волнами и формами
      sceneLayers = `
        <rect width="1280" height="720" fill="url(#bg-${uid})" />
        <circle cx="${940 - seedNum(2, 260)}" cy="${200 + seedNum(4, 90)}" r="115" fill="${secondary}" opacity="0.82" />
        <path d="M0,470 Q320,${340 + seedNum(6, 110)} 660,445 T1280,390 L1280,720 L0,720 Z" fill="${primary}" opacity="0.32" />
        <path d="M0,545 Q380,${430 + seedNum(10, 95)} 760,520 T1280,475 L1280,720 L0,720 Z" fill="${p3}" opacity="0.48" />
        <path d="M0,615 Q440,${530 + seedNum(14, 80)} 860,600 T1280,560 L1280,720 L0,720 Z" fill="${p4}" opacity="0.68" />
        <g transform="translate(${360 + seedNum(18, 240)}, ${195 + seedNum(20, 60)})">
          <rect x="0" y="40" width="190" height="190" rx="34" transform="rotate(${rot} 95 135)" fill="#FFFFFF" fill-opacity="0.20" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2.5" />
          <circle cx="215" cy="115" r="74" fill="${primary}" opacity="0.9" />
        </g>
      `;
      break;
    }

    case "3d": {
      // Изометрическая 3D-визуализация стеклянных и металлических призм со студийным объёмом
      const bg3d = theme.isDark ? "#080E1E" : "#EEF2FF";
      sceneLayers = `
        <rect width="1280" height="720" fill="${bg3d}" />
        <circle cx="${cx1}" cy="${cy1}" r="360" fill="url(#glowA-${uid})" opacity="0.68" />
        <circle cx="${cx2}" cy="${cy2}" r="300" fill="url(#glowB-${uid})" opacity="0.52" />
        <ellipse cx="640" cy="545" rx="340" ry="62" fill="${primary}" opacity="0.18" filter="url(#blurSoft-${uid})" />
        <g transform="translate(${460 + seedNum(6, 120)}, ${165 + seedNum(10, 40)})">
          <polygon points="180,20 340,105 180,190 20,105" fill="${primary}" fill-opacity="0.82" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="2" />
          <polygon points="20,105 180,190 180,355 20,270" fill="${secondary}" fill-opacity="0.72" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5" />
          <polygon points="340,105 180,190 180,355 340,270" fill="${p3}" fill-opacity="0.58" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="1.5" />
          <circle cx="180" cy="135" r="46" fill="#FFFFFF" fill-opacity="0.28" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="2" />
        </g>
      `;
      break;
    }

    case "educational":
    default: {
      // Наглядная академическая структура орбит, призм и чистых модульных связей
      const eduBg = theme.isDark ? "#0B192C" : "#F3F8F5";
      sceneLayers = `
        <rect width="1280" height="720" fill="${eduBg}" />
        <ellipse cx="640" cy="360" rx="440" ry="220" fill="none" stroke="${primary}" stroke-opacity="0.28" stroke-width="2.5" />
        <ellipse cx="640" cy="360" rx="310" ry="155" fill="none" stroke="${secondary}" stroke-opacity="0.35" stroke-width="2" stroke-dasharray="10 8" />
        <line x1="340" y1="360" x2="940" y2="360" stroke="${primary}" stroke-opacity="0.35" stroke-width="2.5" />
        <circle cx="640" cy="360" r="84" fill="${primary}" opacity="0.88" />
        <circle cx="380" cy="${260 + seedNum(6, 180)}" r="46" fill="${secondary}" opacity="0.85" />
        <circle cx="900" cy="${260 + seedNum(12, 180)}" r="46" fill="${p3}" opacity="0.85" />
        <circle cx="${520 + seedNum(16, 240)}" cy="175" r="28" fill="${p4}" opacity="0.78" />
        <circle cx="${520 + seedNum(20, 240)}" cy="545" r="28" fill="${primary}" opacity="0.65" />
      `;
      break;
    }
  }

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
  <defs>
    <linearGradient id="bg-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bgHex}" />
      <stop offset="55%" stop-color="${theme.surfaceHex}" />
      <stop offset="100%" stop-color="${theme.bgHex}" />
    </linearGradient>
    <radialGradient id="glowA-${uid}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${primary}" stop-opacity="0.78" />
      <stop offset="100%" stop-color="${primary}" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="glowB-${uid}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${secondary}" stop-opacity="0.72" />
      <stop offset="100%" stop-color="${secondary}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="beam-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.26" />
      <stop offset="100%" stop-color="${primary}" stop-opacity="0.02" />
    </linearGradient>
    <filter id="blurSoft-${uid}" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="24" />
    </filter>
  </defs>
  ${sceneLayers}
</svg>`;

  return Buffer.from(svg, "utf8");
}

/**
 * Основная точка вызова отдельного ImageProvider (ALEM Plus Text-to-Image).
 * Если ALEM_IMAGE_API_KEY / ALEM_IMAGE_BASE_URL / ALEM_IMAGE_MODEL не заданы —
 * автоматически возвращает демонстрационное изображение 16:9 с явной пометкой isDemo=true.
 */
export async function generateRawImageViaProvider(
  input: GenerateRawImageInput,
  options?: {
    configOverrides?: Partial<AlemImageProviderConfig>;
    fetchImpl?: typeof fetch;
    forceDemo?: boolean;
  }
): Promise<GeneratedRawImageOutput> {
  assertServerOnly();

  const cfg = getAlemImageProviderConfig(options?.configOverrides);
  const fetchImpl = options?.fetchImpl ?? fetch;

  // Демонстрационный режим при отсутствии внешнего API-ключа (не расходует лимит внешних HTTP-запросов)
  if (options?.forceDemo || !cfg.isConfigured) {
    const startedAt = Date.now();
    const modeInfo = getImageStyleConfig(input.styleMode);
    logAiEvent("info", "image_provider_demo_generated", {
      reason: options?.forceDemo
        ? "forceDemo"
        : "missing_alem_image_credentials",
      styleMode: modeInfo.id,
      slotIndex: input.slotIndex ?? 0,
    });

    const svgBytes = buildStudioDemoSvg16x9({
      prompt: input.prompt,
      styleMode: input.styleMode,
      styleId: input.styleId,
      slotIndex: input.slotIndex,
      seedHint: input.seedHint,
    });

    return {
      bytes: svgBytes,
      mimeType: "image/svg+xml",
      isDemo: true,
      provider: "demo",
      durationMs: Date.now() - startedAt,
      attempts: 1,
    };
  }

  return withImageRequestLimit(
    {
      limitPerMinute: cfg.maxRequestsPerMinute,
      maxConcurrent: cfg.maxConcurrentRequests,
    },
    async () => {
      const startedAt = Date.now();

      // Боевой запрос к сервису ALEM Plus Text-to-Image (16:9 widescreen 1024x576 в пределах лимита <=1024px)
      const endpointUrl = resolveImageEndpointUrl(cfg.baseUrl);
      const maxAttempts = Math.max(1, cfg.maxRetries + 1);
      let requestedSize: "1024x576" | "1024x1024" = "1024x576";
      let lastError: ImageProviderError | null = null;

      // Передаём чистый позитивный англоязычный промпт сцены (без встраивания слов text/letters/typography/labels в positive prompt,
      // чтобы диффузионная модель Qwen-Image не пыталась рендерить надписи на холсте).
      const cleanPositivePrompt = input.prompt.trim().slice(0, 1300);

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), cfg.timeoutMs);

        try {
          logAiEvent("info", "image_provider_request_start", {
            modelId: cfg.modelId,
            endpointHost: (() => {
              try {
                return new URL(endpointUrl).host;
              } catch {
                return "custom-image-host";
              }
            })(),
            styleMode: input.styleMode,
            size: requestedSize,
            slotIndex: input.slotIndex ?? 0,
            attempt,
            maxAttempts,
          });

          const response = await fetchImpl(endpointUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json, image/*",
              Authorization: `Bearer ${cfg.apiKey}`,
            },
            body: JSON.stringify({
              model: cfg.modelId,
              prompt: cleanPositivePrompt,
              n: 1,
              size: requestedSize,
            }),
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            const errBody = await response.text().catch(() => "");

            // Если внешний шлюз принимает только квадратный 1024x1024, автоматически повторяем и кадрируем до 16:9 без искажения пропорций
            if (
              (response.status === 400 || response.status === 422) &&
              requestedSize === "1024x576" &&
              /size|1024x576|dimension/i.test(errBody)
            ) {
              requestedSize = "1024x1024";
              logAiEvent("warn", "image_provider_size_fallback_to_square_crop", {
                modelId: cfg.modelId,
                status: response.status,
              });
              attempt--;
              continue;
            }

            const retryable = isRetryableHttpStatus(response.status);
            lastError = new ImageProviderError({
              message: `Ошибка сервиса ALEM Plus Text-to-Image: HTTP ${response.status}`,
              code: `IMAGE_HTTP_${response.status}`,
              statusCode: response.status,
              retryable,
            });

            logAiEvent("warn", "image_provider_http_error", {
              modelId: cfg.modelId,
              status: response.status,
              attempt,
              retryable,
            });

            if (retryable && attempt < maxAttempts) {
              await sleep(600 * Math.pow(2, attempt - 1));
              continue;
            }
            throw lastError;
          }

          let { bytes, mimeType } = await extractImageFromApiResponse({
            response,
            endpointUrl,
            timeoutMs: cfg.timeoutMs,
            fetchImpl,
          });

          // Если сработал резерв 1024x1024, аккуратно кадрируем по центру до 1024x576 (16:9) без растяжения
          if (requestedSize === "1024x1024" && mimeType !== "image/svg+xml") {
            try {
              bytes = Buffer.from(
                await sharp(bytes)
                  .resize(1024, 576, { fit: "cover", position: "centre" })
                  .png()
                  .toBuffer()
              );
              mimeType = "image/png";
            } catch {
              // Оставляем исходные байты при невозможности декодирования
            }
          }

          const durationMs = Date.now() - startedAt;
          logAiEvent("info", "image_provider_request_success", {
            modelId: cfg.modelId,
            mimeType,
            bytesLength: bytes.length,
            attempt,
            durationMs,
          });

          return {
            bytes,
            mimeType,
            isDemo: false,
            provider: "alem-t2i",
            durationMs,
            attempts: attempt,
          };
        } catch (err) {
          clearTimeout(timeoutId);

          if (err instanceof ImageProviderError && !err.retryable) {
            throw err;
          }

          const isAbort =
            err instanceof Error &&
            (err.name === "AbortError" || /aborted|timeout/i.test(err.message));

          lastError =
            err instanceof ImageProviderError
              ? err
              : new ImageProviderError({
                  message: isAbort
                    ? `Превышен таймаут ожидания (${cfg.timeoutMs} мс) от сервиса Text-to-Image`
                    : `Сбой соединения с сервисом Text-to-Image`,
                  code: isAbort ? "IMAGE_TIMEOUT" : "IMAGE_NETWORK_ERROR",
                  retryable: true,
                });

          logAiEvent("warn", "image_provider_attempt_failed", {
            modelId: cfg.modelId,
            attempt,
            code: lastError.code,
            error: lastError,
          });

          if (attempt < maxAttempts) {
            await sleep(600 * Math.pow(2, attempt - 1));
            continue;
          }
        }
      }

      throw (
        lastError ||
        new ImageProviderError({
          message: "Не удалось сгенерировать изображение через Text-to-Image сервис.",
          code: "IMAGE_GENERATION_FAILED",
          retryable: false,
        })
      );
    }
  );
}

export interface ImageConnectionCheckResult {
  configured: boolean;
  ok: boolean;
  statusCode?: number;
  latencyMs: number;
  modelId: string | null;
  modelFound?: boolean;
  error?: string;
}

/**
 * Серверная проверка доступности модели №2 (ALEM Plus Text-to-Image) без раскрытия ключей.
 */
export async function verifyImageProviderConnection(
  configOverrides?: Partial<AlemImageProviderConfig>,
  fetchImpl: typeof fetch = fetch
): Promise<ImageConnectionCheckResult> {
  assertServerOnly();
  const cfg = getAlemImageProviderConfig(configOverrides);
  const startedAt = Date.now();

  if (!cfg.isConfigured || !cfg.baseUrl || !cfg.apiKey || !cfg.modelId) {
    return {
      configured: false,
      ok: false,
      latencyMs: 0,
      modelId: null,
      error: "ALEM_IMAGE_API_KEY, ALEM_IMAGE_BASE_URL или ALEM_IMAGE_MODEL не заданы (режим «Демо»).",
    };
  }

  const cleanBase = cfg.baseUrl
    .replace(/\/+$/, "")
    .replace(/\/images\/generations$/i, "");
  const modelsUrl = cleanBase.endsWith("/models")
    ? cleanBase
    : /\/v\d+$/i.test(cleanBase)
      ? `${cleanBase}/models`
      : `${cleanBase}/v1/models`;

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    Math.min(cfg.timeoutMs, 15_000)
  );

  try {
    const res = await fetchImpl(modelsUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      return {
        configured: true,
        ok: false,
        statusCode: res.status,
        latencyMs,
        modelId: cfg.modelId,
        error: `Шлюз вернул HTTP ${res.status}`,
      };
    }

    const json = (await res.json().catch(() => ({}))) as {
      data?: Array<{ id?: string }>;
    };
    const ids = Array.isArray(json.data)
      ? json.data.map((m) => String(m?.id || ""))
      : [];
    const modelFound = ids.length === 0 || ids.includes(cfg.modelId);

    return {
      configured: true,
      ok: modelFound,
      statusCode: res.status,
      latencyMs,
      modelId: cfg.modelId,
      modelFound,
      ...(modelFound
        ? {}
        : {
            error: `Модель «${cfg.modelId}» не найдена в списке доступных моделей ключа.`,
          }),
    };
  } catch (err) {
    clearTimeout(timeoutId);
    const safeErr = redactSecrets(
      err instanceof Error ? err.message : "Ошибка соединения"
    );
    return {
      configured: true,
      ok: false,
      latencyMs: Date.now() - startedAt,
      modelId: cfg.modelId,
      error: String(safeErr),
    };
  }
}
