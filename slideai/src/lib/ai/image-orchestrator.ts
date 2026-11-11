import {
  AlemImageProviderConfig,
  getAlemImageProviderConfig,
} from "@/lib/ai/image-config";
import { analyzeSlideImagePlan } from "@/lib/ai/image-prompt-builder";
import { generateRawImageViaProvider } from "@/lib/ai/image-provider";
import {
  detectRealPersonSlideIntent,
  fetchOfficialWikimediaPhotoForSlide,
} from "@/lib/ai/wikimedia-image-search";
import {
  parseDataUrlToBuffer,
  saveImageAssetToStorage,
} from "@/lib/ai/image-storage";
import { logAiEvent } from "@/lib/ai/logger";
import {
  getDefaultImageStyleForTheme,
  getImageStyleConfig,
} from "@/lib/styles";
import {
  ImageStyleMode,
  Presentation,
  PresentationLanguage,
  Slide,
  SlideImage,
} from "@/types/presentation";

export interface SlideImageOrchestrationResult {
  slide: Slide;
  generatedCount: number;
  isDemoImages: boolean;
  action:
    | "generated"
    | "skipped-programmatic-chart"
    | "skipped-typographic-layout"
    | "historical-guard"
    | "quota-capped";
}

function buildLocalizedDemoCaption(
  lang: PresentationLanguage,
  styleMode: ImageStyleMode
): string {
  const modeInfo = getImageStyleConfig(styleMode);
  if (lang === "kk") {
    return `Демо-кескін • ${modeInfo.name}`;
  }
  if (lang === "en") {
    return `Demo Visual • ${modeInfo.name}`;
  }
  return `Демо-изображение • ${modeInfo.labelRu}`;
}

/**
 * Выполняет все 7 шагов генерации тематических изображений для одного слайда
 * (или одного конкретного слота/карточки при повторной генерации в редакторе).
 */
