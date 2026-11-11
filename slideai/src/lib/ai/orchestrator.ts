import { getAlemSuiteConfig, AlemEndpointConfig } from "@/lib/ai/config";
import { AlemImageProviderConfig } from "@/lib/ai/image-config";
import {
  generateImagesForSlide,
  populatePresentationImages,
} from "@/lib/ai/image-orchestrator";
import { logAiEvent } from "@/lib/ai/logger";
import { callOpenAiCompatibleChat } from "@/lib/ai/openai-compatible-client";
import {
  buildKazakhCompactBatchMessages,
  buildPresentationGenerationMessages,
  buildSingleSlideKazakhVerificationMessages,
  buildSingleSlideRegenerationMessages,
  CompactKazakhSlideInput,
} from "@/lib/ai/prompts";
import {
  AlemGeneratedSlide,
  AlemGeneratedSlideSchema,
  AlemPresentationPayload,
  AlemPresentationPayloadSchema,
  extractAndParseJson,
  GeneratePresentationRequest,
  GeneratePresentationRequestSchema,
  RegenerateSingleSlideRequestSchema,
} from "@/lib/ai/schemas";
import {
  generateSingleSlideVariationMock,
  generateWithMockAlemProvider,
} from "@/lib/ai/mock-provider";
import { normalizeSlide } from "@/lib/presentation-engine";
import {
  CURATED_AI_IMAGES,
  getDefaultImageStyleForTheme,
  getStyleById,
} from "@/lib/styles";
import {
  Presentation,
  PresentationGenerationMeta,
  Slide,
  SlideLayoutType,
} from "@/types/presentation";
import { prisma } from "@/lib/prisma";

/**
 * Реальные статусы выполнения конвейера генерации (без фиктивных процентов).
 */
export const REAL_GENERATION_STAGES = [
  { step: 1, status: "Анализируем тему." },
  { step: 2, status: "Создаём структуру." },
  { step: 3, status: "Генерируем содержание." },
  { step: 4, status: "Проверяем язык." },
  { step: 5, status: "Создаём изображения." },
  { step: 6, status: "Оформляем слайды." },
  { step: 7, status: "Сохраняем результат." },
  { step: 8, status: "Презентация готова." },
] as const;

export type RealStageNumber = (typeof REAL_GENERATION_STAGES)[number]["step"];

export interface RealGenerationStageEvent {
  step: RealStageNumber;
  status: string;
  detail?: string;
}

export interface OrchestratorOptions {
  persistToDb?: boolean;
  forceMock?: boolean;
  configOverrides?: Parameters<typeof getAlemSuiteConfig>[0];
  fetchImpl?: typeof fetch;
  imageConfigOverrides?: Partial<AlemImageProviderConfig>;
  imageFetchImpl?: typeof fetch;
  forceImageDemo?: boolean;
  skipImageGeneration?: boolean;
  onStageChange?: (event: RealGenerationStageEvent) => void;
}

export interface OrchestratorResult {
  presentation: Presentation;
  meta: PresentationGenerationMeta;
}

const VARIED_BODY_LAYOUTS: SlideLayoutType[] = [
  "text-image",
  "three-cards",
  "image-text",
  "timeline",
  "hero-photo",
];

function stripInlineTags(val: unknown): string {
  if (typeof val !== "string") return "";
  return val
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function clampAtWordBoundary(
  raw: unknown,
  minLen: number,
  maxLen: number,
  fallback: string
): string {
  let clean = stripInlineTags(raw);
  if (clean.length < minLen) {
    clean = fallback;
  }
  if (clean.length <= maxLen) {
    return clean;
  }
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace > Math.floor(maxLen * 0.6)) {
    return `${sliced.slice(0, lastSpace).replace(/[.,;:—-]+$/, "")}…`;
  }
  return `${sliced}…`;
}

/**
 * Аккуратная нормализация полей одного слайда перед строгой Zod-валидацией:
 * предотвращает переполнение текстовых блоков на холсте 16:9 и гарантирует чистые строки без HTML.
 */
