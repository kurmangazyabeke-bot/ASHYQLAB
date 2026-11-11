import {
  ImageStyleMode,
  Presentation,
  PresentationFontId,
  PresentationLanguage,
  Slide,
  SlideChart,
  SlideImage,
  SlideImageStatus,
  SlideLayoutType,
  SlideSource,
  SlideTextBlock,
} from "@/types/presentation";
import {
  CURATED_AI_IMAGES,
  getDefaultImageStyleForTheme,
  getFontConfig,
  getStyleById,
} from "@/lib/styles";
import { isHexColorDark } from "@/lib/utils";

const LEGACY_LAYOUT_MAP: Record<string, SlideLayoutType> = {
  cover: "title",
  "split-right": "text-image",
  "split-left": "image-text",
  "cards-grid": "three-cards",
  steps: "timeline",
  compare: "three-cards",
  metrics: "chart-stats",
  grid: "three-cards",
  timeline: "timeline",
  quote: "closing",
};

const VALID_LAYOUTS = new Set<SlideLayoutType>([
  "title",
  "text-image",
  "image-text",
  "hero-photo",
  "three-cards",
  "timeline",
  "chart-stats",
  "closing",
]);

/**
 * Нормализует любой слайд (включая старый формат JSON) в строгую единую модель движка SlideAI
 */