export async function generateImagesForSlide(params: {
  slide: Slide;
  presentationId?: string;
  presentationTopic: string;
  language: PresentationLanguage;
  styleId?: string;
  imageStyleMode?: ImageStyleMode;
  generateThreeCardImages?: boolean;
  targetSlotIndex?: number;
  customPromptOverride?: string;
  forceArtisticOverride?: boolean;
  seedNonce?: string;
  preferWebPhotos?: boolean;
  usedWikimediaUrls?: Set<string>;
  allowRealPersonPhotoOnSlide?: boolean;
  configOverrides?: Partial<AlemImageProviderConfig>;
  fetchImpl?: typeof fetch;
  forceDemo?: boolean;
}): Promise<SlideImageOrchestrationResult> {
  const styleMode =
    params.imageStyleMode || getDefaultImageStyleForTheme(params.styleId);

  const plan = analyzeSlideImagePlan({
    slide: params.slide,
    presentationTopic: params.presentationTopic,
    language: params.language,
    styleId: params.styleId,
    imageStyleMode: styleMode,
    generateThreeCardImages: params.generateThreeCardImages,
    targetSlotIndex: params.targetSlotIndex,
    customPromptOverride: params.customPromptOverride,
    forceArtisticOverride: params.forceArtisticOverride,
  });

  if (plan.action === "skip-programmatic-chart") {
    return {
      slide: {
        ...params.slide,
        images: [],
        imageStatus: "skipped-chart",
        historicalGuardReason: undefined,
      },
      generatedCount: 0,
      isDemoImages: false,
      action: "skipped-programmatic-chart",
    };
  }

  if (plan.action === "require-authentic-upload") {
    logAiEvent("info", "historical_documentary_guard_triggered", {
      slideId: params.slide.id,
      slideTitle: params.slide.title,
    });
    return {
      slide: {
        ...params.slide,
        images: [],
        imageStatus: "historical-guard",
        historicalGuardReason: plan.reason,
      },
      generatedCount: 0,
      isDemoImages: false,
      action: "historical-guard",
    };
  }

  if (plan.action === "skip-typographic-layout") {
    return {
      slide: {
        ...params.slide,
        images: [],
        imagePrompt: plan.preparedPrompt,
        imageStatus: "none",
        historicalGuardReason: undefined,
      },
      generatedCount: 0,
      isDemoImages: false,
      action: "skipped-typographic-layout",
    };
  }

  // Генерируем и сохраняем каждое запланированное изображение (1 для обычного слайда, до 3 для three-cards)
  const generatedMap = new Map<number, SlideImage>();
  let anyDemo = false;

  const realPersonIntent = detectRealPersonSlideIntent({
    presentationTopic: params.presentationTopic,
    slideOrder: params.slide.order,
    slideLayout: params.slide.layout,
    slideTitle: params.slide.title,
    slideSubtitle: params.slide.subtitle,
    imagePrompt: params.customPromptOverride || params.slide.imagePrompt,
    preferWebPhotos: params.preferWebPhotos,
  });

  const canUseWikimediaForThisSlide =
    !params.forceDemo &&
    !params.customPromptOverride &&
    params.allowRealPersonPhotoOnSlide !== false &&
    realPersonIntent.shouldFetchRealPersonPhoto &&
    realPersonIntent.searchQueries.length > 0;

  for (const slot of plan.slots) {
    if (canUseWikimediaForThisSlide && slot.slotIndex === 0) {
      const wikiPhoto = await fetchOfficialWikimediaPhotoForSlide({
        searchQueries: realPersonIntent.searchQueries,
        usedUrls: params.usedWikimediaUrls,
        slideOrder: params.slide.order,
        fetchImpl: params.fetchImpl,
      });

      if (wikiPhoto) {
        const wikiCaption =
          params.language === "kk"
            ? `${realPersonIntent.personQuery || params.slide.title} • Ресми фото`
            : params.language === "en"
            ? `${realPersonIntent.personQuery || params.slide.title} • Official Photo`
            : `${realPersonIntent.personQuery || params.slide.title} • Официальное фото`;

        const savedWikiImage = await saveImageAssetToStorage({
          bytes: wikiPhoto.bytes,
          mimeType: wikiPhoto.mimeType,
          presentationId: params.presentationId,
          slideId: params.slide.id,
          slotIndex: slot.slotIndex,
          alt: params.slide.title,
          caption: wikiCaption.slice(0, 65),
          prompt: slot.prompt,
          negativePrompt: slot.negativePrompt,
          styleMode: plan.styleMode,
          provider: "upload",
          isDemo: false,
        });

        generatedMap.set(slot.slotIndex, savedWikiImage);
        continue;
      }
    }

    // Если тема о реальном человеке, но этот слайд генерируется через ИИ (для разнообразия визуала),
    // исключаем описание лиц людей из промпта, чтобы ИИ генерировал красивые тематические объекты/сцену без чужого лица!
    const effectiveAiPrompt = realPersonIntent.personQuery
      ? slot.prompt
          .replace(
            /\b(close-up profile of a|portrait of a|silhouette of a|a charismatic young|a young man|young Kazakh male|singer|vocalist|man|woman|person|wearing headphones|standing on a cliff|holding a microphone|mouth open|eyes closed|his hair)\b/gi,
            ""
          )
          .replace(
            /Widescreen 16:9 visual scene:/i,
            "Widescreen 16:9 visual scene of musical instruments, grand concert stage architecture, condenser microphone on stand, and glowing acoustic light waves without people:"
          )
      : slot.prompt;

    const rawOut = await generateRawImageViaProvider(
      {
        prompt: effectiveAiPrompt,
        negativePrompt: slot.negativePrompt,
        styleMode: plan.styleMode,
        styleId: params.styleId,
        slotIndex: slot.slotIndex,
        seedHint: `${params.slide.id}-${slot.slotIndex}-${
          params.seedNonce || ""
        }`,
      },
      {
        configOverrides: params.configOverrides,
        fetchImpl: params.fetchImpl,
        forceDemo: params.forceDemo,
      }
    );

    if (rawOut.isDemo) anyDemo = true;

    const caption = rawOut.isDemo
      ? buildLocalizedDemoCaption(params.language, plan.styleMode)
      : slot.subjectSummary.slice(0, 65);

    const savedImage = await saveImageAssetToStorage({
      bytes: rawOut.bytes,
      mimeType: rawOut.mimeType,
      presentationId: params.presentationId,
      slideId: params.slide.id,
      slotIndex: slot.slotIndex,
      alt: slot.alt,
      caption,
      prompt: effectiveAiPrompt,
      negativePrompt: slot.negativePrompt,
      styleMode: plan.styleMode,
      provider: rawOut.provider,
      isDemo: rawOut.isDemo,
    });

    generatedMap.set(slot.slotIndex, savedImage);
  }

  // Автоматически вставляем сгенерированные изображения в нужные слоты слайда
  let nextImages: SlideImage[] = [];
  let nextCardPrompts = params.slide.cardImagePrompts
    ? [...params.slide.cardImagePrompts]
    : [];

  if (params.slide.layout === "three-cards") {
    const cardCount = Math.min(3, Math.max(1, params.slide.textBlocks.length));
    for (let idx = 0; idx < cardCount; idx++) {
      const newlyGenerated = generatedMap.get(idx);
      const existingAtSlot =
        params.slide.images.find((im) => im.slotIndex === idx) ||
        params.slide.images[idx];
      if (newlyGenerated) {
        nextImages.push(newlyGenerated);
        nextCardPrompts[idx] = newlyGenerated.prompt || "";
      } else if (existingAtSlot) {
        nextImages.push({ ...existingAtSlot, slotIndex: idx });
        nextCardPrompts[idx] =
          nextCardPrompts[idx] || existingAtSlot.prompt || "";
      }
    }
  } else {
    const mainImg = generatedMap.get(0);
    if (mainImg) {
      nextImages = [mainImg];
    } else {
      nextImages = params.slide.images;
    }
  }

  const primaryPrompt =
    params.customPromptOverride?.trim() ||
    params.slide.imagePrompt ||
    generatedMap.get(0)?.prompt ||
    plan.slots[0]?.prompt;

  return {
    slide: {
      ...params.slide,
      images: nextImages,
      imagePrompt: primaryPrompt,
      cardImagePrompts:
        nextCardPrompts.length > 0 ? nextCardPrompts : undefined,
      imageStatus: "ready",
      historicalGuardReason: undefined,
    },
    generatedCount: generatedMap.size,
    isDemoImages: anyDemo,
    action: "generated",
  };
}