function normalizeRawSlideBeforeZod(
  rawSlide: unknown,
  idx: number,
  totalSlides: number,
  fallbackTopic: string,
  prevLayout?: SlideLayoutType,
  allowChartStats = false
): Record<string, unknown> {
  const s =
    rawSlide && typeof rawSlide === "object"
      ? (rawSlide as Record<string, unknown>)
      : {};

  let slideType = String(s.slideType || "text-image") as SlideLayoutType;
  const validLayouts: SlideLayoutType[] = [
    "title",
    "text-image",
    "image-text",
    "hero-photo",
    "three-cards",
    "timeline",
    "chart-stats",
    "closing",
  ];
  if (!validLayouts.includes(slideType)) {
    slideType = VARIED_BODY_LAYOUTS[idx % VARIED_BODY_LAYOUTS.length];
  }

  // Первый слайд — титульный, последний — заключительный, внутренние — разнообразные без повторов подряд
  if (idx === 0) {
    slideType = "title";
  } else if (idx === totalSlides - 1 && totalSlides >= 3) {
    slideType = "closing";
  } else {
    if (slideType === "title" || slideType === "closing") {
      slideType = VARIED_BODY_LAYOUTS[(idx - 1) % VARIED_BODY_LAYOUTS.length];
    }
    if (slideType === "chart-stats" && (!allowChartStats || !s.chart)) {
      slideType = VARIED_BODY_LAYOUTS[(idx - 1) % VARIED_BODY_LAYOUTS.length];
    }
    if (prevLayout && slideType === prevLayout) {
      const alt = VARIED_BODY_LAYOUTS.find((l) => l !== prevLayout);
      if (alt) slideType = alt;
    }
  }

  const title = clampAtWordBoundary(
    s.title,
    3,
    115,
    `${fallbackTopic} — раздел ${idx + 1}`
  );
  const subtitle = clampAtWordBoundary(
    s.subtitle,
    5,
    210,
    `Ключевые аспекты и практическое раскрытие темы «${fallbackTopic}»`
  );

  const rawContent = Array.isArray(s.content) ? s.content : [];
  const desiredMinBlocks =
    slideType === "hero-photo"
      ? 1
      : slideType === "title"
        ? 2
        : slideType === "three-cards" || slideType === "closing"
          ? 3
          : 2;

  const content = rawContent.slice(0, 4).map((bRaw, bIdx) => {
    const b =
      bRaw && typeof bRaw === "object"
        ? (bRaw as Record<string, unknown>)
        : {};
    const badgeStr = stripInlineTags(b.badge);
    return {
      ...(badgeStr ? { badge: badgeStr.slice(0, 32) } : { badge: `0${bIdx + 1}` }),
      heading: clampAtWordBoundary(
        b.heading,
        2,
        90,
        `Направление 0${bIdx + 1}`
      ),
      body: clampAtWordBoundary(
        b.body,
        12,
        320,
        `Системный элемент раскрытия темы «${title}» с практическими выводами.`
      ),
    };
  });

  while (content.length < desiredMinBlocks) {
    const bIdx = content.length;
    content.push({
      badge: `0${bIdx + 1}`,
      heading: `Ключевой акцент 0${bIdx + 1}`,
      body: `Практическое раскрытие аспекта «${title}» в рамках общей структуры презентации.`,
    });
  }

  const rawSources = Array.isArray(s.sources) ? s.sources : [];
  const sources = (rawSources.length > 0 ? rawSources.slice(0, 3) : [{}]).map(
    (srcRaw) => {
      const src =
        srcRaw && typeof srcRaw === "object"
          ? (srcRaw as Record<string, unknown>)
          : {};
      const org = stripInlineTags(src.organization).slice(0, 85);
      const yr = stripInlineTags(src.year).slice(0, 14);
      const urlStr = typeof src.url === "string" ? src.url.trim() : "";
      const validUrl = /^https?:\/\/\S+$/i.test(urlStr) ? urlStr : undefined;
      return {
        title: clampAtWordBoundary(
          src.title,
          2,
          150,
          "Методологическая и отраслевая база по теме презентации"
        ),
        ...(org.length >= 2 ? { organization: org } : {}),
        ...(yr.length >= 2 ? { year: yr } : {}),
        ...(validUrl ? { url: validUrl } : {}),
      };
    }
  );

  const badgeClean = stripInlineTags(s.badge).slice(0, 55);

  const out: Record<string, unknown> = {
    title,
    subtitle,
    slideType,
    ...(badgeClean.length >= 2 ? { badge: badgeClean } : {}),
    content,
    imagePrompt: clampAtWordBoundary(
      s.imagePrompt,
      8,
      370,
      `Editorial 16:9 widescreen visual illustrating "${fallbackTopic}" — ${title}, clean lighting, strictly no text, no watermarks`
    ),
    speakerNotes: clampAtWordBoundary(
      s.speakerNotes,
      8,
      485,
      `Раскройте ключевой тезис слайда «${title}» и свяжите его с задачами целевой аудитории.`
    ),
    sources,
  };

  if (slideType === "chart-stats" && s.chart && typeof s.chart === "object") {
    out.chart = s.chart;
  }

  return out;
}

/**
 * Приводит сырой JSON ответа модели к точному количеству слайдов и безопасным границам длины полей
 * перед финальной проверкой через AlemPresentationPayloadSchema.
 */