export function normalizeSlide(
  raw: Record<string, unknown>,
  index: number
): Slide {
  const rawLayout = String(raw.layout || "text-image");
  const layout: SlideLayoutType = VALID_LAYOUTS.has(
    rawLayout as SlideLayoutType
  )
    ? (rawLayout as SlideLayoutType)
    : LEGACY_LAYOUT_MAP[rawLayout] || "text-image";

  // Текстовые блоки
  let textBlocks: SlideTextBlock[] = [];
  if (Array.isArray(raw.textBlocks) && raw.textBlocks.length > 0) {
    textBlocks = (raw.textBlocks as SlideTextBlock[]).map((tb, i) => ({
      id: tb.id || `tb-${index}-${i}`,
      heading: tb.heading || "",
      content: String(tb.content || ""),
      badge: tb.badge || "",
    }));
  } else if (Array.isArray(raw.cards) && raw.cards.length > 0) {
    textBlocks = (
      raw.cards as { title?: string; description?: string; badge?: string }[]
    )
      .slice(0, 4)
      .map((c, i) => ({
        id: `tb-card-${index}-${i}`,
        heading: c.title || `Блок ${i + 1}`,
        content: c.description || "",
        badge: c.badge || `0${i + 1}`,
      }));
  } else if (Array.isArray(raw.bullets) && raw.bullets.length > 0) {
    const points = raw.bullets as string[];
    const groupedPoints = points.length > 4 ? [...points.slice(0, 3), points.slice(3).join("\n")] : points;
    textBlocks = groupedPoints.map((b, i) => ({
      id: `tb-bul-${index}-${i}`,
      heading: layout === "timeline" ? `Этап 0${i + 1}` : undefined,
      content: String(b),
      badge: `0${i + 1}`,
    }));
  }

  if (textBlocks.length === 0) {
    textBlocks = [
      {
        id: `tb-def-${index}-1`,
        heading: "Ключевое направление",
        content:
          "Системная оптимизация процессов на базе верифицированных метрик.",
        badge: "01",
      },
      {
        id: `tb-def-${index}-2`,
        heading: "Технологическая база",
        content:
          "Масштабируемая архитектура с высокой отказоустойчивостью и контролем качества.",
        badge: "02",
      },
      {
        id: `tb-def-${index}-3`,
        heading: "Практический эффект",
        content:
          "Устойчивый рост эффективности и прозрачность на всех этапах реализации.",
        badge: "03",
      },
    ];
  }

  // Изображения (сохраняем явный пустой массив [] для chart-stats, timeline, historical-guard и режима без картинок)
  let images: SlideImage[] = [];
  if (Array.isArray(raw.images)) {
    images = (raw.images as SlideImage[])
      .filter((img) => img && typeof img.url === "string" && img.url.trim())
      .map((img, i) => ({
        id: img.id || `img-${index}-${i}`,
        url: img.url,
        alt: img.alt || String(raw.title || "Иллюстрация слайда"),
        caption: img.caption || "",
        fit: img.fit || "cover",
        slotIndex: typeof img.slotIndex === "number" ? img.slotIndex : i,
        prompt: typeof img.prompt === "string" ? img.prompt : undefined,
        negativePrompt:
          typeof img.negativePrompt === "string"
            ? img.negativePrompt
            : undefined,
        styleMode: img.styleMode,
        isDemo: typeof img.isDemo === "boolean" ? img.isDemo : undefined,
        provider: img.provider,
        assetId: typeof img.assetId === "string" ? img.assetId : undefined,
        generatedAt:
          typeof img.generatedAt === "string" ? img.generatedAt : undefined,
      }));
  } else if (typeof raw.imageUrl === "string" && raw.imageUrl.trim()) {
    images = [
      {
        id: `img-legacy-${index}`,
        url: raw.imageUrl,
        alt: String(raw.title || "Иллюстрация слайда"),
        caption: "",
        fit: "cover",
        slotIndex: 0,
      },
    ];
  } else if (layout !== "chart-stats" && layout !== "timeline") {
    images = [
      {
        id: `img-def-${index}`,
        url: CURATED_AI_IMAGES[index % CURATED_AI_IMAGES.length].url,
        alt: String(raw.title || "Визуализация темы"),
        caption: CURATED_AI_IMAGES[index % CURATED_AI_IMAGES.length].label,
        fit: "cover",
        slotIndex: 0,
      },
    ];
  }

  // Диаграммы (создаются программно, никогда не заменяются растровой картинкой)
  let charts: SlideChart[] = [];
  if (Array.isArray(raw.charts) && raw.charts.length > 0) {
    charts = raw.charts as SlideChart[];
  } else if (layout === "chart-stats" || Array.isArray(raw.metrics)) {
    const legacyMetrics = Array.isArray(raw.metrics)
      ? (raw.metrics as { label: string; value: string; trend?: string }[])
      : [
          { label: "Точность", value: "98.4%", trend: "+14% за год" },
          { label: "Скорость цикла", value: "3.2x", trend: "ускорение" },
          { label: "Окупаемость (ROI)", value: "285%", trend: "12 месяцев" },
        ];

    charts = [
      {
        id: `chart-${index}`,
        type: "bar",
        title: "Динамика ключевых показателей по кварталам",
        unit: "%",
        data: [
          { label: "Q1", value: 42 },
          { label: "Q2", value: 64 },
          { label: "Q3", value: 81 },
          { label: "Q4", value: 96 },
        ],
        stats: legacyMetrics,
      },
    ];
  }

  // Источники информации
  const sources: SlideSource[] = Array.isArray(raw.sources) ? raw.sources : [];

  const rawStyle =
    raw.style && typeof raw.style === "object"
      ? (raw.style as Slide["style"])
      : {};

  const validImageStatuses = new Set<SlideImageStatus>([
    "ready",
    "skipped-chart",
    "historical-guard",
    "generating",
    "error",
    "none",
  ]);
  const imageStatus = validImageStatuses.has(raw.imageStatus as SlideImageStatus)
    ? (raw.imageStatus as SlideImageStatus)
    : undefined;

  return {
    id: String(raw.id || `slide-${Date.now()}-${index + 1}`),
    order: Number(raw.order || index + 1),
    layout,
    badge: typeof raw.badge === "string" ? raw.badge : `СЛАЙД ${index + 1}`,
    title: String(raw.title || "Заголовок слайда"),
    subtitle: String(
      raw.subtitle ||
        (typeof raw.quoteText === "string" ? raw.quoteText : "")
    ),
    textBlocks,
    images,
    imagePrompt:
      typeof raw.imagePrompt === "string" ? raw.imagePrompt : undefined,
    cardImagePrompts: Array.isArray(raw.cardImagePrompts)
      ? (raw.cardImagePrompts as unknown[]).map((p) => String(p || ""))
      : undefined,
    imageStatus,
    historicalGuardReason:
      typeof raw.historicalGuardReason === "string"
        ? raw.historicalGuardReason
        : undefined,
    charts,
    style: {
      fontFamily: rawStyle.fontFamily,
      textColor: rawStyle.textColor,
      subtitleColor: rawStyle.subtitleColor,
      accentColor: rawStyle.accentColor,
      backgroundColor: rawStyle.backgroundColor,
      backgroundGradient: rawStyle.backgroundGradient,
      backgroundImageUrl: rawStyle.backgroundImageUrl,
      overlayOpacity: rawStyle.overlayOpacity,
    },
    sources,
    speakerNotes:
      typeof raw.speakerNotes === "string" ? raw.speakerNotes : "",
  };
}

