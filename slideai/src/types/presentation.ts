export type PresentationLanguage = "ru" | "kk" | "en";

export type ImageSourceType = "ai" | "upload" | "none";

/**
 * 7 поддерживаемых режимов генерации тематических изображений (ALEM Plus Text-to-Image)
 */
export type ImageStyleMode =
  | "photorealistic"
  | "cinematic"
  | "futuristic"
  | "3d"
  | "minimal"
  | "illustration"
  | "educational";

export type SlideImageStatus =
  | "ready"
  | "skipped-chart"
  | "historical-guard"
  | "generating"
  | "error"
  | "none";

/**
 * 8 канонических типов макетов движка SlideAI (все строго 16:9)
 */
export type SlideLayoutType =
  | "title"        // 1. Титульный слайд
  | "text-image"   // 2. Текст + изображение
  | "image-text"   // 3. Изображение + текст
  | "hero-photo"   // 4. Большая фотография с заголовком
  | "three-cards"  // 5. Три информационные карточки (поддерживает до 3 отдельных иллюстраций)
  | "timeline"     // 6. Таймлайн
  | "chart-stats"  // 7. Диаграмма со статистикой (создаётся программно, не картинкой)
  | "closing";     // 8. Заключительный слайд

/**
 * 6 оригинальных тем оформления
 */
export type PresentationThemeId =
  | "futuristic"
  | "minimal"
  | "corporate"
  | "educational"
  | "creative"
  | "dark-premium";

/**
 * Поддерживаемые шрифтовые пары движка
 */
export type PresentationFontId =
  | "inter"
  | "montserrat"
  | "manrope"
  | "playfair"
  | "jetbrains";

export interface SlideTextBlock {
  id: string;
  heading?: string;
  content: string;
  badge?: string;
}

export interface SlideImage {
  id: string;
  url: string;
  alt: string;
  caption?: string;
  fit?: "cover" | "contain";
  slotIndex?: number;
  prompt?: string;
  negativePrompt?: string;
  styleMode?: ImageStyleMode;
  isDemo?: boolean;
  provider?: "alem-t2i" | "demo" | "upload" | "gallery";
  assetId?: string;
  generatedAt?: string;
}

export interface SlideChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface SlideStatMetric {
  label: string;
  value: string;
  trend?: string;
}

export type SlideChartType = "bar" | "donut" | "progress";

export interface SlideChart {
  id: string;
  type: SlideChartType;
  title: string;
  unit?: string;
  data: SlideChartDataPoint[];
  stats?: SlideStatMetric[];
}

export interface SlideSource {
  id: string;
  title: string;
  organization?: string;
  year?: string;
  url?: string;
}

export interface SlideVisualStyle {
  fontFamily?: PresentationFontId;
  textColor?: string;
  subtitleColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  backgroundGradient?: string;
  backgroundImageUrl?: string;
  overlayOpacity?: number;
}

/**
 * Единая JSON-модель слайда (используется и в Редакторе, и при экспорте в PowerPoint)
 */
export interface Slide {
  id: string;
  order: number;
  layout: SlideLayoutType;
  badge?: string;
  title: string;
  subtitle: string;
  textBlocks: SlideTextBlock[];
  images: SlideImage[];
  imagePrompt?: string;
  cardImagePrompts?: string[];
  imageStatus?: SlideImageStatus;
  historicalGuardReason?: string;
  charts: SlideChart[];
  style: SlideVisualStyle;
  sources: SlideSource[];
  speakerNotes?: string;
}

/**
 * Описание темы оформления (Шаблона)
 */
export interface PresentationStyle {
  id: PresentationThemeId;
  name: string;
  tagline: string;
  description: string;
  isDark: boolean;
  defaultFont: PresentationFontId;
  bgHex: string;
  bgGradientCss: string;
  surfaceBgCss: string;
  surfaceBorderCss: string;
  surfaceHex: string;
  textHex: string;
  subTextHex: string;
  accentHex: string;
  secondaryAccentHex: string;
  chartPalette: string[];
  previewColors: [string, string, string];
}

/**
 * Метаданные генерации ALEM Plus (без секретов и ключей)
 */
export interface PresentationGenerationMeta {
  mode: "alem-live" | "demo";
  primaryProvider: "qwen" | "mock-demo";
  kazakhReviewedByAlemLlm: boolean;
  fallbackUsed: boolean;
  detectedContext?: string;
  targetAudienceProfile?: string;
  outlineSummary?: string[];
  imageMode?: "alem-image-live" | "demo" | "upload" | "none";
  imageStyleMode?: ImageStyleMode;
  imagesGeneratedCount?: number;
  historicalGuardsTriggered?: number;
  programmaticChartsKept?: number;
  generatedAt?: string;
  durationMs?: number;
}

/**
 * Единая JSON-модель презентации
 */
export interface Presentation {
  id: string;
  title: string;
  topic: string;
  instructions: string;
  audience: string;
  language: PresentationLanguage;
  styleId: PresentationThemeId | string;
  fontFamily: PresentationFontId;
  aspectRatio: "16:9";
  imageSource: ImageSourceType;
  imageStyleMode?: ImageStyleMode;
  slideCount: number;
  createdAt: string;
  updatedAt: string;
  slides: Slide[];
  isDemo?: boolean;
  category?: string;
  generationMeta?: PresentationGenerationMeta;
}

export interface GenerationConfig {
  topic: string;
  instructions: string;
  audience: string;
  language: PresentationLanguage;
  slideCount: number;
  styleId: PresentationThemeId | string;
  fontFamily?: PresentationFontId;
  aspectRatio: "16:9";
  imageSource: ImageSourceType;
  imageStyleMode?: ImageStyleMode;
  generateThreeCardImages?: boolean;
  customImages?: string[];
  simulateError?: boolean;
}