function normalizeRawPayloadBeforeZod(
  rawPayload: unknown,
  req: GeneratePresentationRequest
): unknown {
  if (!rawPayload || typeof rawPayload !== "object") {
    return rawPayload;
  }
  const obj = rawPayload as Record<string, unknown>;
  const hasExplicitNumbers = /\d+\s*(%|млн|млрд|тыс|₸|\$|€|год|жыл)/i.test(
    req.instructions || ""
  );

  const rawSlides = Array.isArray(obj.slides) ? [...obj.slides] : [];
  if (rawSlides.length === 0) {
    return rawPayload;
  }

  // Выравниваем точное количество слайдов под запрос пользователя (5..20)
  while (rawSlides.length < req.slideCount) {
    const donor = rawSlides[Math.max(0, rawSlides.length - 2)] || rawSlides[0];
    rawSlides.splice(Math.max(1, rawSlides.length - 1), 0, {
      ...(typeof donor === "object" && donor ? (donor as object) : {}),
      slideType: VARIED_BODY_LAYOUTS[rawSlides.length % VARIED_BODY_LAYOUTS.length],
    });
  }
  const trimmedSlides = rawSlides.slice(0, req.slideCount);

  const normalizedSlides: Record<string, unknown>[] = [];
  let prevLayout: SlideLayoutType | undefined;
  for (let i = 0; i < trimmedSlides.length; i++) {
    const norm = normalizeRawSlideBeforeZod(
      trimmedSlides[i],
      i,
      req.slideCount,
      req.topic,
      prevLayout,
      hasExplicitNumbers
    );
    prevLayout = norm.slideType as SlideLayoutType;
    normalizedSlides.push(norm);
  }

  const rawOutline = Array.isArray(obj.outlineSummary)
    ? obj.outlineSummary
    : [];
  const outlineSummary = normalizedSlides.map((sl, i) =>
    clampAtWordBoundary(
      rawOutline[i] ?? sl.title,
      3,
      135,
      String(sl.title || `Слайд ${i + 1}`)
    )
  );

  return {
    presentationTitle: clampAtWordBoundary(
      obj.presentationTitle,
      3,
      125,
      req.topic
    ),
    detectedContext: clampAtWordBoundary(
      obj.detectedContext,
      8,
      350,
      `Аналитическая презентация по теме «${req.topic}»`
    ),
    targetAudienceProfile: clampAtWordBoundary(
      obj.targetAudienceProfile,
      3,
      190,
      req.audience
    ),
    language: req.language,
    outlineSummary,
    slides: normalizedSlides,
  };
}

/**
 * Запрашивает генерацию у Модели №1 — Qwen 3.8 (ALEM Plus) и валидирует JSON через Zod
 */
async function invokeAndValidateQwenModel(params: {
  endpoint: AlemEndpointConfig;
  request: GeneratePresentationRequest;
  fetchImpl?: typeof fetch;
}): Promise<AlemPresentationPayload> {
  const messages = buildPresentationGenerationMessages(params.request);
  const maxTokens = params.request.slideCount > 12 ? 8192 : 6144;

  const { content } = await callOpenAiCompatibleChat({
    endpoint: params.endpoint,
    messages,
    temperature: 0.35,
    maxTokens,
    preferJsonMode: true,
    fetchImpl: params.fetchImpl,
  });

  const parsedRaw = extractAndParseJson(content);
  const normalized = normalizeRawPayloadBeforeZod(parsedRaw, params.request);
  return AlemPresentationPayloadSchema.parse(normalized);
}

/**
 * Дополнительная лингвистическая проверка и адаптация казахского текста через Модель №3 — AlemLLM.
 * Вызывается СТРОГО при language === "kk".
 * Отправляет только компактные казахские текстовые поля пакетами по 2 слайда (до 2 пакетов параллельно),
 * исключая служебные английские imagePrompt и метаданные, чтобы гарантировать быстрый отклик без обрезки JSON.
 */