const VALID_IMAGE_STYLE_MODES = new Set<ImageStyleMode>([
  "photorealistic",
  "cinematic",
  "futuristic",
  "minimal",
  "illustration",
  "educational",
]);

/**
 * Нормализует полную модель презентации
 */
export function normalizePresentation(
  raw: Record<string, unknown>
): Presentation {
  const theme = getStyleById(String(raw.styleId || "futuristic"));
  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const slides = rawSlides.map((s, idx) =>
    normalizeSlide(s as Record<string, unknown>, idx)
  );

  const imageStyleMode: ImageStyleMode = VALID_IMAGE_STYLE_MODES.has(
    raw.imageStyleMode as ImageStyleMode
  )
    ? (raw.imageStyleMode as ImageStyleMode)
    : getDefaultImageStyleForTheme(theme.id);

  return {
    id: String(raw.id || `pres-${Date.now()}`),
    title: String(raw.title || "Новая презентация"),
    topic: String(raw.topic || raw.title || ""),
    instructions: String(raw.instructions || ""),
    audience: String(raw.audience || "Профессиональная аудитория"),
    language:
      raw.language === "kk" || raw.language === "en" ? raw.language : "ru",
    styleId: theme.id,
    fontFamily: (raw.fontFamily as PresentationFontId) || theme.defaultFont,
    aspectRatio: "16:9",
    imageSource:
      raw.imageSource === "upload" || raw.imageSource === "none"
        ? raw.imageSource
        : "ai",
    imageStyleMode,
    slideCount: slides.length || Number(raw.slideCount || 8),
    createdAt: String(raw.createdAt || new Date().toISOString()),
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
    slides,
    isDemo: Boolean(raw.isDemo),
    category: typeof raw.category === "string" ? raw.category : undefined,
    generationMeta:
      raw.generationMeta && typeof raw.generationMeta === "object"
        ? (raw.generationMeta as Presentation["generationMeta"])
        : undefined,
  };
}

/**
 * Вычисляет финальные визуальные токены для рендера слайда и экспорта в PPTX
 * с автоматической защитой контрастности и читаемости шрифтов.
 */
