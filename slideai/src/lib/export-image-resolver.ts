import { readImage } from "../../integration/storage";
import sharp from "sharp";
import { cleanHex6 } from "@/lib/layout-engine";
import { readImageBytes } from "@/lib/read-image-bytes";

// Краткоживущий кэш скачанных внешних изображений в рамках процесса для ускорения экспорта
const remoteBytesCache = new Map<string, { bytes: Buffer; mime: string; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * Загружает исходные байты изображения из локального хранилища SlideAI, Data URL или внешнего HTTPS-источника.
 */
export async function fetchRawImageBytes(
  rawUrl?: string
): Promise<{ bytes: Buffer; mimeType: string } | null> {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();

  // 1. Inline Data URL (data:image/...;base64,...)
  const dataMatch = trimmed.match(/^data:(image\/[a-zA-Z0-9.+/-]+);base64,([\s\S]+)$/i);
  if (dataMatch) {
    try {
      const mimeType = dataMatch[1].toLowerCase();
      const bytes = Buffer.from(dataMatch[2].replace(/\s/g, ""), "base64");
      if (bytes.length > 0 && bytes.length <= 2500000 && /^(image\/png|image\/jpeg|image\/webp|image\/avif)$/.test(mimeType)) return { bytes, mimeType };
    } catch {
      return null;
    }
  }

  if (trimmed.startsWith("/api/slides?")) {
    const asset = new URL(trimmed, "https://ashyqlab.invalid");
    return asset.searchParams.get("route") === "image" ? readImage(asset.searchParams.get("id") || "") : null;
  }

  let remote: URL;
  try { remote = new URL(trimmed); } catch { return null; }
  if (remote.protocol === "https:" && !remote.username && !remote.password && !remote.port
      && ["images.unsplash.com", "upload.wikimedia.org"].includes(remote.hostname)) {
    const cached = remoteBytesCache.get(trimmed);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return { bytes: cached.bytes, mimeType: cached.mime };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12_000);
    try {
      const res = await fetch(trimmed, {
        signal: controller.signal,
        redirect: "error",
        headers: {
          Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
          "User-Agent": "SlideAI-Export-Engine/1.0",
        },
      });
      if (!res.ok) return null;
      const contentType = (res.headers.get("content-type") || "image/jpeg")
        .split(";")[0]
        .trim()
        .toLowerCase();
      if (!contentType.startsWith("image/")) return null;
      const bytes = await readImageBytes(res, 8000000);
      if (!bytes) return null;

      if (remoteBytesCache.size > 60) {
        const oldestKey = remoteBytesCache.keys().next().value;
        if (oldestKey) remoteBytesCache.delete(oldestKey);
      }
      remoteBytesCache.set(trimmed, { bytes, mime: contentType, ts: Date.now() });
      return { bytes, mimeType: contentType };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Подготавливает изображение высокого разрешения (2x Retina) под точные пропорции слота макета
 * с корректным кадрированием cover/contain и скруглённой маской для экспорта в PowerPoint (.pptx).
 */
export async function renderImageSlotForPptx(params: {
  url?: string;
  widthPx: number;
  heightPx: number;
  radiusPx?: number;
  fit?: "cover" | "contain";
  isDark?: boolean;
  scaleFactor?: number;
}): Promise<string | null> {
  const raw = await fetchRawImageBytes(params.url);
  if (!raw) return null;

  const scale = params.scaleFactor ?? 2;
  const targetW = Math.max(32, Math.round(params.widthPx * scale));
  const targetH = Math.max(32, Math.round(params.heightPx * scale));
  const radius = Math.max(0, Math.round((params.radiusPx ?? 0) * scale));

  try {
    let pipeline = sharp(raw.bytes, { density: 192 }).resize(targetW, targetH, {
      fit: params.fit === "contain" ? "contain" : "cover",
      position: "centre",
      background:
        params.fit === "contain"
          ? params.isDark
            ? { r: 10, g: 15, b: 30, alpha: 1 }
            : { r: 241, g: 245, b: 249, alpha: 1 }
          : { r: 0, g: 0, b: 0, alpha: 0 },
    });

    if (radius > 0) {
      const maskSvg = Buffer.from(
        `<svg width="${targetW}" height="${targetH}" viewBox="0 0 ${targetW} ${targetH}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${targetW}" height="${targetH}" rx="${radius}" ry="${radius}" fill="#ffffff"/></svg>`
      );
      pipeline = pipeline.composite([{ input: maskSvg, blend: "dest-in" }]);
      const pngBuf = await pipeline.png({ compressionLevel: 6 }).toBuffer();
      return `data:image/png;base64,${pngBuf.toString("base64")}`;
    }

    // Для полноэкранных фонов без прозрачных углов используем высококачественный JPEG (меньше вес PPTX при отличной чёткости)
    const jpgBuf = await pipeline.jpeg({ quality: 92, chromaSubsampling: "4:4:4" }).toBuffer();
    return `data:image/jpeg;base64,${jpgBuf.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Преобразует любое изображение слайда в встроенный Data URL (PNG/JPEG/SVG) для автономного серверного рендера PDF,
 * чтобы headless-браузер не зависел от внешних сетевых таймаутов.
 */
export async function resolveImageAsEmbeddedDataUrl(
  url?: string
): Promise<string | null> {
  const raw = await fetchRawImageBytes(url);
  if (!raw) return null;

  if (raw.mimeType === "image/svg+xml") {
    return `data:image/svg+xml;base64,${raw.bytes.toString("base64")}`;
  }

  try {
    // Нормализуем WebP/AVIF/крупные фото в высококачественный JPEG/PNG до 1920px по ширине
    const normalized = await sharp(raw.bytes, { density: 180 })
      .resize({ width: 1920, height: 1080, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 92 })
      .toBuffer();
    return `data:image/jpeg;base64,${normalized.toString("base64")}`;
  } catch {
    return `data:${raw.mimeType};base64,${raw.bytes.toString("base64")}`;
  }
}

/**
 * Генерирует чистый декоративный фон холста 16:9 (только градиент темы и мягкое световое свечение БЕЗ текста и фигур)
 * для свойства s.background в PowerPoint, обеспечивая визуальное единство с веб-предпросмотром.
 */
export async function renderThemeBackdropDataUrl(params: {
  bgCss: string;
  bgHex: string;
  accentHex: string;
  secondaryAccentHex: string;
  effectiveIsDark: boolean;
}): Promise<string> {
  const hexMatches = params.bgCss.match(/#[0-9a-fA-F]{6}/g) || [];
  const c1 = `#${cleanHex6(hexMatches[0] || params.bgHex, params.bgHex)}`;
  const c2 = `#${cleanHex6(hexMatches[1] || c1, params.bgHex)}`;
  const c3 = `#${cleanHex6(hexMatches[2] || c2, params.bgHex)}`;
  const acc1 = `#${cleanHex6(params.accentHex, "38BDF8")}`;
  const acc2 = `#${cleanHex6(params.secondaryAccentHex, "A855F7")}`;
  const glowOpacity1 = params.effectiveIsDark ? "0.20" : "0.11";
  const glowOpacity2 = params.effectiveIsDark ? "0.15" : "0.08";

  const svg = `<svg width="1600" height="900" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="54%" stop-color="${c2}" />
        <stop offset="100%" stop-color="${c3}" />
      </linearGradient>
      <radialGradient id="glowTR" cx="92%" cy="8%" r="42%">
        <stop offset="0%" stop-color="${acc1}" stop-opacity="${glowOpacity1}" />
        <stop offset="100%" stop-color="${acc1}" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="glowBL" cx="8%" cy="94%" r="38%">
        <stop offset="0%" stop-color="${acc2}" stop-opacity="${glowOpacity2}" />
        <stop offset="100%" stop-color="${acc2}" stop-opacity="0" />
      </radialGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#bgGrad)" />
    <rect width="1600" height="900" fill="url(#glowTR)" />
    <rect width="1600" height="900" fill="url(#glowBL)" />
  </svg>`;

  const jpgBuf = await sharp(Buffer.from(svg))
    .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
    .toBuffer();
  return `data:image/jpeg;base64,${jpgBuf.toString("base64")}`;
}