async function runKazakhRefinementWithAlemLlm(params: {
  endpoint: AlemEndpointConfig;
  draft: AlemPresentationPayload;
  request: GeneratePresentationRequest;
  fetchImpl?: typeof fetch;
}): Promise<{ payload: AlemPresentationPayload; reviewed: boolean }> {
  if (!params.endpoint.isConfigured) {
    logAiEvent("info", "kazakh_refinement_skipped_not_configured", {
      reason: "ALEM_LLM_API_KEY или ALEM_LLM_MODEL не заданы",
    });
    return { payload: params.draft, reviewed: false };
  }

  try {
    logAiEvent("info", "kazakh_refinement_start", {
      role: params.endpoint.role,
      modelId: params.endpoint.modelId,
      slideCount: params.draft.slides.length,
    });

    const BATCH_SIZE = 3;
    const batches: Array<{ startIdx: number; items: CompactKazakhSlideInput[] }> = [];

    for (let offset = 0; offset < params.draft.slides.length; offset += BATCH_SIZE) {
      const slice = params.draft.slides.slice(offset, offset + BATCH_SIZE);
      batches.push({
        startIdx: offset,
        items: slice.map((sl, localIdx) => ({
          i: offset + localIdx,
          title: sl.title,
          subtitle: sl.subtitle,
          blocks: sl.content.map((c) => ({ h: c.heading, b: c.body })),
        })),
      });
    }

    const updatedSlides: AlemGeneratedSlide[] = [...params.draft.slides];
    let refinedPresentationTitle = params.draft.presentationTitle;
    let successfulBatches = 0;

    // Последовательная быстрая проверка компактных пакетов без наложения очереди на GPU AlemLLM
    const fastAlemEndpoint: AlemEndpointConfig = {
      ...params.endpoint,
      timeoutMs: Math.min(params.endpoint.timeoutMs, 35_000),
      maxRetries: 0,
    };

    for (const batch of batches) {
      try {
        const messages = buildKazakhCompactBatchMessages({
          slides: batch.items,
          presentationTitle:
            batch.startIdx === 0 ? params.draft.presentationTitle : undefined,
        });

        const { content } = await callOpenAiCompatibleChat({
          endpoint: fastAlemEndpoint,
          messages,
          temperature: 0.2,
          maxTokens: 1600,
          preferJsonMode: true,
          fetchImpl: params.fetchImpl,
        });

        const parsed = extractAndParseJson(content) as Record<string, unknown>;
        if (batch.startIdx === 0 && typeof parsed.presentationTitle === "string") {
          refinedPresentationTitle = clampAtWordBoundary(
            parsed.presentationTitle,
            3,
            125,
            refinedPresentationTitle
          );
        }

        const outSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
        for (let j = 0; j < batch.items.length; j++) {
          const globalIdx = batch.startIdx + j;
          const orig = params.draft.slides[globalIdx];
          const cand = (
            outSlides.find(
              (x) =>
                x &&
                typeof x === "object" &&
                Number((x as Record<string, unknown>).i) === globalIdx
            ) || outSlides[j]
          ) as Record<string, unknown> | undefined;

          if (!cand || typeof cand !== "object") continue;

          const candBlocks = Array.isArray(cand.blocks) ? cand.blocks : [];
          const mergedContent = orig.content.map((origBlock, bIdx) => {
            const cb =
              candBlocks[bIdx] && typeof candBlocks[bIdx] === "object"
                ? (candBlocks[bIdx] as Record<string, unknown>)
                : {};
            return {
              ...(origBlock.badge ? { badge: origBlock.badge } : {}),
              heading: clampAtWordBoundary(
                cb.h,
                2,
                90,
                origBlock.heading
              ),
              body: clampAtWordBoundary(
                cb.b,
                12,
                320,
                origBlock.body
              ),
            };
          });

          updatedSlides[globalIdx] = AlemGeneratedSlideSchema.parse({
            ...orig,
            title: clampAtWordBoundary(cand.title, 3, 115, orig.title),
            subtitle: clampAtWordBoundary(cand.subtitle, 5, 210, orig.subtitle),
            content: mergedContent,
          });
        }

        successfulBatches++;
      } catch (batchErr) {
        logAiEvent("warn", "kazakh_refinement_single_batch_warning", {
          startIdx: batch.startIdx,
          error: batchErr,
        });
      }
    }

    if (successfulBatches === 0) {
      return { payload: params.draft, reviewed: false };
    }

    const assembled: AlemPresentationPayload = AlemPresentationPayloadSchema.parse({
      ...params.draft,
      presentationTitle: refinedPresentationTitle,
      outlineSummary: updatedSlides.map((sl, i) =>
        clampAtWordBoundary(sl.title, 3, 135, params.draft.outlineSummary[i] || `Слайд ${i + 1}`)
      ),
      slides: updatedSlides,
    });

    logAiEvent("info", "kazakh_refinement_success", {
      role: params.endpoint.role,
      slideCount: assembled.slides.length,
      successfulBatches,
      totalBatches: batches.length,
    });

    return { payload: assembled, reviewed: true };
  } catch (err) {
    // Безопасный откат к проверенному черновику Qwen 3.8 при сбое дополнительной вычитки
    logAiEvent("warn", "kazakh_refinement_failed_retaining_draft", {
      error: err,
    });
    return { payload: params.draft, reviewed: false };
  }
}

/**
 * Преобразует проверенный через Zod JSON-ответ в единую модель слайдов SlideAI (16:9).
 */
