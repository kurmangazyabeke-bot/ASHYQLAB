import {
  ImageStyleMode,
  PresentationLanguage,
  Slide,
} from "@/types/presentation";
import {
  getDefaultImageStyleForTheme,
  getImageStyleConfig,
  getStyleById,
} from "@/lib/styles";

export interface PlannedImageSlot {
  slotIndex: number;
  prompt: string;
  negativePrompt: string;
  alt: string;
  subjectSummary: string;
  aspectRatio: "16:9";
}

export type SlideImagePlan =
  | {
      action: "skip-programmatic-chart";
      reason: string;
      slots: [];
    }
  | {
      action: "skip-typographic-layout";
      reason: string;
      preparedPrompt: string;
      slots: [];
    }
  | {
      action: "require-authentic-upload";
      reason: string;
      slots: [];
    }
  | {
      action: "generate";
      styleMode: ImageStyleMode;
      slots: PlannedImageSlot[];
    };

/**
 * Набор маркеров реальных исторических событий и архивно-документальной хроники (RU / KK / EN).
 * SlideAI строго блокирует генерацию вымышленных «фотографий» реальных исторических событий
 * под видом документальных материалов и предлагает загрузить подлинное изображение.
 */
const CYR_KZ_LET = "[А-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ]";
const WORD_CHAR = "[A-Za-zА-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ0-9]";
const WB_START = `(?:^|[^A-Za-zА-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ0-9])`;
const WB_END = `(?:$|[^A-Za-zА-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ0-9])`;

const HISTORICAL_DOCUMENTARY_PATTERNS: RegExp[] = [
  // Русский (поддержка кириллицы без ASCII \b и \w)
  new RegExp(
    `${WB_START}(вторая мировая|первая мировая|великая отечественная|гражданская война|холодная война|афганская война)${WB_END}`,
    "i"
  ),
  new RegExp(
    `${WB_START}(октябрьская революция|французская революция|распад ссср|блокада ленинграда|сталинградская битва|курская битва)${WB_END}`,
    "i"
  ),
  new RegExp(
    `${WB_START}(чернобыль${CYR_KZ_LET}*|семипалатинск${CYR_KZ_LET}*\\s+полигон${CYR_KZ_LET}*|голодомор${CYR_KZ_LET}*|репресси${CYR_KZ_LET}*\\s+193\\d|декабрьск${CYR_KZ_LET}*\\s+событ${CYR_KZ_LET}*)${WB_END}`,
    "i"
  ),
  new RegExp(
    `${WB_START}(архивн${CYR_KZ_LET}+\\s+(?:фото${CYR_KZ_LET}*|документ${CYR_KZ_LET}*|хроник${CYR_KZ_LET}*)|документальн${CYR_KZ_LET}+\\s+хроник${CYR_KZ_LET}*|историческ${CYR_KZ_LET}+\\s+(?:снимок|хроник${CYR_KZ_LET}*|событ${CYR_KZ_LET}*)|фотохроник${CYR_KZ_LET}*|подлинн${CYR_KZ_LET}+\\s+фотографи${CYR_KZ_LET}*)${WB_END}`,
    "i"
  ),
  new RegExp(
    `${WB_START}(18\\d{2}|19[0-8]\\d|1991)\\s*(?:[–-]\\s*(?:18\\d{2}|19\\d{2})|\\s*(?:год${CYR_KZ_LET}*|г\\.|гг\\.|жыл${CYR_KZ_LET}*|ж\\.))${WB_END}`,
    "i"
  ),

  // Қазақша
  new RegExp(
    `${WB_START}(ұлы отан соғысы|екінші дүниежүзілік соғыс|бірінші дүниежүзілік соғыс|азамат соғысы)${WB_END}`,
    "i"
  ),
  new RegExp(
    `${WB_START}(желтоқсан оқиғасы|желтоқсан көтерілісі|ашаршылық|саяси қуғын-сүргін|семей полигоны|алаш орда)${WB_END}`,
    "i"
  ),
  new RegExp(
    `${WB_START}(мұрағат${CYR_KZ_LET}*\\s+(?:сурет${CYR_KZ_LET}*|фото${CYR_KZ_LET}*|құжат${CYR_KZ_LET}*)|тарихи\\s+(?:фото${CYR_KZ_LET}*|оқиға${CYR_KZ_LET}*|хроника)|деректі\\s+хроника|${WORD_CHAR}+\\s+архивтік\\s+фото)${WB_END}`,
    "i"
  ),

  // English
  /\b(world war i|world war ii|second world war|first world war|vietnam war|cold war|american civil war)\b/i,
  /\b(french revolution|industrial revolution|chernobyl disaster|holocaust|great depression|apollo 11 landing|fall of the berlin wall)\b/i,
  /\b(archival photo\w*|archival document\w*|documentary photograph\w*|historical footage|authentic historical photo\w*)\b/i,
];

