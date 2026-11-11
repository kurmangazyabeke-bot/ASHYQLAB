import { z } from "zod";

/**
 * Защита от возврата HTML-разметки вместо чистых структурированных данных
 */
const HTML_TAG_REGEX =
  /<\/?(html|head|body|div|span|p|br|hr|h[1-6]|ul|ol|li|table|tr|td|th|script|style|iframe|section|article|header|footer|nav|a|img)\b[^>]*>/i;

export function containsHtmlMarkup(text: string): boolean {
  return HTML_TAG_REGEX.test(text);
}

const cleanTextField = (minLen: number, maxLen: number, fieldName: string) =>
  z
    .string()
    .trim()
    .min(minLen, `${fieldName}: слишком короткое значение`)
    .max(maxLen, `${fieldName}: превышена допустимая длина`)
    .refine((val) => !containsHtmlMarkup(val), {
      message: `${fieldName}: возврат HTML-тегов вместо чистых данных запрещён`,
    });

export const SlideTypeSchema = z.enum([
  "title",
  "text-image",
  "image-text",
  "hero-photo",
  "three-cards",
  "timeline",
  "chart-stats",
  "closing",
]);

export const AlemContentBlockSchema = z.object({
  badge: cleanTextField(1, 36, "content.badge").optional(),
  heading: cleanTextField(2, 95, "content.heading"),
  body: cleanTextField(12, 340, "content.body"),
});

export const AlemSourceItemSchema = z.object({
  title: cleanTextField(2, 160, "sources.title"),
  organization: cleanTextField(2, 90, "sources.organization").optional(),
  year: cleanTextField(2, 16, "sources.year").optional(),
  url: z.string().url().optional(),
});

export const AlemSlideChartSchema = z.object({
  type: z.enum(["bar", "donut", "progress"]),
  title: cleanTextField(3, 95, "chart.title"),
  unit: z.string().max(12).optional(),
  data: z
    .array(
      z.object({
        label: cleanTextField(1, 32, "chart.data.label"),
        value: z.number().min(0).max(1_000_000),
      })
    )
    .min(2)
    .max(6),
  stats: z
    .array(
      z.object({
        label: cleanTextField(2, 42, "chart.stats.label"),
        value: cleanTextField(1, 24, "chart.stats.value"),
        trend: cleanTextField(1, 32, "chart.stats.trend").optional(),
      })
    )
    .max(3)
    .optional(),
});

/**
 * Строгая схема каждого слайда согласно спецификации ALEM Plus:
 * Обязательные поля:
 * - title
 * - subtitle
 * - slideType
 * - content
 * - imagePrompt
 * - speakerNotes
 * - sources
 */
export const AlemGeneratedSlideSchema = z.object({
  title: cleanTextField(3, 120, "title"),
  subtitle: cleanTextField(5, 220, "subtitle"),
  slideType: SlideTypeSchema,
  badge: cleanTextField(2, 60, "badge").optional(),
  content: z.array(AlemContentBlockSchema).min(1).max(4),
  chart: AlemSlideChartSchema.optional(),
  imagePrompt: cleanTextField(8, 380, "imagePrompt"),
  speakerNotes: cleanTextField(8, 500, "speakerNotes"),
  sources: z.array(AlemSourceItemSchema).min(1).max(3),
});

/**
 * Полный ответ AI-провайдера для генерации презентации
 */
export const AlemPresentationPayloadSchema = z.object({
  presentationTitle: cleanTextField(3, 130, "presentationTitle"),
  detectedContext: cleanTextField(8, 360, "detectedContext"),
  targetAudienceProfile: cleanTextField(3, 200, "targetAudienceProfile"),
  language: z.enum(["ru", "kk", "en"]),
  outlineSummary: z
    .array(cleanTextField(3, 140, "outlineSummary"))
    .min(5)
    .max(20),
  slides: z.array(AlemGeneratedSlideSchema).min(5).max(20),
});

export type AlemGeneratedSlide = z.infer<typeof AlemGeneratedSlideSchema>;
export type AlemPresentationPayload = z.infer<
  typeof AlemPresentationPayloadSchema
>;

export const ImageStyleModeSchema = z.enum([
  "photorealistic",
  "cinematic",
  "futuristic",
  "minimal",
  "illustration",
  "3d",
  "educational",
]);

/**
 * Схема входного запроса на API /api/ai/generate
 */