export function resolveSlideAppearance(
  slide: Slide,
  presentation: Pick<Presentation, "styleId" | "fontFamily">
) {
  const theme = getStyleById(presentation.styleId);
  const fontId =
    slide.style?.fontFamily || presentation.fontFamily || theme.defaultFont;
  const fontConfig = getFontConfig(fontId);

  const customBgHex = slide.style?.backgroundColor;
  const customBgGradient = slide.style?.backgroundGradient;
  const customBgImg = slide.style?.backgroundImageUrl;

  // Определяем тёмный ли результирующий фон слайда для гарантии контраста
  let effectiveIsDark = theme.isDark;
  if (slide.layout === "hero-photo" || customBgImg) {
    effectiveIsDark = true;
  } else if (customBgHex) {
    effectiveIsDark = isHexColorDark(customBgHex);
  }

  // Текст гарантированно контрастный даже при смене фона пользователем
  let resolvedTextHex = slide.style?.textColor || theme.textHex;
  if (!slide.style?.textColor && customBgHex) {
    resolvedTextHex = effectiveIsDark ? "#F8FAFC" : "#0F172A";
  }

  let resolvedSubTextHex = slide.style?.subtitleColor || theme.subTextHex;
  if (!slide.style?.subtitleColor && customBgHex) {
    resolvedSubTextHex = effectiveIsDark ? "#CBD5E1" : "#475569";
  }

  if (slide.layout === "hero-photo" && !slide.style?.textColor) {
    resolvedTextHex = "#FFFFFF";
    resolvedSubTextHex = "#E2E8F0";
  }

  const resolvedAccentHex = slide.style?.accentColor || theme.accentHex;

  const resolvedBgCss = customBgGradient
    ? customBgGradient
    : customBgHex
    ? customBgHex
    : theme.bgGradientCss;

  const resolvedSurfaceCss = effectiveIsDark
    ? "rgba(15, 23, 42, 0.58)"
    : "rgba(255, 255, 255, 0.90)";

  const resolvedBorderCss = effectiveIsDark
    ? "rgba(255, 255, 255, 0.14)"
    : "rgba(15, 23, 42, 0.12)";

  return {
    theme,
    fontConfig,
    effectiveIsDark,
    bgHex: customBgHex || theme.bgHex,
    bgCss: resolvedBgCss,
    bgImageUrl: customBgImg,
    overlayOpacity:
      slide.style?.overlayOpacity ??
      (slide.layout === "hero-photo" ? 0.62 : 0.55),
    surfaceCss: customBgHex ? resolvedSurfaceCss : theme.surfaceBgCss,
    borderCss: customBgHex ? resolvedBorderCss : theme.surfaceBorderCss,
    surfaceHex: effectiveIsDark ? "#1E293B" : "#FFFFFF",
    textHex: resolvedTextHex,
    subTextHex: resolvedSubTextHex,
    accentHex: resolvedAccentHex,
    secondaryAccentHex: theme.secondaryAccentHex,
    chartPalette: [
      resolvedAccentHex,
      ...theme.chartPalette.filter(
        (c) => c.toLowerCase() !== resolvedAccentHex.toLowerCase()
      ),
    ],
  };
}

/**
 * Создаёт новый чистый сбалансированный слайд выбранного макета (один из 8 типов)
 */
