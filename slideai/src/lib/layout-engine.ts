import {
  ImageSourceType,
  PresentationFontId,
  Slide,
  SlideChart,
  SlideImage,
  SlideLayoutType,
  SlideTextBlock,
} from "@/types/presentation";
import { normalizeSlide, resolveSlideAppearance } from "@/lib/presentation-engine";

/**
 * Единая каноническая координатная сетка SlideAI (16:9):
 * - Веб-холст и серверный PDF: 1280 × 720 px
 * - Microsoft PowerPoint (LAYOUT_16x9): 10.0 × 5.625 дюймов (720 × 405 pt)
 * Коэффициент масштабирования строго изоморфен по обеим осям X и Y:
 *   1280 / 10.0 = 128 px/inch
 *   720 / 5.625 = 128 px/inch
 *   720 pt / 1280 px = 0.5625 pt/px
 */
export const SLIDE_WIDTH_PX = 1280;
export const SLIDE_HEIGHT_PX = 720;
export const PPTX_WIDTH_IN = 10.0;
export const PPTX_HEIGHT_IN = 5.625;
export const PX_PER_INCH = 128;
export const PT_PER_PX = 0.5625;

export interface LayoutRectPx {
  x: number;
  y: number;
  w: number;
  h: number;
  radiusPx?: number;
}

export interface LayoutRectIn {
  x: number;
  y: number;
  w: number;
  h: number;
  rectRadius?: number;
}

export function pxToIn(px: number): number {
  return Number((px / PX_PER_INCH).toFixed(4));
}

export function pxToPt(px: number): number {
  return Number((px * PT_PER_PX).toFixed(1));
}

export function pxRadiusToIn(radiusPx = 0): number {
  return Number(Math.min(0.32, Math.max(0, radiusPx / PX_PER_INCH)).toFixed(3));
}

export function rectToIn(rect: LayoutRectPx): LayoutRectIn {
  return {
    x: pxToIn(rect.x),
    y: pxToIn(rect.y),
    w: pxToIn(rect.w),
    h: pxToIn(rect.h),
    ...(rect.radiusPx !== undefined
      ? { rectRadius: pxRadiusToIn(rect.radiusPx) }
      : {}),
  };
}