export function detectHistoricalDocumentaryTopic(textCorpus: string): boolean {
  const normalized = (textCorpus || "").trim();
  if (!normalized) return false;
  return HISTORICAL_DOCUMENTARY_PATTERNS.some((rx) => rx.test(normalized));
}

export function getHistoricalGuardMessage(lang: PresentationLanguage): string {
  if (lang === "kk") {
    return "Бұл слайд нақты тарихи оқиғаға немесе деректі хроникаға қатысты. Деректі материал ретінде ойдан шығарылған AI-фотосурет жасалмайды — түпнұсқа мұрағаттық суретті жүктеңіз.";
  }
  if (lang === "en") {
    return "This slide references a real historical event or documentary record. SlideAI does not fabricate synthetic photos as documentary evidence — please upload an authentic archival image.";
  }
  return "Слайд посвящён реальному историческому событию или документальной хронике. Вымышленные AI-фотографии не генерируются под видом документальных материалов — загрузите оригинальное изображение.";
}

const UNIVERSAL_NEGATIVE_PROMPT =
  "text, letters, words, numbers, typography, captions, labels, watermark, signature, logo, stamp, UI interface, charts with text, blurry, low quality, distorted proportions, deformed objects, artifacts, frame border";

/**
 * Очищает русский/казахский/английский смысловой фокус от лишних символов
 */