export function createSlideByLayout(
  layout: SlideLayoutType,
  order: number,
  language: PresentationLanguage = "ru",
  topic: string = "Стратегический проект"
): Slide {
  const img = CURATED_AI_IMAGES[(order - 1) % CURATED_AI_IMAGES.length];
  const id = `slide-${Date.now()}-${order}`;

  const defaultSource: SlideSource[] = [
    {
      id: `src-${Date.now()}`,
      title:
        language === "kk"
          ? "Салалық аналитикалық есеп"
          : language === "en"
          ? "Global Industry Benchmark Report"
          : "Отраслевой аналитический отчёт",
      organization: "SlideAI Research",
      year: "2026",
    },
  ];

  switch (layout) {
    case "title":
      return {
        id,
        order,
        layout: "title",
        badge:
          language === "kk"
            ? "СТРАТЕГИЯЛЫҚ ШОЛУ • 2026"
            : language === "en"
            ? "EXECUTIVE BRIEFING • 2026"
            : "СТРАТЕГИЧЕСКАЯ ПРЕЗЕНТАЦИЯ • 2026",
        title: topic,
        subtitle:
          language === "kk"
            ? "Негізгі көрсеткіштер, технологиялық архитектура және іске асыру кезеңдері"
            : language === "en"
            ? "Core metrics, scalable architecture, and phased implementation roadmap"
            : "Ключевые показатели эффективности, архитектура решения и дорожная карта",
        textBlocks: [
          {
            id: `${id}-tb1`,
            heading: "Фокус на результат",
            content: "Верифицированные данные и измеримый бизнес-эффект",
            badge: "01",
          },
          {
            id: `${id}-tb2`,
            heading: "Готовность к масштабу",
            content: "Модульная структура для быстрого внедрения в процессы",
            badge: "02",
          },
        ],
        images: [
          {
            id: `${id}-img1`,
            url: img.url,
            alt: topic,
            caption: img.label,
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: defaultSource,
        speakerNotes: "Поприветствуйте аудиторию и обозначьте ключевую цель презентации.",
      };

    case "text-image":
      return {
        id,
        order,
        layout: "text-image",
        badge: `КЛЮЧЕВЫЕ ТЕЗИСЫ • 0${order}`,
        title: "Архитектура решения и ключевые преимущества",
        subtitle:
          "Сочетание технологической надёжности с удобством ежедневной эксплуатации",
        textBlocks: [
          {
            id: `${id}-tb1`,
            heading: "Автоматизация рутинных операций",
            content:
              "Сокращение времени обработки типовых задач на 64% без потери точности.",
            badge: "01",
          },
          {
            id: `${id}-tb2`,
            heading: "Единый контур управления данными",
            content:
              "Синхронизация всех подразделений в реальном времени с прозрачным аудитом.",
            badge: "02",
          },
          {
            id: `${id}-tb3`,
            heading: "Безопасность и соответствие стандартам",
            content:
              "Многоуровневая защита инфраструктуры и разграничение прав доступа.",
            badge: "03",
          },
        ],
        images: [
          {
            id: `${id}-img1`,
            url: img.url,
            alt: img.label,
            caption: img.label,
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: defaultSource,
      };

    case "image-text":
      return {
        id,
        order,
        layout: "image-text",
        badge: `ВИЗУАЛЬНЫЙ КОНТЕКСТ • 0${order}`,
        title: "Практическое применение в рабочей среде",
        subtitle:
          "Адаптация процессов под реальные сценарии команд и конечных пользователей",
        textBlocks: [
          {
            id: `${id}-tb1`,
            heading: "Интуитивный пользовательский путь",
            content:
              "Минимальный порог входа: запуск работы команды без длительного переобучения.",
            badge: "A",
          },
          {
            id: `${id}-tb2`,
            heading: "Гибкая интеграция по API",
            content:
              "Бесшовное подключение к корпоративным CRM, ERP и аналитическим хранилищам.",
            badge: "B",
          },
          {
            id: `${id}-tb3`,
            heading: "Непрерывный мониторинг качества",
            content:
              "Автоматические уведомления об отклонениях и предиктивный контроль SLA.",
            badge: "C",
          },
        ],
        images: [
          {
            id: `${id}-img1`,
            url: img.url,
            alt: img.label,
            caption: img.label,
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: defaultSource,
      };

    case "hero-photo":
      return {
        id,
        order,
        layout: "hero-photo",
        badge: "СТРАТЕГИЧЕСКИЙ ФОКУС",
        title: "Формируя стандарты эффективности нового десятилетия",
        subtitle:
          "Интеграция передовых инженерных практик, устойчивого развития и высокой скорости принятия решений",
        textBlocks: [
          {
            id: `${id}-tb1`,
            heading: "Масштаб охвата",
            content: "Готовность инфраструктуры к работе в режиме 24/7 в разных часовых поясах",
            badge: "GLOBAL",
          },
        ],
        images: [
          {
            id: `${id}-img1`,
            url: img.url,
            alt: img.label,
            caption: img.label,
            fit: "cover",
          },
        ],
        charts: [],
        style: {
          overlayOpacity: 0.62,
        },
        sources: defaultSource,
      };

    case "three-cards":
      return {
        id,
        order,
        layout: "three-cards",
        badge: "ТРИ ВЕКТОРА РАЗВИТИЯ",
        title: "Фундаментальные опоры предлагаемой модели",
        subtitle:
          "Сбалансированное развитие технологий, процессов и клиентской ценности",
        textBlocks: [
          {
            id: `${id}-tb1`,
            badge: "01 • СТРАТЕГИЯ",
            heading: "Точное целеполагание",
            content:
              "Привязка каждой продуктовой инициативы к прозрачным финансовым и операционным метрикам роста.",
          },
          {
            id: `${id}-tb2`,
            badge: "02 • ТЕХНОЛОГИИ",
            heading: "Модульная платформа",
            content:
              "Независимые микросервисы и автоматизированные конвейеры обработки данных без узких мест.",
          },
          {
            id: `${id}-tb3`,
            badge: "03 • ЭКОСИСТЕМА",
            heading: "Ценность для клиентов",
            content:
              "Высокий индекс удержания (NDR) за счёт персонализации сервиса и мгновенной обратной связи.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: defaultSource,
      };

    case "timeline":
      return {
        id,
        order,
        layout: "timeline",
        badge: "ДОРОЖНАЯ КАРТА ПРОЕКТА",
        title: "Этапы реализации и ключевые контрольные точки",
        subtitle:
          "Последовательный план запуска с управляемыми рисками и прозрачными сроками",
        textBlocks: [
          {
            id: `${id}-tb1`,
            badge: "Q1 • Старт",
            heading: "Аудит и проектирование",
            content:
              "Анализ текущей инфраструктуры, утверждение ТЗ и формирование рабочей группы.",
          },
          {
            id: `${id}-tb2`,
            badge: "Q2 • Ядро",
            heading: "Разработка и интеграция",
            content:
              "Развёртывание базовых модулей, настройка коннекторов и тестирование безопасности.",
          },
          {
            id: `${id}-tb3`,
            badge: "Q3 • Пилот",
            heading: "Опытная эксплуатация",
            content:
              "Запуск на фокус-группе, замер реальных KPI и калибровка пользовательских сценариев.",
          },
          {
            id: `${id}-tb4`,
            badge: "Q4 • Масштаб",
            heading: "Промышленный запуск",
            content:
              "Тиражирование решения на все подразделения и выход на плановую окупаемость.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: defaultSource,
      };

    case "chart-stats":
      return {
        id,
        order,
        layout: "chart-stats",
        badge: "АНАЛИТИКА И СТАТИСТИКА",
        title: "Динамика роста эффективности и целевые KPI",
        subtitle:
          "Сравнительные показатели производительности по этапам внедрения платформы",
        textBlocks: [
          {
            id: `${id}-tb1`,
            heading: "Аналитический вывод",
            content:
              "Наибольший прирост рентабельности достигается за счёт автоматизации сквозных кросс-функциональных процессов.",
          },
        ],
        images: [],
        charts: [
          {
            id: `${id}-chart1`,
            type: "bar",
            title: "Индекс операционной эффективности (%)",
            unit: "%",
            data: [
              { label: "База", value: 38 },
              { label: "Этап 1", value: 59 },
              { label: "Этап 2", value: 78 },
              { label: "Цель", value: 95 },
            ],
            stats: [
              { label: "Рост производительности", value: "+150%", trend: "к базовому уровню" },
              { label: "Снижение издержек", value: "-34%", trend: "OPEX экономия" },
              { label: "Срок окупаемости", value: "9 мес.", trend: "ROI 290%" },
            ],
          },
        ],
        style: {},
        sources: defaultSource,
      };

    case "closing":
    default:
      return {
        id,
        order,
        layout: "closing",
        badge: "ИТОГИ И СЛЕДУЮЩИЕ ШАГИ",
        title: "Готовы к переходу от стратегии к реализации",
        subtitle:
          "Ключевые решения для запуска первого этапа и синхронизации команд",
        textBlocks: [
          {
            id: `${id}-tb1`,
            badge: "ШАГ 01",
            heading: "Утверждение дорожной карты",
            content: "Фиксация рамок пилотного проекта и ключевых метрик успеха на 90 дней.",
          },
          {
            id: `${id}-tb2`,
            badge: "ШАГ 02",
            heading: "Запуск рабочей группы",
            content: "Назначение ответственных координаторов и подключение технического контура.",
          },
          {
            id: `${id}-tb3`,
            badge: "КОНТАКТЫ",
            heading: "Открытая сессия вопросов",
            content: "Готовы детально обсудить архитектуру, бюджет и индивидуальные условия.",
          },
        ],
        images: [
          {
            id: `${id}-img1`,
            url: img.url,
            alt: img.label,
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: defaultSource,
      };
  }
}