/**
 * Пакетное наполнение всей презентации тематическими изображениями (с контролем бюджета запросов).
 * Если сбой API возникает на отдельном слайде, презентация не падает целиком —
 * для этого слайда фиксируется статус imageStatus="error", чтобы пользователь мог повторить генерацию в редакторе.
 */
export async function populatePresentationImages(params: {
  presentation: Presentation;
  imageStyleMode?: ImageStyleMode;
  generateThreeCardImages?: boolean;
  configOverrides?: Partial<AlemImageProviderConfig>;
  fetchImpl?: typeof fetch;
  forceDemo?: boolean;
  onSlideImageProgress?: (completedSlides: number, totalSlides: number) => void;
}): Promise<{
  presentation: Presentation;
  imagesGeneratedCount: number;
  historicalGuardsTriggered: number;
  programmaticChartsKept: number;
  imageMode: "alem-image-live" | "demo" | "upload" | "none";
}> {
  const { presentation } = params;
  const resolvedStyleMode =
    params.imageStyleMode ||
    presentation.imageStyleMode ||
    getDefaultImageStyleForTheme(presentation.styleId);

  if (presentation.imageSource === "none") {
    return {
      presentation: {
        ...presentation,
        imageStyleMode: resolvedStyleMode,
        slides: presentation.slides.map((s) => ({
          ...s,
          images: [],
          imageStatus:
            s.layout === "chart-stats" ? "skipped-chart" : "none",
        })),
      },
      imagesGeneratedCount: 0,
      historicalGuardsTriggered: 0,
      programmaticChartsKept: presentation.slides.filter(
        (s) => s.layout === "chart-stats"
      ).length,
      imageMode: "none",
    };
  }

  if (presentation.imageSource === "upload") {
    const processedSlides: Slide[] = [];
    for (const s of presentation.slides) {
      if (s.layout === "chart-stats" || s.layout === "timeline") {
        processedSlides.push({
          ...s,
          images: [],
          imageStatus:
            s.layout === "chart-stats" ? "skipped-chart" : "none",
        });
        continue;
      }

      const persistedImages: SlideImage[] = [];
      for (let i = 0; i < s.images.length; i++) {
        const img = s.images[i];
        if (img.url.startsWith("data:image/")) {
          try {
            const parsed = parseDataUrlToBuffer(img.url);
            const stored = await saveImageAssetToStorage({
              bytes: parsed.bytes,
              mimeType: parsed.mimeType,
              presentationId: presentation.id,
              slideId: s.id,
              slotIndex: img.slotIndex ?? i,
              alt: img.alt || s.title,
              caption: img.caption || "Загружено пользователем",
              prompt: s.imagePrompt || "",
              styleMode: resolvedStyleMode,
              provider: "upload",
              isDemo: false,
            });
            persistedImages.push(stored);
          } catch {
            persistedImages.push({
              ...img,
              provider: "upload",
              isDemo: false,
              slotIndex: img.slotIndex ?? i,
            });
          }
        } else {
          persistedImages.push({
            ...img,
            provider: img.provider || "upload",
            isDemo: false,
            slotIndex: img.slotIndex ?? i,
          });
        }
      }

      processedSlides.push({
        ...s,
        images: persistedImages,
        imageStatus: persistedImages.length > 0 ? "ready" : "none",
      });
    }

    return {
      presentation: {
        ...presentation,
        imageStyleMode: resolvedStyleMode,
        slides: processedSlides,
      },
      imagesGeneratedCount: 0,
      historicalGuardsTriggered: 0,
      programmaticChartsKept: presentation.slides.filter(
        (s) => s.layout === "chart-stats"
      ).length,
      imageMode: "upload",
    };
  }

  const cfg = getAlemImageProviderConfig(params.configOverrides);
  const maxBudget = cfg.maxImagesPerPresentation;
  const workerCount = Math.max(1, Math.min(2, cfg.maxConcurrentRequests || 2));
  let totalGenerated = 0;
  let historicalGuards = 0;
  let programmaticCharts = 0;
  let completedSlides = 0;
  let usedDemoMode = params.forceDemo || !cfg.isConfigured;

  const updatedSlides: Slide[] = new Array(presentation.slides.length);
  const usedWikimediaUrls = new Set<string>();
  let wikimediaRealPersonCount = 0;
  const maxRealPersonPhotosInDeck = Math.max(
    2,
    Math.ceil(presentation.slides.length * 0.4)
  );
  let cursor = 0;

  const runWorker = async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= presentation.slides.length) break;
      const slide = presentation.slides[idx];

      if (totalGenerated >= maxBudget) {
        updatedSlides[idx] = slide;
        completedSlides++;
        params.onSlideImageProgress?.(completedSlides, presentation.slides.length);
        continue;
      }

      try {
        const allowRealPhoto =
          slide.order === 1 ||
          slide.layout === "title" ||
          slide.layout === "hero-photo" ||
          wikimediaRealPersonCount < maxRealPersonPhotosInDeck;

        const res = await generateImagesForSlide({
          slide,
          presentationId: presentation.id,
          presentationTopic: presentation.topic,
          language: presentation.language,
          styleId: presentation.styleId,
          imageStyleMode: resolvedStyleMode,
          generateThreeCardImages: params.generateThreeCardImages,
          usedWikimediaUrls,
          allowRealPersonPhotoOnSlide: allowRealPhoto,
          configOverrides: params.configOverrides,
          fetchImpl: params.fetchImpl,
          forceDemo: params.forceDemo,
        });

        if (
          res.slide.images.some((im) => im.provider === "upload")
        ) {
          wikimediaRealPersonCount++;
        }

        totalGenerated += res.generatedCount;
        if (res.isDemoImages) usedDemoMode = true;
        if (res.action === "historical-guard") historicalGuards++;
        if (res.action === "skipped-programmatic-chart") programmaticCharts++;

        updatedSlides[idx] = res.slide;
      } catch (slideImgErr) {
        logAiEvent("warn", "slide_image_generation_failed_partial", {
          slideId: slide.id,
          order: slide.order,
          error: slideImgErr,
        });
        updatedSlides[idx] = {
          ...slide,
          images: [],
          imageStatus: "error",
        };
      } finally {
        completedSlides++;
        params.onSlideImageProgress?.(completedSlides, presentation.slides.length);
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(workerCount, presentation.slides.length) }, () =>
      runWorker()
    )
  );

  const imageMode = usedDemoMode ? "demo" : "alem-image-live";

  return {
    presentation: {
      ...presentation,
      imageStyleMode: resolvedStyleMode,
      slides: updatedSlides,
    },
    imagesGeneratedCount: totalGenerated,
    historicalGuardsTriggered: historicalGuards,
    programmaticChartsKept: programmaticCharts,
    imageMode,
  };
}