export const GeneratePresentationRequestSchema = z.object({
  topic: cleanTextField(2, 240, "topic"),
  instructions: z
    .string()
    .max(1500)
    .default("")
    .refine((v) => !containsHtmlMarkup(v), {
      message: "Инструкции не должны содержать HTML",
    }),
  audience: cleanTextField(2, 160, "audience").default("Широкая аудитория"),
  language: z.enum(["ru", "kk", "en"]).default("ru"),
  slideCount: z.number().int().min(5).max(20).default(8),
  styleId: z.string().min(2).max(40).default("futuristic"),
  fontFamily: z
    .enum(["inter", "montserrat", "manrope", "playfair", "jetbrains"])
    .optional(),
  aspectRatio: z.literal("16:9").default("16:9"),
  imageSource: z.enum(["ai", "upload", "none"]).default("ai"),
  imageStyleMode: ImageStyleModeSchema.optional(),
  generateThreeCardImages: z.boolean().optional(),
  customImages: z.array(z.string()).max(20).optional(),
  simulateError: z.boolean().optional(),
});

export type GeneratePresentationRequest = z.infer<
  typeof GeneratePresentationRequestSchema
>;

/**
 * Схема запроса на генерацию / повторную генерацию изображения слайда (/api/ai/images/generate)
 */
export const RegenerateSlideImageRequestSchema = z.object({
  presentationId: z.string().max(120).optional(),
  slideId: z.string().min(1).max(120),
  slide: z.record(z.string(), z.unknown()),
  topic: cleanTextField(2, 240, "topic"),
  language: z.enum(["ru", "kk", "en"]).default("ru"),
  styleId: z.string().min(2).max(40).default("futuristic"),
  imageStyleMode: ImageStyleModeSchema.default("photorealistic"),
  slotIndex: z.number().int().min(0).max(2).optional(),
  customPrompt: z
    .string()
    .max(600)
    .optional()
    .refine((v) => !v || !containsHtmlMarkup(v), {
      message: "Промпт не должен содержать HTML",
    }),
  generateThreeCardImages: z.boolean().optional(),
});

/**
 * Схема загрузки пользовательского / архивного изображения в хранилище (/api/ai/images/upload)
 */
export const UploadSlideImageRequestSchema = z.object({
  presentationId: z.string().max(120).optional(),
  slideId: z.string().max(120).optional(),
  slotIndex: z.number().int().min(0).max(2).default(0),
  dataUrl: z.string().min(30),
  alt: z.string().max(180).default("Загруженное изображение"),
  caption: z.string().max(140).optional(),
});

/**
 * Схема запроса на повторную AI-генерацию отдельного слайда (/api/ai/slides/regenerate)
 */
export const RegenerateSingleSlideRequestSchema = z.object({
  presentationId: z.string().max(120).optional(),
  slideIndex: z.number().int().min(0).max(19).default(0),
  totalSlides: z.number().int().min(1).max(20).default(8),
  currentSlide: z.record(z.string(), z.unknown()),
  topic: cleanTextField(2, 240, "topic"),
  audience: cleanTextField(2, 160, "audience").default("Профессиональная аудитория"),
  language: z.enum(["ru", "kk", "en"]).default("ru"),
  styleId: z.string().min(2).max(40).default("futuristic"),
  imageSource: z.enum(["ai", "upload", "none"]).default("ai"),
  imageStyleMode: ImageStyleModeSchema.optional(),
  preferredLayout: SlideTypeSchema.optional(),
  customInstruction: z
    .string()
    .max(500)
    .optional()
    .refine((v) => !v || !containsHtmlMarkup(v), {
      message: "Инструкция не должна содержать HTML",
    }),
  regenerateImage: z.boolean().default(true),
  simulateError: z.boolean().optional(),
});

export type RegenerateSingleSlideRequest = z.infer<
  typeof RegenerateSingleSlideRequestSchema
>;

/**
 * Извлекает чистый JSON из ответа модели и отклоняет HTML-документы
 */
export function extractAndParseJson(rawOutput: string): unknown {
  // Очищаем возможные служебные блоки рассуждений <think>...</think> у моделей семейства Qwen
  const trimmed = (rawOutput || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
  if (!trimmed) {
    throw new Error("AI_EMPTY_OUTPUT: Модель вернула пустой ответ");
  }

  if (
    /^<!doctype\s+html/i.test(trimmed) ||
    /^<html\b/i.test(trimmed) ||
    (containsHtmlMarkup(trimmed) && !trimmed.includes("{"))
  ) {
    throw new Error(
      "AI_HTML_REJECTED: Модель или шлюз вернули HTML вместо структурированного JSON"
    );
  }

  // Снимаем обёртку ```json ... ``` если модель добавила markdown-блок
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  // Если вокруг JSON есть лишний префикс/постфикс, извлекаем корневой объект { ... }
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error(
      "AI_INVALID_JSON: Ответ модели не содержит валидного JSON-объекта"
    );
  }

  const jsonSubstring = candidate.slice(firstBrace, lastBrace + 1);
  return JSON.parse(jsonSubstring);
}