export function mapValidatedPayloadToPresentation(params: {
  payload: AlemPresentationPayload;
  request: GeneratePresentationRequest;
  meta: PresentationGenerationMeta;
}): Presentation {
  const { payload, request, meta } = params;
  const theme = getStyleById(request.styleId);
  const fontFamily = request.fontFamily || theme.defaultFont;
  const imageStyleMode =
    request.imageStyleMode || getDefaultImageStyleForTheme(theme.id);
  const isDemo = meta.mode === "demo";

  const slides: Slide[] = payload.slides.map((item, idx) => {
    const order = idx + 1;

    const slideLayout =
      request.imageSource === "none" && item.slideType === "hero-photo"
        ? "three-cards"
        : item.slideType;

    let images: Slide["images"] = [];
    if (slideLayout === "chart-stats" || slideLayout === "timeline") {
      // Диаграммы создаются программно, а не растровым изображением
      images = [];
    } else if (request.imageSource === "upload" && request.customImages?.length) {
      if (slideLayout === "three-cards") {
        const cardCount = Math.min(3, Math.max(1, item.content.length));
        images = Array.from({ length: cardCount }, (_, slotIdx) => {
          const customUrl =
            request.customImages![
              (idx + slotIdx) % request.customImages!.length
            ];
          return {
            id: `img-user-${order}-${slotIdx}`,
            url: customUrl,
            alt: item.content[slotIdx]?.heading || item.title,
            caption: "Загружено пользователем",
            fit: "cover" as const,
            slotIndex: slotIdx,
            provider: "upload" as const,
            isDemo: false,
          };
        });
      } else {
        const customUrl = request.customImages[idx % request.customImages.length];
        images = [
          {
            id: `img-user-${order}`,
            url: customUrl,
            alt: item.title,
            caption: "Загружено пользователем",
            fit: "cover",
            slotIndex: 0,
            provider: "upload",
            isDemo: false,
          },
        ];
      }
    } else if (request.imageSource !== "none") {
      const placeholder = CURATED_AI_IMAGES[idx % CURATED_AI_IMAGES.length];
      images = [
        {
          id: `img-placeholder-${order}`,
          url: placeholder.url,
          alt: item.title,
          caption: isDemo
            ? `Демо-иллюстрация • Промпт готов`
            : placeholder.label,
          fit: "cover",
          slotIndex: 0,
          isDemo,
        },
      ];
    }

    return {
      id: `slide-${Date.now()}-${order}`,
      order,
      layout: slideLayout,
      badge:
        item.badge ||
        (isDemo ? `ДЕМО • СЛАЙД ${order}` : `СЛАЙД ${order}`),
      title: item.title,
      subtitle: item.subtitle,
      textBlocks: item.content.map((block, bIdx) => ({
        id: `tb-${order}-${bIdx + 1}`,
        badge: block.badge || `0${bIdx + 1}`,
        heading: block.heading,
        content: block.body,
      })),
      images,
      imagePrompt: item.imagePrompt,
      imageStatus:
        slideLayout === "chart-stats" ? "skipped-chart" : undefined,
      charts: item.chart
        ? [
            {
              id: `chart-${order}`,
              type: item.chart.type,
              title: item.chart.title,
              unit: item.chart.unit,
              data: item.chart.data,
              stats: item.chart.stats,
            },
          ]
        : [],
      style: slideLayout === "hero-photo" ? { overlayOpacity: 0.62 } : {},
      sources: item.sources.map((src, sIdx) => ({
        id: `src-${order}-${sIdx + 1}`,
        title: src.title,
        organization: src.organization,
        year: src.year,
        url: src.url,
      })),
      speakerNotes: item.speakerNotes,
    };
  });

  const now = new Date().toISOString();
  const titleWithDemoTag =
    isDemo && !/\(демо\)|\(demo\)/i.test(payload.presentationTitle)
      ? `${payload.presentationTitle} (Демо)`
      : payload.presentationTitle;

  return {
    id: `pres-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: titleWithDemoTag,
    topic: request.topic,
    instructions: request.instructions,
    audience: request.audience,
    language: payload.language,
    styleId: theme.id,
    fontFamily,
    aspectRatio: "16:9",
    imageSource: request.imageSource,
    imageStyleMode,
    slideCount: slides.length,
    slides,
    isDemo,
    category: isDemo
      ? `Демо • ${theme.name}`
      : `ALEM Plus • ${theme.name}`,
    generationMeta: meta,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Главный серверный оркестратор генерации презентаций через три модели ALEM Plus:
 * - Модель №1: Qwen 3.8 (анализ темы, структура, содержание, промпты сцен, заметки спикера)
 * - Модель №3: AlemLLM (лингвистическая проверка и адаптация казахского языка при language === "kk")
 * - Модель №2: Text-to-Image (тематические изображения 16:9 для слайдов)
 * - Явный демонстрационный режим («Демо»), если API-ключи отсутствуют
 */
export async function generatePresentationViaAlem(
  rawInput: unknown,
  options: OrchestratorOptions = {}
): Promise<OrchestratorResult> {
  const startedAt = Date.now();
  const persistToDb = options.persistToDb ?? true;
  const emitStage = (
    step: RealStageNumber,
    detail?: string
  ) => {
    const def = REAL_GENERATION_STAGES.find((s) => s.step === step)!;
    options.onStageChange?.({
      step,
      status: def.status,
      detail,
    });
  };

  // Этап 1: Анализируем тему.
  emitStage(1);
  const request = GeneratePresentationRequestSchema.parse(rawInput);

  if (request.simulateError) {
    logAiEvent("warn", "simulated_error_requested", { topic: request.topic });
    throw new Error(
      "Тестовая ошибка конвейера генерации (проверка кнопки «Повторить попытку»)."
    );
  }

  const suite = getAlemSuiteConfig(options.configOverrides);

  let validatedPayload: AlemPresentationPayload;
  let mode: "alem-live" | "demo" = "alem-live";
  let primaryProvider: PresentationGenerationMeta["primaryProvider"] = "qwen";
  let kazakhReviewed = false;

  // Этап 2: Создаём структуру.
  emitStage(2, `${request.slideCount} слайдов • 16:9`);

  // Этап 3: Генерируем содержание.
  emitStage(
    3,
    options.forceMock || !suite.hasAnyGenerationModel
      ? "Демонстрационный режим"
      : `Qwen 3.8 (${suite.qwen.modelId})`
  );

  if (options.forceMock || !suite.hasAnyGenerationModel) {
    mode = "demo";
    primaryProvider = "mock-demo";

    logAiEvent("info", "demo_mode_activated", {
      reason: options.forceMock
        ? "forceMock_enabled"
        : "missing_alem_api_keys_or_model_ids",
      language: request.language,
      slideCount: request.slideCount,
    });

    const rawMock = await generateWithMockAlemProvider(request);
    const normalizedMock = normalizeRawPayloadBeforeZod(rawMock, request);
    validatedPayload = AlemPresentationPayloadSchema.parse(normalizedMock);

    // Этап 4: Проверяем язык.
    emitStage(4, "Проверка схемы и языка (Демо)");
  } else {
    validatedPayload = await invokeAndValidateQwenModel({
      endpoint: suite.qwen,
      request,
      fetchImpl: options.fetchImpl,
    });
    primaryProvider = "qwen";

    // Этап 4: Проверяем язык (для kk вызывается Модель №3 — AlemLLM, для ru/en — валидация Qwen 3.8)
    emitStage(
      4,
      request.language === "kk" && suite.alemLlm.isConfigured
        ? `AlemLLM (${suite.alemLlm.modelId})`
        : `Валидация языка (${request.language.toUpperCase()})`
    );

    if (request.language === "kk") {
      const refinement = await runKazakhRefinementWithAlemLlm({
        endpoint: suite.alemLlm,
        draft: validatedPayload,
        request,
        fetchImpl: options.fetchImpl,
      });
      validatedPayload = refinement.payload;
      kazakhReviewed = refinement.reviewed;
    }
  }

  const baseMeta: PresentationGenerationMeta = {
    mode,
    primaryProvider,
    kazakhReviewedByAlemLlm: kazakhReviewed,
    fallbackUsed: false,
    detectedContext: validatedPayload.detectedContext,
    targetAudienceProfile: validatedPayload.targetAudienceProfile,
    outlineSummary: validatedPayload.outlineSummary,
    generatedAt: new Date().toISOString(),
  };

  let presentation = mapValidatedPayloadToPresentation({
    payload: validatedPayload,
    request,
    meta: baseMeta,
  });

  // Этап 5: Создаём изображения (Модель №2 — ALEM Plus Text-to-Image)
  const resolvedImageStyleMode =
    request.imageStyleMode ||
    getDefaultImageStyleForTheme(presentation.styleId);

  let imageMode: PresentationGenerationMeta["imageMode"] =
    request.imageSource === "none"
      ? "none"
      : request.imageSource === "upload"
        ? "upload"
        : "demo";
  let imagesGeneratedCount = 0;
  let historicalGuardsTriggered = 0;
  let programmaticChartsKept = presentation.slides.filter(
    (s) => s.layout === "chart-stats"
  ).length;

  emitStage(
    5,
    request.imageSource === "none"
      ? "Режим без изображений"
      : request.imageSource === "upload"
        ? "Обработка загруженных изображений"
        : `Text-to-Image (${resolvedImageStyleMode})`
  );

  if (!options.skipImageGeneration) {
    const imagePipelineResult = await populatePresentationImages({
      presentation,
      imageStyleMode: resolvedImageStyleMode,
      generateThreeCardImages: request.generateThreeCardImages ?? true,
      configOverrides: options.imageConfigOverrides,
      fetchImpl: options.imageFetchImpl,
      forceDemo: options.forceImageDemo,
      onSlideImageProgress: (done, total) => {
        emitStage(5, `Обработано слайдов: ${done} из ${total}`);
      },
    });

    presentation = imagePipelineResult.presentation;
    imageMode = imagePipelineResult.imageMode;
    imagesGeneratedCount = imagePipelineResult.imagesGeneratedCount;
    historicalGuardsTriggered = imagePipelineResult.historicalGuardsTriggered;
    programmaticChartsKept = imagePipelineResult.programmaticChartsKept;
  }

  // Этап 6: Оформляем слайды.
  emitStage(6, `Тема: ${presentation.styleId} • 16:9`);

  const durationMs = Date.now() - startedAt;

  const meta: PresentationGenerationMeta = {
    ...baseMeta,
    imageMode,
    imageStyleMode: resolvedImageStyleMode,
    imagesGeneratedCount,
    historicalGuardsTriggered,
    programmaticChartsKept,
    durationMs,
  };

  presentation = {
    ...presentation,
    imageStyleMode: resolvedImageStyleMode,
    generationMeta: meta,
  };

  // Этап 7: Сохраняем результат.
  emitStage(7);

  if (persistToDb) {
    await prisma.presentation.upsert({
      where: { id: presentation.id },
      update: {
        title: presentation.title,
        topic: presentation.topic,
        instructions: presentation.instructions,
        audience: presentation.audience,
        language: presentation.language,
        slideCount: presentation.slides.length,
        styleId: presentation.styleId,
        fontFamily: presentation.fontFamily,
        aspectRatio: "16:9",
        imageSource: presentation.imageSource,
        imageStyleMode: presentation.imageStyleMode || "photorealistic",
        isDemo: Boolean(presentation.isDemo),
        generationMetaJson: JSON.stringify(meta),
        slidesJson: JSON.stringify(presentation.slides),
      },
      create: {
        id: presentation.id,
        title: presentation.title,
        topic: presentation.topic,
        instructions: presentation.instructions,
        audience: presentation.audience,
        language: presentation.language,
        slideCount: presentation.slides.length,
        styleId: presentation.styleId,
        fontFamily: presentation.fontFamily,
        aspectRatio: "16:9",
        imageSource: presentation.imageSource,
        imageStyleMode: presentation.imageStyleMode || "photorealistic",
        isDemo: Boolean(presentation.isDemo),
        generationMetaJson: JSON.stringify(meta),
        slidesJson: JSON.stringify(presentation.slides),
      },
    });

    logAiEvent("info", "presentation_saved_to_db", {
      presentationId: presentation.id,
      mode,
      primaryProvider,
      kazakhReviewed,
      imageMode,
      imageStyleMode: resolvedImageStyleMode,
      imagesGeneratedCount,
      historicalGuardsTriggered,
      programmaticChartsKept,
      slideCount: presentation.slides.length,
      durationMs,
    });
  }

  // Этап 8: Презентация готова.
  emitStage(8);

  return { presentation, meta };
}

/**
 * Серверная повторная генерация ОДНОГО отдельного слайда (текст + структура + опционально 16:9 изображение)
 * через конвейер ALEM Plus (Qwen 3.8 -> AlemLLM для kk -> Text-to-Image -> Zod -> SQLite).
 */
export async function regenerateSingleSlideViaAlem(
  rawInput: unknown,
  options: OrchestratorOptions = {}
): Promise<{
  slide: Slide;
  mode: "alem-live" | "demo";
  provider: "qwen" | "mock-demo";
  kazakhReviewed: boolean;
}> {
  const req = RegenerateSingleSlideRequestSchema.parse(rawInput);

  if (req.simulateError) {
    throw new Error("Тестовая ошибка повторной генерации отдельного слайда.");
  }

  const existingSlide = normalizeSlide(req.currentSlide, req.slideIndex);
  const targetLayout: SlideLayoutType =
    req.preferredLayout || existingSlide.layout || "text-image";

  const suite = getAlemSuiteConfig(options.configOverrides);

  let validatedSlide: AlemGeneratedSlide;
  let mode: "alem-live" | "demo" = "alem-live";
  let provider: "qwen" | "mock-demo" = "qwen";
  let kazakhReviewed = false;

  if (options.forceMock || !suite.hasAnyGenerationModel) {
    mode = "demo";
    provider = "mock-demo";
    const mockRaw = await generateSingleSlideVariationMock({
      req,
      targetLayout,
      previousTitle: existingSlide.title,
    });
    const normMock = normalizeRawSlideBeforeZod(
      mockRaw,
      req.slideIndex,
      req.totalSlides,
      req.topic,
      undefined,
      targetLayout === "chart-stats"
    );
    validatedSlide = AlemGeneratedSlideSchema.parse({
      ...normMock,
      slideType: targetLayout,
    });
  } else {
    const messages = buildSingleSlideRegenerationMessages({
      req,
      previousTitle: existingSlide.title,
      targetLayout,
    });
    const { content } = await callOpenAiCompatibleChat({
      endpoint: suite.qwen,
      messages,
      temperature: 0.45,
      maxTokens: 2048,
      preferJsonMode: true,
      fetchImpl: options.fetchImpl,
    });

    const parsedRaw = extractAndParseJson(content);
    const normSlide = normalizeRawSlideBeforeZod(
      parsedRaw,
      req.slideIndex,
      req.totalSlides,
      req.topic,
      undefined,
      targetLayout === "chart-stats"
    );
    validatedSlide = AlemGeneratedSlideSchema.parse({
      ...normSlide,
      slideType: targetLayout,
    });
    provider = "qwen";

    if (req.language === "kk" && suite.alemLlm.isConfigured) {
      try {
        const kkMessages = buildSingleSlideKazakhVerificationMessages(validatedSlide);
        const { content: kkContent } = await callOpenAiCompatibleChat({
          endpoint: suite.alemLlm,
          messages: kkMessages,
          temperature: 0.2,
          maxTokens: 1600,
          preferJsonMode: true,
          fetchImpl: options.fetchImpl,
        });
        const kkRaw = extractAndParseJson(kkContent) as Record<string, unknown>;
        const kkBlocks = Array.isArray(kkRaw.blocks) ? kkRaw.blocks : [];
        const mergedContent = validatedSlide.content.map((origBlock, bIdx) => {
          const cb =
            kkBlocks[bIdx] && typeof kkBlocks[bIdx] === "object"
              ? (kkBlocks[bIdx] as Record<string, unknown>)
              : {};
          return {
            ...(origBlock.badge ? { badge: origBlock.badge } : {}),
            heading: clampAtWordBoundary(cb.h, 2, 90, origBlock.heading),
            body: clampAtWordBoundary(cb.b, 12, 320, origBlock.body),
          };
        });

        validatedSlide = AlemGeneratedSlideSchema.parse({
          ...validatedSlide,
          title: clampAtWordBoundary(kkRaw.title, 3, 115, validatedSlide.title),
          subtitle: clampAtWordBoundary(
            kkRaw.subtitle,
            5,
            210,
            validatedSlide.subtitle
          ),
          content: mergedContent,
          speakerNotes: clampAtWordBoundary(
            kkRaw.notes,
            8,
            485,
            validatedSlide.speakerNotes
          ),
        });
        kazakhReviewed = true;
      } catch (kkErr) {
        logAiEvent("warn", "single_slide_kazakh_refinement_failed", {
          error: kkErr,
        });
      }
    }
  }

  const resolvedLayout: SlideLayoutType =
    req.imageSource === "none" && validatedSlide.slideType === "hero-photo"
      ? "three-cards"
      : validatedSlide.slideType;

  let rebuiltSlide: Slide = {
    ...existingSlide,
    order: req.slideIndex + 1,
    layout: resolvedLayout,
    badge:
      validatedSlide.badge ||
      existingSlide.badge ||
      `СЛАЙД ${req.slideIndex + 1}`,
    title: validatedSlide.title,
    subtitle: validatedSlide.subtitle,
    textBlocks: validatedSlide.content.map((b, idx) => ({
      id: `tb-regen-${Date.now()}-${idx + 1}`,
      badge: b.badge || `0${idx + 1}`,
      heading: b.heading,
      content: b.body,
    })),
    imagePrompt: validatedSlide.imagePrompt,
    speakerNotes: validatedSlide.speakerNotes,
    sources: validatedSlide.sources.map((src, sIdx) => ({
      id: `src-regen-${Date.now()}-${sIdx + 1}`,
      title: src.title,
      organization: src.organization,
      year: src.year,
      url: src.url,
    })),
    charts: validatedSlide.chart
      ? [
          {
            id: `chart-regen-${Date.now()}`,
            type: validatedSlide.chart.type,
            title: validatedSlide.chart.title,
            unit: validatedSlide.chart.unit,
            data: validatedSlide.chart.data,
            stats: validatedSlide.chart.stats,
          },
        ]
      : resolvedLayout === "chart-stats"
        ? existingSlide.charts
        : [],
    images:
      req.imageSource === "none" ||
      resolvedLayout === "chart-stats" ||
      resolvedLayout === "timeline"
        ? []
        : existingSlide.images,
  };

  if (
    req.regenerateImage &&
    req.imageSource === "ai" &&
    resolvedLayout !== "chart-stats" &&
    resolvedLayout !== "timeline" &&
    !options.skipImageGeneration
  ) {
    try {
      const imgRes = await generateImagesForSlide({
        slide: rebuiltSlide,
        presentationId: req.presentationId,
        presentationTopic: req.topic,
        language: req.language,
        styleId: req.styleId,
        imageStyleMode:
          req.imageStyleMode || getDefaultImageStyleForTheme(req.styleId),
        generateThreeCardImages: true,
        seedNonce: `regen-${Date.now()}`,
        configOverrides: options.imageConfigOverrides,
        fetchImpl: options.imageFetchImpl,
        forceDemo: options.forceImageDemo,
      });
      rebuiltSlide = imgRes.slide;
    } catch (imgErr) {
      logAiEvent("warn", "single_slide_image_regen_failed", { error: imgErr });
      rebuiltSlide = {
        ...rebuiltSlide,
        images: [],
        imageStatus: "error",
      };
    }
  }

  // Автоматически обновляем запись в SQLite, если презентация уже сохранена в БД
  if ((options.persistToDb ?? true) && req.presentationId) {
    try {
      const existingRow = await prisma.presentation.findUnique({
        where: { id: req.presentationId },
      });
      if (existingRow) {
        const parsedSlides = JSON.parse(existingRow.slidesJson) as Slide[];
        if (Array.isArray(parsedSlides)) {
          const nextSlides = parsedSlides.map((s, idx) =>
            s.id === rebuiltSlide.id || idx === req.slideIndex
              ? { ...rebuiltSlide, order: idx + 1 }
              : s
          );
          await prisma.presentation.update({
            where: { id: req.presentationId },
            data: {
              slidesJson: JSON.stringify(nextSlides),
              slideCount: nextSlides.length,
            },
          });
        }
      }
    } catch (dbErr) {
      logAiEvent("warn", "single_slide_db_persist_skipped", { error: dbErr });
    }
  }

  return {
    slide: rebuiltSlide,
    mode,
    provider,
    kazakhReviewed,
  };
}