function sanitizeConceptText(input: string, maxLen = 160): string {
  return (input || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[«»"'“”„‚`]/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * Удаляет кириллицу, кавычки и слова-триггеры презентационной вёрстки/текста,
 * из-за которых диффузионная модель Qwen-Image пытается рисовать слайд с нечитаемыми буквами.
 */
function sanitizeEnglishVisualScene(input?: string, maxLen = 280): string {
  if (!input) return "";
  return input
    .replace(
      /\b(Visual style|Camera framing|Color palette and lighting|Style|Composition|Color & Mood|Pure visual photography)\s*:[\s\S]*$/i,
      " "
    )
    .replace(/\[\s*REAL_PERSON\s*:[^\]]*\]/gi, " ")
    .replace(/\[\s*[\w\s-]+\s*Mode\s*\]/gi, " ")
    .replace(
      /\b(Widescreen 16:9 visual scene|Thematic visual for presentation|Slide focus|Visual scene concept)\s*:/gi,
      " "
    )
    .replace(/["'«»“”„‚‹›`]/g, " ")
    .replace(/[А-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ]+/g, " ")
    .replace(
      /\b(presentation|presentations|slide|slides|title|titles|subtitle|subtitles|heading|header|poster|posters|banner|banners|infographic|infographics|diagram|diagrams|chart|charts|graph|graphs|caption|captions|label|labels|typography|text|texts|word|words|letter|letters|number|numbers|signage|watermark|watermarks|logo|logos|overlay|template|layout|card|cards|interface|ui|magazine|cover|brochure|flyer)\b/gi,
      " "
    )
    .replace(/\s*[,;:.!?-]\s*[,;:.!?-]+/g, ", ")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:.!?-]+|[\s,;:.!?-]+$/g, "")
    .trim()
    .slice(0, maxLen);
}

/**
 * Если в качестве описания сцены поступил текст только на русском/казахском языке (например,
 * ручной ввод в редакторе или демо-слайд), преобразует ключевые понятия темы в конкретную
 * англоязычную визуальную сцену без кириллических символов.
 */
function inferEnglishVisualSceneFromTopic(
  topic: string,
  slideTitle: string,
  contentFocus: string
): string {
  const corpus = `${topic} ${slideTitle} ${contentFocus}`.toLowerCase();

  if (
    /димаш|дмаш|dimash|құдайберген|кудайберген|kudaibergen/.test(corpus)
  ) {
    if (/домбыра|домбра|ұлттық|дәстүр|фольклор|аспап/.test(corpus)) {
      return "young Kazakh male vocalist playing traditional Kazakh dombra on an illuminated concert stage with a symphony orchestra, warm golden and sapphire spotlights";
    }
    if (/марапат|жеңіс|конкурс|singer|bastau|arnau|stranger|әлемдік|тур/.test(corpus)) {
      return "sold-out stadium arena concert with a solo male vocalist on center stage under dramatic volumetric spotlights, grand orchestra and glowing audience atmosphere";
    }
    return "charismatic young Kazakh male vocalist singing passionately into a microphone on a grand concert hall stage with a full symphony orchestra and dramatic stage lighting";
  }

  if (
    /музык|әнші|вокал|концерт|оркестр|сахна|опера|симфони|melody|music|concert|singer/.test(
      corpus
    )
  ) {
    return "grand concert hall performance with stage spotlights, acoustic instruments, symphony orchestra, and expressive musical atmosphere";
  }

  if (/домбыра|домбра|қобыз|кобыз|күй|фольклор/.test(corpus)) {
    return "handcrafted traditional Kazakh wooden dombra and kobyz musical instruments resting on silk fabric in warm studio lighting";
  }

  if (/кино|фильм|театр|актер|режиссер|өнер|искусств|живопис|культура|мәдениет/.test(corpus)) {
    return "dramatic cultural arts stage and gallery interior with warm theatrical lighting, expressive sculptures, and fine art atmosphere";
  }

  if (/қазақстан|казахстан|астана|алматы|степь|дала|байтерек|тянь-шань|алтай/.test(corpus)) {
    return "majestic panoramic view of modern Astana skyline and golden Kazakh steppe mountains at sunrise under clear sky";
  }

  if (/медицин|денсаулық|врач|клиник|биотех|фарма|хирург|генетик|дірігер/.test(corpus)) {
    return "modern biomedical research laboratory and clinical diagnostic center with optical microscopes, clean glass surfaces, and soft daylight";
  }

  if (/космос|ғарыш|астроном|спутник|ракета|планет|галактик|байқоңыр|байконур/.test(corpus)) {
    return "deep space orbital satellite and spacecraft above Earth horizon with glowing stars and cosmic nebula";
  }

  if (/эколог|энерги|климат|жасыл|солнечн|ветр|природ|табиғат|орман|мұхит/.test(corpus)) {
    return "renewable clean energy wind turbines and solar panels across lush green mountain valleys under golden sunlight";
  }

  if (/образован|білім|университет|мектеп|школа|студент|педагог|ғылым|наук/.test(corpus)) {
    return "bright modern university lecture hall and science library with sunlit atrium architecture, books, and research equipment";
  }

  if (/спорт|олимпиад|футбол|бокс|чемпион|атлет|жаттығу/.test(corpus)) {
    return "modern Olympic sports stadium arena illuminated by floodlights with dynamic athletic track and field perspective";
  }

  if (/ии\b|ai\b|жасанды интеллект|искусственн\w*\s+интеллект|нейросет|робот|алгоритм|кибер|цифров/.test(corpus)) {
    return "futuristic quantum computing server core and autonomous robotics lab with optical fiber light streams and sleek glass architecture";
  }

  return "authentic real-world environment representing the subject with natural lighting, clear focal subject, and balanced depth of field";
}

/**
 * Создаёт подробный промпт на чистом английском языке для модели Text-to-Image:
 * - опирается на конкретную предметную сцену слайда (slide.imagePrompt)
 * - полностью исключает кириллицу, кавычки и слова "slide/presentation/text", чтобы модель
 *   не рисовала поверх картинки бессмысленные буквы и фальшивые макеты слайдов
 * - учитывает выбранный режим генерации и цветовую атмосферу темы в формате 16:9
 */
export function composeDetailedImagePrompt(params: {
  presentationTopic: string;
  slideTitle: string;
  slideSubtitle?: string;
  contentFocus: string;
  baseHintPrompt?: string;
  styleId?: string;
  imageStyleMode: ImageStyleMode;
  layout: Slide["layout"];
  slotIndex?: number;
  totalSlots?: number;
}): { prompt: string; negativePrompt: string } {
  const theme = getStyleById(params.styleId);
  const modeCfg = getImageStyleConfig(params.imageStyleMode);

  const hintEnglish = sanitizeEnglishVisualScene(params.baseHintPrompt, 260);
  const focusEnglish = sanitizeEnglishVisualScene(params.contentFocus, 220);
  const topicEnglish = sanitizeEnglishVisualScene(params.presentationTopic, 100);

  let coreScene =
    hintEnglish.length >= 15
      ? hintEnglish
      : focusEnglish.length >= 15
      ? focusEnglish
      : "";

  if (!coreScene) {
    coreScene = inferEnglishVisualSceneFromTopic(
      params.presentationTopic,
      params.slideTitle,
      params.contentFocus
    );
  } else if (topicEnglish && !coreScene.toLowerCase().includes(topicEnglish.toLowerCase())) {
    coreScene = `${coreScene}, ${topicEnglish}`;
  }

  const slotAngleVariation =
    params.layout === "three-cards"
      ? params.slotIndex === 0
        ? "wide establishing angle showing the primary environment and main subject"
        : params.slotIndex === 1
        ? "medium close-up perspective focusing on authentic details, instruments, or key objects"
        : "dynamic cinematic perspective highlighting atmosphere, motion, and depth"
      : "";

  const compositionRule =
    params.layout === "hero-photo"
      ? "expansive widescreen 16:9 composition with natural depth of field and calm atmospheric lower-left space"
      : params.layout === "three-cards"
      ? `widescreen 16:9 visual framing, ${slotAngleVariation}, centered clear focal subject`
      : "balanced widescreen 16:9 framing, rule-of-thirds focal point, natural perspective without cropping";

  const cleanStyleDirective = modeCfg.promptDirective
    .replace(/\beditorial\b/gi, "high-end studio")
    .trim();

  const unifiedPaletteDirective = theme.isDark
    ? `rich dark atmospheric lighting (${theme.bgHex}) with subtle ${theme.accentHex} and ${theme.secondaryAccentHex} accent reflections`
    : `bright natural studio illumination with warm harmonious ${theme.accentHex} and ${theme.secondaryAccentHex} color accents`;

  const prompt = [
    `Widescreen 16:9 visual scene: ${coreScene}.`,
    `Visual style: ${cleanStyleDirective}.`,
    `Camera framing: ${compositionRule}.`,
    `Color palette and lighting: ${unifiedPaletteDirective}.`,
    "Pure visual photography and artwork, clean uncluttered surfaces, realistic proportions, ultra-detailed 8k masterpiece.",
  ].join(" ");

  return {
    prompt,
    negativePrompt: UNIVERSAL_NEGATIVE_PROMPT,
  };
}

/**
 * Шаги 1–3 конвейера изображений:
 * Анализирует содержание слайда, определяет потребность в иллюстрации (или программной диаграмме / архивной защите)
 * и формирует детальные промпты (включая до 3 отдельных промптов для макета three-cards).
 */
export function analyzeSlideImagePlan(params: {
  slide: Pick<
    Slide,
    | "id"
    | "order"
    | "layout"
    | "title"
    | "subtitle"
    | "textBlocks"
    | "charts"
    | "imagePrompt"
  >;
  presentationTopic: string;
  language: PresentationLanguage;
  styleId?: string;
  imageStyleMode?: ImageStyleMode;
  generateThreeCardImages?: boolean;
  targetSlotIndex?: number; // Если задан конкретный слот (например, перегенерация карточки #2 в редакторе)
  customPromptOverride?: string;
  forceArtisticOverride?: boolean;
}): SlideImagePlan {
  const { slide } = params;
  const resolvedMode: ImageStyleMode =
    params.imageStyleMode || getDefaultImageStyleForTheme(params.styleId);

  // 1. Если слайд требует диаграмму — создаём диаграмму программно, а НЕ изображением!
  if (
    slide.layout === "chart-stats" ||
    (Array.isArray(slide.charts) && slide.charts.length > 0 && params.targetSlotIndex === undefined)
  ) {
    return {
      action: "skip-programmatic-chart",
      reason:
        "Слайд содержит аналитическую диаграмму — визуализация строится программно (векторно), а не растровым изображением.",
      slots: [],
    };
  }

  // 2. Проверка на реальные исторические события / документальные материалы
  const fullSlideCorpus = [
    params.presentationTopic,
    slide.title,
    slide.subtitle,
    ...slide.textBlocks.map((b) => `${b.heading || ""} ${b.content || ""}`),
  ].join(" ");

  if (
    !params.forceArtisticOverride &&
    detectHistoricalDocumentaryTopic(fullSlideCorpus)
  ) {
    return {
      action: "require-authentic-upload",
      reason: getHistoricalGuardMessage(params.language),
      slots: [],
    };
  }

  // 3. Таймлайн по умолчанию использует чистую модульную сетку вех (если не запрошена явная генерация слота в редакторе)
  if (slide.layout === "timeline" && params.targetSlotIndex === undefined) {
    const timelineFocus = slide.textBlocks
      .map((b) => b.heading || b.content)
      .join("; ");
    const { prompt } = composeDetailedImagePrompt({
      presentationTopic: params.presentationTopic,
      slideTitle: slide.title,
      slideSubtitle: slide.subtitle,
      contentFocus: timelineFocus || slide.subtitle || slide.title,
      baseHintPrompt: slide.imagePrompt,
      styleId: params.styleId,
      imageStyleMode: resolvedMode,
      layout: slide.layout,
    });
    return {
      action: "skip-typographic-layout",
      reason: "Макет таймлайна использует векторную шкалу этапов.",
      preparedPrompt: prompt,
      slots: [],
    };
  }

  // 4. Если слайд содержит 3 карточки (three-cards) — поддерживаем генерацию 3 отдельных изображений!
  if (slide.layout === "three-cards") {
    const shouldGenerateCards =
      params.generateThreeCardImages !== false ||
      params.targetSlotIndex !== undefined;

    if (!shouldGenerateCards) {
      const summary = slide.textBlocks.map((b) => b.heading).join(", ");
      const { prompt } = composeDetailedImagePrompt({
        presentationTopic: params.presentationTopic,
        slideTitle: slide.title,
        contentFocus: summary || slide.title,
        baseHintPrompt: slide.imagePrompt,
        styleId: params.styleId,
        imageStyleMode: resolvedMode,
        layout: slide.layout,
      });
      return {
        action: "skip-typographic-layout",
        reason: "Иллюстрации карточек отключены настройкой.",
        preparedPrompt: prompt,
        slots: [],
      };
    }

    const cards = slide.textBlocks.slice(0, 3);
    const indicesToBuild =
      params.targetSlotIndex !== undefined
        ? [Math.max(0, Math.min(2, params.targetSlotIndex))]
        : cards.map((_, idx) => idx);

    const slots: PlannedImageSlot[] = indicesToBuild.map((cardIdx) => {
      const card = cards[cardIdx] || {
        id: `card-${cardIdx}`,
        heading: `${slide.title} — ${cardIdx + 1}`,
        content: slide.subtitle || params.presentationTopic,
      };
      const cardFocus = `${card.heading ? `${card.heading}: ` : ""}${card.content}`;

      if (params.customPromptOverride && params.customPromptOverride.trim()) {
        const cleanCustom = sanitizeConceptText(params.customPromptOverride, 340);
        const { prompt, negativePrompt } = composeDetailedImagePrompt({
          presentationTopic: params.presentationTopic,
          slideTitle: card.heading || slide.title,
          contentFocus: cleanCustom,
          styleId: params.styleId,
          imageStyleMode: resolvedMode,
          layout: "three-cards",
          slotIndex: cardIdx,
          totalSlots: Math.max(1, cards.length),
        });
        return {
          slotIndex: cardIdx,
          prompt,
          negativePrompt,
          alt: card.heading || `${slide.title} (${cardIdx + 1})`,
          subjectSummary: card.heading || slide.title,
          aspectRatio: "16:9",
        };
      }

      const { prompt, negativePrompt } = composeDetailedImagePrompt({
        presentationTopic: params.presentationTopic,
        slideTitle: card.heading || slide.title,
        slideSubtitle: slide.title,
        contentFocus: cardFocus,
        baseHintPrompt: slide.imagePrompt,
        styleId: params.styleId,
        imageStyleMode: resolvedMode,
        layout: "three-cards",
        slotIndex: cardIdx,
        totalSlots: Math.max(1, cards.length),
      });

      return {
        slotIndex: cardIdx,
        prompt,
        negativePrompt,
        alt: card.heading || `${slide.title} (${cardIdx + 1})`,
        subjectSummary: card.heading || slide.title,
        aspectRatio: "16:9",
      };
    });

    return {
      action: "generate",
      styleMode: resolvedMode,
      slots,
    };
  }

  // 5. Стандартные визуальные макеты 16:9 (title, text-image, image-text, hero-photo, closing)
  const combinedBlocks = slide.textBlocks
    .slice(0, 3)
    .map((b) => (b.heading ? `${b.heading}: ${b.content}` : b.content))
    .join("; ");

  const effectiveFocus =
    params.customPromptOverride && params.customPromptOverride.trim()
      ? params.customPromptOverride.trim()
      : combinedBlocks || slide.subtitle || slide.title;

  const { prompt, negativePrompt } = composeDetailedImagePrompt({
    presentationTopic: params.presentationTopic,
    slideTitle: slide.title,
    slideSubtitle: slide.subtitle,
    contentFocus: effectiveFocus,
    baseHintPrompt: params.customPromptOverride ? undefined : slide.imagePrompt,
    styleId: params.styleId,
    imageStyleMode: resolvedMode,
    layout: slide.layout,
    slotIndex: 0,
    totalSlots: 1,
  });

  return {
    action: "generate",
    styleMode: resolvedMode,
    slots: [
      {
        slotIndex: 0,
        prompt,
        negativePrompt,
        alt: slide.title,
        subjectSummary: slide.title,
        aspectRatio: "16:9",
      },
    ],
  };
}