export function cleanHex6(hex: string | undefined, fallback = "0F172A"): string {
  const raw = (hex || "").replace("#", "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return raw.toUpperCase();
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return raw
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase();
  }
  return fallback.toUpperCase();
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = cleanHex6(hex, "000000");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return [clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/**
 * Смешивает цвет переднего плана с фоном по коэффициенту alpha (0..1),
 * чтобы полупрозрачные карточки и рамки веб-интерфейса имели идентичный оттенок в PowerPoint.
 */
export function blendHexOverBg(
  fgHex: string,
  bgHex: string,
  alpha: number
): string {
  const a = Math.max(0, Math.min(1, alpha));
  const [fr, fg, fb] = hexToRgb(fgHex);
  const [br, bg, bb] = hexToRgb(bgHex);
  return rgbToHex(
    fr * a + br * (1 - a),
    fg * a + bg * (1 - a),
    fb * a + bb * (1 - a)
  );
}

export function resolveCssColorOverBg(cssColor: string, bgHex: string): string {
  const trimmed = (cssColor || "").trim();
  if (trimmed.startsWith("#")) {
    return cleanHex6(trimmed, cleanHex6(bgHex));
  }
  const rgbaMatch = trimmed.match(
    /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)/i
  );
  if (rgbaMatch) {
    const fg = rgbToHex(
      Number(rgbaMatch[1]),
      Number(rgbaMatch[2]),
      Number(rgbaMatch[3])
    );
    const alpha = rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1;
    return blendHexOverBg(fg, bgHex, alpha);
  }
  return cleanHex6(bgHex);
}

export interface ResolvedDesignTokens {
  themeId: string;
  themeName: string;
  effectiveIsDark: boolean;
  cssFontFamily: string;
  pptxFontFace: string;
  bgHex: string; // без '#' (6 символов)
  bgCss: string; // полный CSS background (с градиентом)
  bgImageUrl?: string;
  overlayOpacity: number;
  surfaceCss: string;
  borderCss: string;
  surfaceFillHex: string; // точный смешанный цвет карточки без '#'
  surfaceBorderHex: string; // точный смешанный цвет рамки без '#'
  badgeFillHex: string;
  badgeBorderHex: string;
  counterFillHex: string;
  calloutFillHex: string;
  calloutBorderHex: string;
  textHex: string; // без '#'
  subTextHex: string; // без '#'
  accentHex: string; // без '#'
  secondaryAccentHex: string; // без '#'
  chartPaletteHex: string[]; // массив 6-символьных HEX без '#'
}

export interface HeaderGeometry {
  container: LayoutRectPx;
  badgePill: LayoutRectPx;
  badgeText: string;
  badgeFontPx: number;
  counterPill: LayoutRectPx;
  counterText: string;
  counterFontPx: number;
}

export interface FooterGeometry {
  dividerLine: LayoutRectPx;
  sourceBox: LayoutRectPx;
  sourceText: string;
  passportBox: LayoutRectPx;
  passportText: string;
  fontPx: number;
}

export interface TitleAccentCardGeometry {
  card: LayoutRectPx;
  dot: LayoutRectPx;
  headingBox: LayoutRectPx;
  bodyBox: LayoutRectPx;
  headingText: string;
  bodyText: string;
  blockIndex: number;
}

export interface SplitTextCardGeometry {
  card: LayoutRectPx;
  badgeBox: LayoutRectPx;
  badgeText: string;
  headingBox: LayoutRectPx;
  headingText: string;
  bodyBox: LayoutRectPx;
  bodyText: string;
  blockIndex: number;
}

export interface ThreeCardItemGeometry {
  card: LayoutRectPx;
  topStripe: LayoutRectPx;
  stripeColorHex: string;
  imageFrame?: LayoutRectPx;
  image?: SlideImage;
  isHistoricalSlot: boolean;
  badgeBox: LayoutRectPx;
  badgeText: string;
  headingBox: LayoutRectPx;
  headingText: string;
  headingFontPx: number;
  bodyBox: LayoutRectPx;
  bodyText: string;
  bodyFontPx: number;
  footerDividerY: number;
  moduleBox: LayoutRectPx;
  moduleText: string;
  slotIndex: number;
}

export interface TimelineStepGeometry {
  card: LayoutRectPx;
  trackNodeDot: LayoutRectPx;
  badgeBox: LayoutRectPx;
  badgeText: string;
  circleBox: LayoutRectPx;
  stepNumberText: string;
  headingBox: LayoutRectPx;
  headingText: string;
  bodyBox: LayoutRectPx;
  bodyText: string;
  stepIndex: number;
}

export interface StatKpiCardGeometry {
  card: LayoutRectPx;
  labelBox: LayoutRectPx;
  labelText: string;
  valueBox: LayoutRectPx;
  valueText: string;
  valueColorHex: string;
  trendPill?: LayoutRectPx;
  trendText?: string;
}

export interface ClosingStepCardGeometry {
  card: LayoutRectPx;
  badgeBox: LayoutRectPx;
  badgeText: string;
  headingBox: LayoutRectPx;
  headingText: string;
  bodyBox: LayoutRectPx;
  bodyText: string;
  stepIndex: number;
}

export type SlideZonesGeometry =
  | {
      kind: "title";
      accentBar: LayoutRectPx;
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      accentCards: TitleAccentCardGeometry[];
      visualFrame?: LayoutRectPx;
      primaryImage?: SlideImage;
      isHistoricalGuard: boolean;
    }
  | {
      kind: "split";
      imageSide: "left" | "right" | "none";
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      cards: SplitTextCardGeometry[];
      visualFrame?: LayoutRectPx;
      primaryImage?: SlideImage;
      isHistoricalGuard: boolean;
    }
  | {
      kind: "hero-photo";
      fullBleedRect: LayoutRectPx;
      heroImageUrl?: string;
      isHistoricalGuard: boolean;
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      focusCard?: {
        card: LayoutRectPx;
        badgeBox: LayoutRectPx;
        badgeText: string;
        headingBox: LayoutRectPx;
        headingText: string;
        bodyBox: LayoutRectPx;
        bodyText: string;
      };
    }
  | {
      kind: "three-cards";
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      cards: ThreeCardItemGeometry[];
    }
  | {
      kind: "timeline";
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      trackBg: LayoutRectPx;
      trackActive: LayoutRectPx;
      steps: TimelineStepGeometry[];
    }
  | {
      kind: "chart-stats";
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      chartCard: LayoutRectPx;
      chartTitleBox: LayoutRectPx;
      chartPlotBox: LayoutRectPx;
      chart: SlideChart;
      statCards: StatKpiCardGeometry[];
      insightCard?: {
        card: LayoutRectPx;
        textBox: LayoutRectPx;
        text: string;
      };
    }
  | {
      kind: "closing";
      bannerCard: LayoutRectPx;
      titleBox: LayoutRectPx;
      titleFontPx: number;
      subtitleBox: LayoutRectPx;
      subtitleFontPx: number;
      visualFrame?: LayoutRectPx;
      primaryImage?: SlideImage;
      isHistoricalGuard: boolean;
      stepCards: ClosingStepCardGeometry[];
    };

export interface ComputedSlideLayout {
  slide: Slide;
  layout: SlideLayoutType;
  slideNumber: number;
  totalSlides: number;
  tokens: ResolvedDesignTokens;
  header: HeaderGeometry;
  footer: FooterGeometry;
  zones: SlideZonesGeometry;
}

export function computeSlideLayout(params: {
  slide: Slide | Record<string, unknown>;
  styleId?: string;
  fontFamily?: PresentationFontId;
  imageSource?: ImageSourceType;
  presentationTitle?: string;
  slideNumber: number;
  totalSlides: number;
  showImageErrorSlot?: boolean;
}): ComputedSlideLayout {
  const slideNumber = Math.max(1, params.slideNumber);
  const totalSlides = Math.max(1, params.totalSlides);
  const imageSource = params.imageSource || "ai";

  const slide: Slide =
    "textBlocks" in params.slide && Array.isArray(params.slide.textBlocks)
      ? (params.slide as Slide)
      : normalizeSlide(params.slide as Record<string, unknown>, slideNumber - 1);

  const appearance = resolveSlideAppearance(slide, {
    styleId: params.styleId || "futuristic",
    fontFamily: params.fontFamily || "inter",
  });

  const bgHex = cleanHex6(appearance.bgHex, appearance.effectiveIsDark ? "070B19" : "FAFAFA");
  const accentHex = cleanHex6(appearance.accentHex, "38BDF8");
  const secondaryAccentHex = cleanHex6(appearance.secondaryAccentHex, accentHex);
  const textHex = cleanHex6(
    appearance.textHex,
    appearance.effectiveIsDark ? "F8FAFC" : "0F172A"
  );
  const subTextHex = cleanHex6(
    appearance.subTextHex,
    appearance.effectiveIsDark ? "CBD5E1" : "475569"
  );

  const surfaceFillHex = resolveCssColorOverBg(appearance.surfaceCss, bgHex);
  const surfaceBorderHex = resolveCssColorOverBg(appearance.borderCss, bgHex);
  const badgeFillHex = blendHexOverBg(accentHex, bgHex, 0.16);
  const badgeBorderHex = blendHexOverBg(accentHex, bgHex, 0.36);
  const counterFillHex = blendHexOverBg(
    appearance.effectiveIsDark ? "FFFFFF" : "0F172A",
    bgHex,
    0.07
  );
  const calloutFillHex = blendHexOverBg(accentHex, bgHex, 0.12);
  const calloutBorderHex = blendHexOverBg(accentHex, bgHex, 0.32);

  const tokens: ResolvedDesignTokens = {
    themeId: appearance.theme.id,
    themeName: appearance.theme.name,
    effectiveIsDark: appearance.effectiveIsDark,
    cssFontFamily: appearance.fontConfig.cssFamily,
    pptxFontFace: appearance.fontConfig.pptxFont || "Arial",
    bgHex,
    bgCss: appearance.bgCss,
    bgImageUrl: appearance.bgImageUrl,
    overlayOpacity: appearance.overlayOpacity,
    surfaceCss: appearance.surfaceCss,
    borderCss: appearance.borderCss,
    surfaceFillHex,
    surfaceBorderHex,
    badgeFillHex,
    badgeBorderHex,
    counterFillHex,
    calloutFillHex,
    calloutBorderHex,
    textHex,
    subTextHex,
    accentHex,
    secondaryAccentHex,
    chartPaletteHex: appearance.chartPalette.map((c) => cleanHex6(c, accentHex)),
  };

  // 1. ВЕРХНИЙ КОЛОНТИТУЛ (Единые координаты 1280×720)
  const badgeText = (slide.badge || `SLIDE ${slideNumber}`).trim().toUpperCase();
  const badgeWidth = Math.min(
    740,
    Math.max(142, Math.round(badgeText.length * 8.4 + 54))
  );
  const counterText = `${String(slideNumber).padStart(2, "0")} / ${String(
    totalSlides
  ).padStart(2, "0")}`;

  const header: HeaderGeometry = {
    container: { x: 56, y: 32, w: 1168, h: 36 },
    badgePill: { x: 56, y: 32, w: badgeWidth, h: 34, radiusPx: 17 },
    badgeText,
    badgeFontPx: 12,
    counterPill: { x: 1118, y: 32, w: 106, h: 34, radiusPx: 17 },
    counterText,
    counterFontPx: 12.5,
  };

  // 2. НИЖНИЙ КОЛОНТИТУЛ (Единые координаты 1280×720)
  const sourceText =
    slide.sources && slide.sources.length > 0
      ? `Источник: ${slide.sources
          .map(
            (s) =>
              `${s.title}${
                s.organization
                  ? ` (${s.organization}${s.year ? `, ${s.year}` : ""})`
                  : ""
              }`
          )
          .join(" • ")}`
      : `SlideAI Presentation Engine • ${params.presentationTitle || slide.title}`;

  const passportText = `SlideAI • 16:9 • ${appearance.theme.name}`;

  const footer: FooterGeometry = {
    dividerLine: { x: 56, y: 658, w: 1168, h: 1 },
    sourceBox: { x: 56, y: 666, w: 884, h: 24 },
    sourceText,
    passportBox: { x: 952, y: 666, w: 272, h: 24 },
    passportText,
    fontPx: 12,
  };

  // Расчёт адаптивных размеров заголовков и подзаголовков для гарантии отсутствия переполнения
  const titleLen = (slide.title || "").length;
  const subLen = (slide.subtitle || "").length;
  const coverTitleFontPx =
    titleLen > 90 ? 30 : titleLen > 68 ? 34 : titleLen > 45 ? 39 : 44;
  const sectionTitleFontPx =
    titleLen > 92 ? 24 : titleLen > 68 ? 27 : titleLen > 48 ? 31 : 34;
  const sectionSubtitleFontPx = subLen > 125 ? 14.5 : 16;

  const primaryImage = slide.images?.[0];
  const hasPhoto =
    imageSource !== "none" && Boolean(primaryImage?.url && primaryImage.url.trim());
  const isHistoricalGuard =
    imageSource !== "none" &&
    slide.imageStatus === "historical-guard" &&
    !hasPhoto;
  const isImageError =
    Boolean(params.showImageErrorSlot) &&
    imageSource !== "none" &&
    slide.imageStatus === "error" &&
    !hasPhoto;
  const hasVisualPanel = hasPhoto || isHistoricalGuard || isImageError;

  // 3. ЗОНЫ ДЛЯ КАЖДОГО ИЗ 8 МАКЕТОВ
  let zones: SlideZonesGeometry;

  switch (slide.layout) {
    case "title": {
      const leftW = hasVisualPanel ? 664 : 1040;
      const accentCards: TitleAccentCardGeometry[] = slide.textBlocks
        .slice(0, 2)
        .map((tb: SlideTextBlock, idx: number) => {
          const gap = hasVisualPanel ? 20 : 28;
          const cardW = Math.floor((leftW - gap) / 2);
          const cardX = 56 + idx * (cardW + gap);
          const cardY = 424;
          const cardH = 188;
          return {
            card: { x: cardX, y: cardY, w: cardW, h: cardH, radiusPx: 20 },
            dot: { x: cardX + 20, y: cardY + 26, w: 9, h: 9, radiusPx: 5 },
            headingBox: {
              x: cardX + 36,
              y: cardY + 18,
              w: cardW - 54,
              h: 28,
            },
            bodyBox: {
              x: cardX + 20,
              y: cardY + 52,
              w: cardW - 40,
              h: cardH - 68,
            },
            headingText: tb.heading || `Акцент 0${idx + 1}`,
            bodyText: tb.content,
            blockIndex: idx,
          };
        });

      zones = {
        kind: "title",
        accentBar: { x: 56, y: 108, w: 72, h: 6, radiusPx: 3 },
        titleBox: { x: 56, y: 128, w: leftW, h: 168 },
        titleFontPx: coverTitleFontPx,
        subtitleBox: { x: 56, y: 306, w: leftW, h: 94 },
        subtitleFontPx: 19.5,
        accentCards,
        visualFrame: hasVisualPanel
          ? { x: 756, y: 100, w: 468, h: 528, radiusPx: 24 }
          : undefined,
        primaryImage: hasPhoto ? primaryImage : undefined,
        isHistoricalGuard,
      };
      break;
    }

    case "text-image":
    case "image-text": {
      const isLeftImg = slide.layout === "image-text";
      const blocks = slide.textBlocks.slice(0, 3);
      const count = Math.max(1, blocks.length);

      let cards: SplitTextCardGeometry[] = [];
      if (hasVisualPanel) {
        const textX = isLeftImg ? 556 : 56;
        const textW = 668;
        const areaY = 208;
        const areaH = 428;
        const gap = 14;
        const cardH = Math.floor((areaH - (count - 1) * gap) / count);

        cards = blocks.map((tb, idx) => {
          const cy = areaY + idx * (cardH + gap);
          return {
            card: { x: textX, y: cy, w: textW, h: cardH, radiusPx: 18 },
            badgeBox: {
              x: textX + 20,
              y: cy + 18,
              w: 38,
              h: 38,
              radiusPx: 11,
            },
            badgeText: tb.badge || `0${idx + 1}`,
            headingBox: {
              x: textX + 74,
              y: cy + 16,
              w: textW - 94,
              h: 28,
            },
            headingText: tb.heading || `Ключевой пункт 0${idx + 1}`,
            bodyBox: {
              x: textX + 74,
              y: cy + 48,
              w: textW - 94,
              h: Math.max(44, cardH - 60),
            },
            bodyText: tb.content,
            blockIndex: idx,
          };
        });
      } else {
        const gap = 22;
        const cardW = Math.floor((1168 - (count - 1) * gap) / count);
        cards = blocks.map((tb, idx) => {
          const cx = 56 + idx * (cardW + gap);
          const cy = 208;
          const ch = 428;
          return {
            card: { x: cx, y: cy, w: cardW, h: ch, radiusPx: 20 },
            badgeBox: { x: cx + 24, y: cy + 24, w: 42, h: 42, radiusPx: 12 },
            badgeText: tb.badge || `0${idx + 1}`,
            headingBox: { x: cx + 24, y: cy + 82, w: cardW - 48, h: 56 },
            headingText: tb.heading || `Ключевой пункт 0${idx + 1}`,
            bodyBox: { x: cx + 24, y: cy + 148, w: cardW - 48, h: ch - 172 },
            bodyText: tb.content,
            blockIndex: idx,
          };
        });
      }

      zones = {
        kind: "split",
        imageSide: hasVisualPanel ? (isLeftImg ? "left" : "right") : "none",
        titleBox: { x: 56, y: 80, w: 1120, h: 72 },
        titleFontPx: sectionTitleFontPx,
        subtitleBox: { x: 56, y: 155, w: 1100, h: 44 },
        subtitleFontPx: sectionSubtitleFontPx,
        cards,
        visualFrame: hasVisualPanel
          ? {
              x: isLeftImg ? 56 : 756,
              y: 208,
              w: 468,
              h: 428,
              radiusPx: 20,
            }
          : undefined,
        primaryImage: hasPhoto ? primaryImage : undefined,
        isHistoricalGuard,
      };
      break;
    }

    case "hero-photo": {
      const heroUrl =
        hasPhoto && primaryImage?.url
          ? primaryImage.url
          : appearance.bgImageUrl;
      const firstBlock = slide.textBlocks[0];
      const badgeLabel = (firstBlock?.badge || "ФОКУС").trim().toUpperCase();
      const focusBadgeW = Math.min(
        170,
        Math.max(92, Math.round(badgeLabel.length * 8.5 + 32))
      );

      zones = {
        kind: "hero-photo",
        fullBleedRect: { x: 0, y: 0, w: SLIDE_WIDTH_PX, h: SLIDE_HEIGHT_PX },
        heroImageUrl: heroUrl,
        isHistoricalGuard,
        titleBox: { x: 56, y: 274, w: 1020, h: 142 },
        titleFontPx: coverTitleFontPx,
        subtitleBox: { x: 56, y: 424, w: 960, h: 76 },
        subtitleFontPx: 19.5,
        focusCard: firstBlock
          ? {
              card: { x: 56, y: 516, w: 860, h: 112, radiusPx: 20 },
              badgeBox: {
                x: 80,
                y: 554,
                w: focusBadgeW,
                h: 34,
                radiusPx: 10,
              },
              badgeText: badgeLabel,
              headingBox: {
                x: 80 + focusBadgeW + 20,
                y: 534,
                w: 860 - focusBadgeW - 68,
                h: 28,
              },
              headingText: firstBlock.heading || "Ключевой тезис",
              bodyBox: {
                x: 80 + focusBadgeW + 20,
                y: 566,
                w: 860 - focusBadgeW - 68,
                h: 46,
              },
              bodyText: firstBlock.content,
            }
          : undefined,
      };
      break;
    }

    case "three-cards": {
      const blocks = slide.textBlocks.slice(0, 3);
      const gap = 24;
      const cardW = 373; // 373*3 + 24*2 = 1167
      const cardY = 206;
      const cardH = 432;

      const cards: ThreeCardItemGeometry[] = blocks.map((card, idx) => {
        const cx = 56 + idx * (cardW + gap);
        const slotImg =
          imageSource !== "none"
            ? slide.images.find((im) => im.slotIndex === idx) || slide.images[idx]
            : undefined;
        const showSlotImg = Boolean(slotImg?.url && slotImg.url.trim());
        const isHistSlot = isHistoricalGuard && !showSlotImg;
        const isErrSlot = isImageError && !showSlotImg;
        const hasVisualTop = showSlotImg || isHistSlot || isErrSlot;

        const badgeStr = (card.badge || `0${idx + 1} • НАПРАВЛЕНИЕ`).toUpperCase();
        const badgeW = Math.min(
          cardW - 44,
          Math.max(110, Math.round(badgeStr.length * 7.4 + 26))
        );

        return {
          card: { x: cx, y: cardY, w: cardW, h: cardH, radiusPx: 22 },
          topStripe: { x: cx, y: cardY, w: cardW, h: 6 },
          stripeColorHex:
            tokens.chartPaletteHex[idx % tokens.chartPaletteHex.length],
          imageFrame: hasVisualTop
            ? { x: cx + 18, y: cardY + 20, w: cardW - 36, h: 132, radiusPx: 14 }
            : undefined,
          image: showSlotImg ? slotImg : undefined,
          isHistoricalSlot: isHistSlot,
          badgeBox: hasVisualTop
            ? { x: cx + 18, y: cardY + 164, w: badgeW, h: 26, radiusPx: 8 }
            : { x: cx + 24, y: cardY + 28, w: badgeW, h: 28, radiusPx: 8 },
          badgeText: badgeStr,
          headingBox: hasVisualTop
            ? { x: cx + 18, y: cardY + 198, w: cardW - 36, h: 52 }
            : { x: cx + 24, y: cardY + 70, w: cardW - 48, h: 64 },
          headingText: card.heading || `Направление 0${idx + 1}`,
          headingFontPx: hasVisualTop ? 18.5 : 21,
          bodyBox: hasVisualTop
            ? { x: cx + 18, y: cardY + 254, w: cardW - 36, h: 124 }
            : { x: cx + 24, y: cardY + 144, w: cardW - 48, h: 228 },
          bodyText: card.content,
          bodyFontPx: hasVisualTop
            ? (card.content || "").length > 190
              ? 12.4
              : 13.5
            : (card.content || "").length > 230
              ? 13.6
              : 14.8,
          footerDividerY: cardY + cardH - 44,
          moduleBox: {
            x: cx + 18,
            y: cardY + cardH - 35,
            w: cardW - 36,
            h: 24,
          },
          moduleText: `✓ Модуль 0${idx + 1}`,
          slotIndex: idx,
        };
      });

      zones = {
        kind: "three-cards",
        titleBox: { x: 56, y: 80, w: 1120, h: 72 },
        titleFontPx: sectionTitleFontPx,
        subtitleBox: { x: 56, y: 155, w: 1100, h: 44 },
        subtitleFontPx: sectionSubtitleFontPx,
        cards,
      };
      break;
    }

    case "timeline": {
      const rawSteps = slide.textBlocks.slice(0, 4);
      const count = Math.max(1, rawSteps.length);
      const gap = 20;
      const colW = Math.floor((1168 - (count - 1) * gap) / count);
      const trackY = 220;
      const cardY = 250;
      const cardH = 388;

      const steps: TimelineStepGeometry[] = rawSteps.map((step, idx) => {
        const cx = 56 + idx * (colW + gap);
        const badgeStr = (step.badge || `ЭТАП 0${idx + 1}`).toUpperCase();
        const badgeW = Math.min(
          colW - 84,
          Math.max(88, Math.round(badgeStr.length * 7.5 + 24))
        );
        return {
          card: { x: cx, y: cardY, w: colW, h: cardH, radiusPx: 18 },
          trackNodeDot: {
            x: cx + Math.round(colW / 2) - 7,
            y: trackY - 4,
            w: 14,
            h: 14,
            radiusPx: 7,
          },
          badgeBox: { x: cx + 20, y: cardY + 20, w: badgeW, h: 28, radiusPx: 8 },
          badgeText: badgeStr,
          circleBox: {
            x: cx + colW - 48,
            y: cardY + 20,
            w: 28,
            h: 28,
            radiusPx: 14,
          },
          stepNumberText: String(idx + 1),
          headingBox: { x: cx + 20, y: cardY + 64, w: colW - 40, h: 56 },
          headingText: step.heading || `Этап 0${idx + 1}`,
          bodyBox: { x: cx + 20, y: cardY + 128, w: colW - 40, h: 236 },
          bodyText: step.content,
          stepIndex: idx,
        };
      });

      zones = {
        kind: "timeline",
        titleBox: { x: 56, y: 80, w: 1120, h: 72 },
        titleFontPx: sectionTitleFontPx,
        subtitleBox: { x: 56, y: 155, w: 1100, h: 44 },
        subtitleFontPx: sectionSubtitleFontPx,
        trackBg: { x: 56, y: trackY, w: 1168, h: 6, radiusPx: 3 },
        trackActive: { x: 56, y: trackY, w: 876, h: 6, radiusPx: 3 },
        steps,
      };
      break;
    }

    case "chart-stats": {
      const chartObj: SlideChart = slide.charts[0] || {
        id: "fallback-chart",
        type: "bar",
        title: "Показатели эффективности (%)",
        unit: "%",
        data: [
          { label: "Q1", value: 44 },
          { label: "Q2", value: 65 },
          { label: "Q3", value: 82 },
          { label: "Q4", value: 96 },
        ],
      };

      const rawStats = (
        chartObj.stats && chartObj.stats.length > 0
          ? chartObj.stats
          : chartObj.data.slice(0, 3).map((d) => ({
              label: d.label,
              value: `${d.value}${chartObj.unit || ""}`,
              trend: undefined,
            }))
      ).slice(0, 3);

      const insightText = slide.textBlocks[0]?.content?.trim() || "";
      const hasInsight = Boolean(insightText);
      const rightX = 756;
      const rightW = 468;
      const areaY = 206;
      const statsTotalH = hasInsight ? 324 : 432;
      const statGap = 12;
      const statCount = Math.max(1, rawStats.length);
      const statCardH = Math.floor(
        (statsTotalH - (statCount - 1) * statGap) / statCount
      );

      const statCards: StatKpiCardGeometry[] = rawStats.map((st, sIdx) => {
        const sy = areaY + sIdx * (statCardH + statGap);
        const trendStr = st.trend?.trim();
        const trendW = trendStr
          ? Math.min(156, Math.max(88, Math.round(trendStr.length * 7.6 + 32)))
          : 0;
        return {
          card: { x: rightX, y: sy, w: rightW, h: statCardH, radiusPx: 16 },
          labelBox: {
            x: rightX + 22,
            y: sy + 14,
            w: rightW - trendW - 52,
            h: 22,
          },
          labelText: st.label,
          valueBox: {
            x: rightX + 22,
            y: sy + 38,
            w: rightW - trendW - 52,
            h: Math.max(40, statCardH - 48),
          },
          valueText: st.value,
          valueColorHex:
            tokens.chartPaletteHex[sIdx % tokens.chartPaletteHex.length],
          trendPill: trendStr
            ? {
                x: rightX + rightW - trendW - 18,
                y: sy + Math.round((statCardH - 32) / 2),
                w: trendW,
                h: 32,
                radiusPx: 10,
              }
            : undefined,
          trendText: trendStr,
        };
      });

      zones = {
        kind: "chart-stats",
        titleBox: { x: 56, y: 80, w: 1120, h: 72 },
        titleFontPx: sectionTitleFontPx,
        subtitleBox: { x: 56, y: 155, w: 1100, h: 44 },
        subtitleFontPx: sectionSubtitleFontPx,
        chartCard: { x: 56, y: areaY, w: 676, h: 432, radiusPx: 20 },
        chartTitleBox: { x: 82, y: areaY + 20, w: 624, h: 30 },
        chartPlotBox: { x: 76, y: areaY + 58, w: 636, h: 356 },
        chart: chartObj,
        statCards,
        insightCard: hasInsight
          ? {
              card: { x: rightX, y: 544, w: rightW, h: 94, radiusPx: 16 },
              textBox: { x: rightX + 20, y: 556, w: rightW - 40, h: 70 },
              text: insightText,
            }
          : undefined,
      };
      break;
    }

    case "closing":
    default: {
      const bannerY = 90;
      const bannerH = 198;
      const textW = hasVisualPanel ? 742 : 1100;

      const stepBlocks = slide.textBlocks.slice(0, 3);
      const gap = 24;
      const cardW = 373;
      const cardY = 312;
      const cardH = 326;

      const stepCards: ClosingStepCardGeometry[] = stepBlocks.map((st, idx) => {
        const cx = 56 + idx * (cardW + gap);
        const badgeStr = (st.badge || `ШАГ 0${idx + 1}`).toUpperCase();
        const badgeW = Math.min(
          cardW - 48,
          Math.max(96, Math.round(badgeStr.length * 7.6 + 24))
        );
        return {
          card: { x: cx, y: cardY, w: cardW, h: cardH, radiusPx: 20 },
          badgeBox: { x: cx + 24, y: cardY + 22, w: badgeW, h: 28, radiusPx: 8 },
          badgeText: badgeStr,
          headingBox: { x: cx + 24, y: cardY + 64, w: cardW - 48, h: 60 },
          headingText: st.heading || `Следующий шаг 0${idx + 1}`,
          bodyBox: { x: cx + 24, y: cardY + 132, w: cardW - 48, h: 170 },
          bodyText: st.content,
          stepIndex: idx,
        };
      });

      zones = {
        kind: "closing",
        bannerCard: { x: 56, y: bannerY, w: 1168, h: bannerH, radiusPx: 24 },
        titleBox: { x: 84, y: bannerY + 24, w: textW, h: 86 },
        titleFontPx: titleLen > 70 ? 28 : 32,
        subtitleBox: { x: 84, y: bannerY + 116, w: textW, h: 58 },
        subtitleFontPx: 17,
        visualFrame: hasVisualPanel
          ? {
              x: 852,
              y: bannerY + 20,
              w: 348,
              h: bannerH - 40,
              radiusPx: 16,
            }
          : undefined,
        primaryImage: hasPhoto ? primaryImage : undefined,
        isHistoricalGuard,
        stepCards,
      };
      break;
    }
  }

  return {
    slide,
    layout: slide.layout,
    slideNumber,
    totalSlides,
    tokens,
    header,
    footer,
    zones,
  };
}
