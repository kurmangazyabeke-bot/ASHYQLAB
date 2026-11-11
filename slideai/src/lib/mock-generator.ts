import {
  GenerationConfig,
  Presentation,
  Slide,
  SlideLayoutType,
} from "@/types/presentation";
import { CURATED_AI_IMAGES, getStyleById } from "@/lib/styles";

/**
 * Полная ротация всех 8 типов макетов презентационного движка:
 * 1: title (Титульный слайд)
 * Промежуточные: text-image, chart-stats, three-cards, hero-photo, image-text, timeline
 * Последний: closing (Заключительный слайд)
 */
const MIDDLE_LAYOUT_ROTATION: SlideLayoutType[] = [
  "text-image",
  "chart-stats",
  "three-cards",
  "hero-photo",
  "image-text",
  "timeline",
];

function pickImageForSlide(index: number, config: GenerationConfig) {
  if (config.imageSource === "none") {
    return [];
  }
  if (
    config.imageSource === "upload" &&
    config.customImages &&
    config.customImages.length > 0
  ) {
    const customUrl = config.customImages[index % config.customImages.length];
    return [
      {
        id: `img-up-${index}`,
        url: customUrl,
        alt: config.topic,
        caption: "Пользовательское изображение",
        fit: "cover" as const,
      },
    ];
  }
  const preset = CURATED_AI_IMAGES[index % CURATED_AI_IMAGES.length];
  return [
    {
      id: `img-ai-${index}`,
      url: preset.url,
      alt: preset.label,
      caption: preset.label,
      fit: "cover" as const,
    },
  ];
}

export function generateMockPresentation(
  config: GenerationConfig
): Presentation {
  const count = Math.max(5, Math.min(20, config.slideCount || 8));
  const topic =
    config.topic.trim() || "Инновационная стратегия развития проекта";
  const audience = config.audience.trim() || "Профессиональная аудитория";
  const instructions = config.instructions.trim();
  const lang = config.language || "ru";
  const theme = getStyleById(config.styleId);
  const fontFamily = config.fontFamily || theme.defaultFont;

  const slides: Slide[] = [];

  for (let i = 0; i < count; i++) {
    const order = i + 1;
    const isFirst = i === 0;
    const isLast = i === count - 1;

    let layout: SlideLayoutType = isFirst
      ? "title"
      : isLast
      ? "closing"
      : MIDDLE_LAYOUT_ROTATION[(i - 1) % MIDDLE_LAYOUT_ROTATION.length];

    // Если выбрано "Без изображений", макет hero-photo заменяем на three-cards для идеальной вёрстки
    if (config.imageSource === "none" && layout === "hero-photo") {
      layout = "three-cards";
    }

    const images = pickImageForSlide(i, config);

    if (lang === "kk") {
      slides.push(
        buildKazakhEngineSlide(
          order,
          count,
          layout,
          topic,
          audience,
          instructions,
          images
        )
      );
    } else if (lang === "en") {
      slides.push(
        buildEnglishEngineSlide(
          order,
          count,
          layout,
          topic,
          audience,
          instructions,
          images
        )
      );
    } else {
      slides.push(
        buildRussianEngineSlide(
          order,
          count,
          layout,
          topic,
          audience,
          instructions,
          images
        )
      );
    }
  }

  const now = new Date().toISOString();
  return {
    id: `pres-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: topic,
    topic,
    instructions,
    audience,
    language: lang,
    styleId: theme.id,
    fontFamily,
    aspectRatio: "16:9",
    imageSource: config.imageSource || "ai",
    slideCount: count,
    slides,
    createdAt: now,
    updatedAt: now,
    category: `${theme.name} • ${lang.toUpperCase()}`,
  };
}

function buildRussianEngineSlide(
  order: number,
  total: number,
  layout: SlideLayoutType,
  topic: string,
  audience: string,
  instructions: string,
  images: Slide["images"]
): Slide {
  const id = `slide-${Date.now()}-${order}`;
  const chartTypes: ("bar" | "donut" | "progress")[] = [
    "bar",
    "donut",
    "progress",
  ];
  const chartType = chartTypes[order % chartTypes.length];

  const sources = [
    {
      id: `${id}-src`,
      title: `Аналитический отчёт по направлению «${topic.slice(0, 48)}»`,
      organization: "SlideAI Research Hub",
      year: "2026",
    },
  ];

  if (layout === "title") {
    return {
      id,
      order,
      layout: "title",
      badge: `SLIDEAI ENGINE • ${audience.toUpperCase().slice(0, 32)}`,
      title: topic,
      subtitle:
        instructions ||
        `Комплексная стратегия, ключевые показатели и план действий для сегмента «${audience}»`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01",
          heading: "Структурированный подход",
          content: "Аналитика, архитектура решения и проверяемые метрики",
        },
        {
          id: `${id}-tb2`,
          badge: "02",
          heading: "Целевой фокус",
          content: `Адаптировано под приоритеты аудитории: ${audience}`,
        },
      ],
      images,
      charts: [],
      style: {},
      sources,
      speakerNotes: `Вступительный слайд по теме «${topic}».`,
    };
  }

  if (layout === "closing") {
    return {
      id,
      order,
      layout: "closing",
      badge: `ИТОГИ • СЛАЙД ${order} ИЗ ${total}`,
      title: `Ключевые выводы и старт проекта «${topic.slice(0, 56)}»`,
      subtitle:
        "Переход от стратегического планирования к измеримым практическим результатам",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "ШАГ 01",
          heading: "Согласование рамок",
          content:
            "Утверждение приоритетных KPI и дорожной карты пилотного запуска на ближайшие 30 дней.",
        },
        {
          id: `${id}-tb2`,
          badge: "ШАГ 02",
          heading: "Проектная команда",
          content: `Синхронизация ответственных лидеров со стороны «${audience.slice(0, 36)}».`,
        },
        {
          id: `${id}-tb3`,
          badge: "ШАГ 03",
          heading: "Контроль результата",
          content:
            "Ежемесячный трекинг метрик эффективности и масштабирование успешных практик.",
        },
      ],
      images,
      charts: [],
      style: {},
      sources,
      speakerNotes: "Подведите итоги и перейдите к ответам на вопросы.",
    };
  }

  if (layout === "chart-stats") {
    return {
      id,
      order,
      layout: "chart-stats",
      badge: `СТАТИСТИКА И KPI • ${order}/${total}`,
      title: "Количественная оценка эффективности и целевые метрики",
      subtitle: `Прогноз динамики ключевых индикаторов в рамках инициативы «${topic.slice(0, 55)}»`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          heading: "Ключевой аналитический вывод",
          content:
            instructions ||
            "Системная автоматизация и контроль качества обеспечивают кратное ускорение рабочих циклов.",
        },
      ],
      images: [],
      charts: [
        {
          id: `${id}-chart`,
          type: chartType,
          title: "Динамика целевых показателей по этапам (%)",
          unit: "%",
          data: [
            { label: "Старт", value: 36 },
            { label: "Пилот", value: 58 },
            { label: "Развитие", value: 79 },
            { label: "Цель", value: 96 },
          ],
          stats: [
            { label: "Рост эффективности", value: "+165%", trend: "к базовому уровню" },
            { label: "Скорость процессов", value: "3.4x", trend: "ускорение цикла" },
            { label: "Точность прогноза", value: "96.8%", trend: "подтверждено" },
          ],
        },
      ],
      style: {},
      sources,
    };
  }

  if (layout === "three-cards") {
    return {
      id,
      order,
      layout: "three-cards",
      badge: `КЛЮЧЕВЫЕ БЛОКИ • ${order}/${total}`,
      title: "Три стратегических направления реализации",
      subtitle: `Фундаментальные опоры развития по теме «${topic.slice(0, 58)}»`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01 • СТРАТЕГИЯ",
          heading: "Целевая архитектура",
          content:
            "Чёткая синхронизация бизнес-целей, ресурсного плана и критериев качества на каждом участке.",
        },
        {
          id: `${id}-tb2`,
          badge: "02 • ТЕХНОЛОГИИ",
          heading: "Инструменты и данные",
          content:
            "Использование современных аналитических контуров для снижения ручных операций и ошибок.",
        },
        {
          id: `${id}-tb3`,
          badge: "03 • АУДИТОРИЯ",
          heading: "Ценность и масштаб",
          content: `Максимальное удобство, прозрачность и измеримая выгода для сегмента «${audience.slice(0, 35)}».`,
        },
      ],
      images: [],
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "timeline") {
    return {
      id,
      order,
      layout: "timeline",
      badge: `ТАЙМЛАЙН • ${order}/${total}`,
      title: "Поэтапная дорожная карта внедрения и масштабирования",
      subtitle:
        "Последовательность контрольных вех от первичного аудита до выхода на плановые показатели",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "ЭТАП 01",
          heading: "Аудит и дизайн",
          content:
            "Сбор исходных данных, фиксация требований и подготовка архитектуры проекта.",
        },
        {
          id: `${id}-tb2`,
          badge: "ЭТАП 02",
          heading: "Пилотный контур",
          content:
            "Запуск базового функционала на фокус-группе и замер первых показателей.",
        },
        {
          id: `${id}-tb3`,
          badge: "ЭТАП 03",
          heading: "Оптимизация",
          content:
            "Калибровка процессов на основе обратной связи и обучение ключевых команд.",
        },
        {
          id: `${id}-tb4`,
          badge: "ЭТАП 04",
          heading: "Масштабирование",
          content:
            "Полномасштабное развёртывание и достижение целевой рентабельности (ROI).",
        },
      ],
      images: [],
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "hero-photo") {
    return {
      id,
      order,
      layout: "hero-photo",
      badge: `ВИДЕНИЕ И МАСШТАБ • ${order}/${total}`,
      title: `Новый стандарт качества в направлении «${topic.slice(0, 52)}»`,
      subtitle:
        instructions ||
        "Объединяем передовые технологии, выверенные процессы и стратегическое лидерство",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "ПРИОРИТЕТ",
          heading: "Устойчивое конкурентное преимущество",
          content: `Создано с учётом высоких стандартов сегмента «${audience.slice(0, 40)}»`,
        },
      ],
      images,
      charts: [],
      style: { overlayOpacity: 0.62 },
      sources,
    };
  }

  // text-image or image-text
  return {
    id,
    order,
    layout,
    badge: `АНАЛИТИКА И РЕШЕНИЯ • ${order}/${total}`,
    title:
      layout === "text-image"
        ? `Предпосылки и архитектура: ${topic.slice(0, 46)}`
        : "Операционная надёжность и практическая ценность",
    subtitle: `Ключевые аргументы и факторы успеха для аудитории «${audience.slice(0, 42)}»`,
    textBlocks: [
      {
        id: `${id}-tb1`,
        badge: "01",
        heading: "Повышение скорости процессов",
        content:
          "Устранение узких мест и сокращение времени согласования ключевых этапов в 2.5 раза.",
      },
      {
        id: `${id}-tb2`,
        badge: "02",
        heading: "Прозрачность и управляемость",
        content:
          "Наглядные дашборды и объективные индикаторы состояния проекта в реальном времени.",
      },
      {
        id: `${id}-tb3`,
        badge: "03",
        heading: "Гибкая адаптация",
        content:
          instructions
            ? instructions.slice(0, 110)
            : "Модульная структура легко масштабируется под новые задачи без перестройки ядра.",
      },
    ],
    images,
    charts: [],
    style: {},
    sources,
  };
}

function buildKazakhEngineSlide(
  order: number,
  total: number,
  layout: SlideLayoutType,
  topic: string,
  audience: string,
  instructions: string,
  images: Slide["images"]
): Slide {
  const id = `slide-${Date.now()}-${order}`;
  const sources = [
    {
      id: `${id}-src`,
      title: `«${topic.slice(0, 45)}» бойынша салалық аналитикалық шолу`,
      organization: "SlideAI Research KZ",
      year: "2026",
    },
  ];

  if (layout === "title") {
    return {
      id,
      order,
      layout: "title",
      badge: `SLIDEAI ENGINE • ${audience.toUpperCase().slice(0, 30)}`,
      title: topic,
      subtitle:
        instructions ||
        `«${audience}» аудиториясына арналған кешенді стратегия, көрсеткіштер және іске асыру жоспары`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01",
          heading: "Жүйелі талдау",
          content: "Нақты деректерге негізделген құрылымдық шешімдер мен KPI",
        },
        {
          id: `${id}-tb2`,
          badge: "02",
          heading: "Практикалық нәтиже",
          content: "Тиімділікті арттыру және заманауи технологиялық стандарттар",
        },
      ],
      images,
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "closing") {
    return {
      id,
      order,
      layout: "closing",
      badge: `ҚОРЫТЫНДЫ • СЛАЙД ${order}/${total}`,
      title: `Қорытынды түйін және келесі қадамдар: ${topic.slice(0, 45)}`,
      subtitle: "Стратегиялық жоспардан нақты іске асыру кезеңіне көшу",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01 ҚАДАМ",
          heading: "Жоспарды бекіту",
          content: "Басым бағыттар мен алғашқы 30 күндік пилоттық мақсаттарды келісу.",
        },
        {
          id: `${id}-tb2`,
          badge: "02 ҚАДАМ",
          heading: "Жұмыс тобы",
          content: `«${audience.slice(0, 32)}» өкілдерімен бірлескен үйлестіру тобын құру.`,
        },
        {
          id: `${id}-tb3`,
          badge: "03 ҚАДАМ",
          heading: "Нәтиже мониторингі",
          content: "Тиімділік индикаторларын тұрақты бақылау және жобаны масштабтау.",
        },
      ],
      images,
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "chart-stats") {
    return {
      id,
      order,
      layout: "chart-stats",
      badge: `СТАТИСТИКА ЖӘНЕ KPI • ${order}/${total}`,
      title: "Негізгі тиімділік көрсеткіштері мен өсім динамикасы",
      subtitle: `«${topic.slice(0, 50)}» жобасының сандық және сапалық әсері`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          heading: "Аналитикалық қорытынды",
          content:
            "Цифрландыру мен автоматтандыру операциялық шығындарды азайтып, өнімділікті еселейді.",
        },
      ],
      images: [],
      charts: [
        {
          id: `${id}-chart`,
          type: "bar",
          title: "Кезеңдер бойынша тиімділік өсімі (%)",
          unit: "%",
          data: [
            { label: "Бастапқы", value: 38 },
            { label: "1-кезең", value: 61 },
            { label: "2-кезең", value: 82 },
            { label: "Мақсат", value: 97 },
          ],
          stats: [
            { label: "Тиімділік өсімі", value: "+170%", trend: "жоспардан жоғары" },
            { label: "Цикл жылдамдығы", value: "3.2x", trend: "уақыт үнемдеу" },
            { label: "Сапа деңгейі", value: "98.1%", trend: "расталған" },
          ],
        },
      ],
      style: {},
      sources,
    };
  }

  if (layout === "three-cards") {
    return {
      id,
      order,
      layout: "three-cards",
      badge: `НЕГІЗГІ БАҒЫТТАР • ${order}/${total}`,
      title: "Жобаны дамытудың үш стратегиялық тірегі",
      subtitle: "Технология, басқару сапасы және аудиторияға арналған құндылық",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01 • СТРАТЕГИЯ",
          heading: "Айқын мақсаттар",
          content:
            "Барлық процестерді нақты экономикалық және сапалық көрсеткіштермен байланыстыру.",
        },
        {
          id: `${id}-tb2`,
          badge: "02 • ТЕХНОЛОГИЯ",
          heading: "Цифрлық ядро",
          content:
            "Заманауи аналитикалық құралдар мен қауіпсіз интеграциялық архитектура.",
        },
        {
          id: `${id}-tb3`,
          badge: "03 • ҚҰНДЫЛЫҚ",
          heading: "Тұрақты даму",
          content: `«${audience.slice(0, 34)}» сұранысына толық сай келетін сапалы шешім.`,
        },
      ],
      images: [],
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "timeline") {
    return {
      id,
      order,
      layout: "timeline",
      badge: `ЖОЛ КАРТАСЫ • ${order}/${total}`,
      title: "Іске асыру кезеңдері мен бақылау нүктелері",
      subtitle: "Дайындықтан бастап толық өндірістік қуатқа шығу жоспары",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "1-КЕЗЕҢ",
          heading: "Талдау және жобалау",
          content: "Ағымдағы процестерді зерттеу және техникалық талаптарды бекіту.",
        },
        {
          id: `${id}-tb2`,
          badge: "2-КЕЗЕҢ",
          heading: "Пилоттық іске қосу",
          content: "Негізгі модульдерді сынақтан өткізу және алғашқы метрикаларды өлшеу.",
        },
        {
          id: `${id}-tb3`,
          badge: "3-КЕЗЕҢ",
          heading: "Жетілдіру",
          content: "Кері байланыс негізінде оңтайландыру және командаларды оқыту.",
        },
        {
          id: `${id}-tb4`,
          badge: "4-КЕЗЕҢ",
          heading: "Толық масштабтау",
          content: "Жобаны барлық бөлімшелерге тарату және жоспарлы ROI-ға қол жеткізу.",
        },
      ],
      images: [],
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "hero-photo") {
    return {
      id,
      order,
      layout: "hero-photo",
      badge: `БОЛАШАҚ КӨРІНІСІ • ${order}/${total}`,
      title: `«${topic.slice(0, 50)}» бағытындағы жаңа сапа стандарты`,
      subtitle:
        instructions ||
        "Озық тәжірибе, зияткерлік технологиялар және ұзақ мерзімді тұрақтылық",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "БАСЫМДЫҚ",
          heading: "Стратегиялық көшбасшылық",
          content: "Жоғары бәсекеге қабілеттілік пен сенімді инфрақұрылым",
        },
      ],
      images,
      charts: [],
      style: { overlayOpacity: 0.62 },
      sources,
    };
  }

  return {
    id,
    order,
    layout,
    badge: `ТАЛДАУ ЖӘНЕ ШЕШІМ • ${order}/${total}`,
    title: `Өзекті мәселелер мен тиімді тетіктер: ${topic.slice(0, 42)}`,
    subtitle: `«${audience.slice(0, 40)}» үшін негізгі артықшылықтар мен мүмкіндіктер`,
    textBlocks: [
      {
        id: `${id}-tb1`,
        badge: "01",
        heading: "Жоғары жылдамдық пен дәлдік",
        content: "Негізгі операциялық циклдерді автоматтандыру арқылы уақытты үнемдеу.",
      },
      {
        id: `${id}-tb2`,
        badge: "02",
        heading: "Ашық аналитикалық бақылау",
        content: "Нақты уақыт режиміндегі көрсеткіштер мен есептілік жүйесі.",
      },
      {
        id: `${id}-tb3`,
        badge: "03",
        heading: "Икемді бейімделу",
        content:
          instructions
            ? instructions.slice(0, 105)
            : "Нарық талаптарына сәйкес модульдерді оңай кеңейту мүмкіндігі.",
      },
    ],
    images,
    charts: [],
    style: {},
    sources,
  };
}

function buildEnglishEngineSlide(
  order: number,
  total: number,
  layout: SlideLayoutType,
  topic: string,
  audience: string,
  instructions: string,
  images: Slide["images"]
): Slide {
  const id = `slide-${Date.now()}-${order}`;
  const sources = [
    {
      id: `${id}-src`,
      title: `Industry Benchmark & Strategic Analysis: ${topic.slice(0, 42)}`,
      organization: "SlideAI Global Research",
      year: "2026",
    },
  ];

  if (layout === "title") {
    return {
      id,
      order,
      layout: "title",
      badge: `SLIDEAI ENGINE • ${audience.toUpperCase().slice(0, 32)}`,
      title: topic,
      subtitle:
        instructions ||
        `Executive strategy, validated performance metrics, and implementation roadmap for ${audience}`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01",
          heading: "Data-Driven Architecture",
          content: "Structured insights backed by measurable operational KPIs",
        },
        {
          id: `${id}-tb2`,
          badge: "02",
          heading: "Stakeholder Alignment",
          content: `Tailored specifically for ${audience}`,
        },
      ],
      images,
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "closing") {
    return {
      id,
      order,
      layout: "closing",
      badge: `CONCLUSION • SLIDE ${order}/${total}`,
      title: `Key Takeaways & Next Steps: ${topic.slice(0, 48)}`,
      subtitle: "Transitioning from strategic alignment to disciplined execution",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "STEP 01",
          heading: "Scope Approval",
          content: "Confirm Phase 1 pilot objectives and 90-day success benchmarks.",
        },
        {
          id: `${id}-tb2`,
          badge: "STEP 02",
          heading: "Working Group",
          content: `Align core leads across ${audience.slice(0, 35)} on governance.`,
        },
        {
          id: `${id}-tb3`,
          badge: "STEP 03",
          heading: "Scale & Review",
          content: "Track live ROI telemetry and expand deployment across units.",
        },
      ],
      images,
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "chart-stats") {
    return {
      id,
      order,
      layout: "chart-stats",
      badge: `PERFORMANCE METRICS • ${order}/${total}`,
      title: "Quantifiable Impact & Efficiency Trajectory",
      subtitle: `Projected benchmark improvements across ${topic.slice(0, 50)}`,
      textBlocks: [
        {
          id: `${id}-tb1`,
          heading: "Key Analytical Insight",
          content:
            "End-to-end workflow orchestration unlocks compounding productivity gains within two quarters.",
        },
      ],
      images: [],
      charts: [
        {
          id: `${id}-chart`,
          type: "bar",
          title: "Operational Performance Index (%)",
          unit: "%",
          data: [
            { label: "Baseline", value: 39 },
            { label: "Phase 1", value: 62 },
            { label: "Phase 2", value: 83 },
            { label: "Target", value: 97 },
          ],
          stats: [
            { label: "Efficiency Gain", value: "+185%", trend: "vs baseline" },
            { label: "Cycle Velocity", value: "3.6x", trend: "faster delivery" },
            { label: "Accuracy Rate", value: "98.5%", trend: "verified SLA" },
          ],
        },
      ],
      style: {},
      sources,
    };
  }

  if (layout === "three-cards") {
    return {
      id,
      order,
      layout: "three-cards",
      badge: `CORE PILLARS • ${order}/${total}`,
      title: "Three Foundational Pillars of Execution",
      subtitle: "Combining resilient technology, governance, and user-centric value",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "01 • STRATEGY",
          heading: "Precision Alignment",
          content:
            "Every milestone maps directly to measurable revenue, cost, or quality outcomes.",
        },
        {
          id: `${id}-tb2`,
          badge: "02 • ARCHITECTURE",
          heading: "Modular Platform",
          content:
            "Cloud-native, interoperable components built for rapid integration without lock-in.",
        },
        {
          id: `${id}-tb3`,
          badge: "03 • EXPERIENCE",
          heading: "Stakeholder Value",
          content: `Intuitive workflows engineered around the daily priorities of ${audience.slice(0, 32)}.`,
        },
      ],
      images: [],
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "timeline") {
    return {
      id,
      order,
      layout: "timeline",
      badge: `ROADMAP • ${order}/${total}`,
      title: "Phased Implementation & Rollout Schedule",
      subtitle: "De-risked delivery milestones from discovery to enterprise scale",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "PHASE 01",
          heading: "Discovery & Audit",
          content: "Baseline assessment, architecture blueprint, and stakeholder sign-off.",
        },
        {
          id: `${id}-tb2`,
          badge: "PHASE 02",
          heading: "Controlled Pilot",
          content: "Core deployment with initial cohort and real-time telemetry validation.",
        },
        {
          id: `${id}-tb3`,
          badge: "PHASE 03",
          heading: "Optimization",
          content: "Workflow tuning, security hardening, and team enablement workshops.",
        },
        {
          id: `${id}-tb4`,
          badge: "PHASE 04",
          heading: "Full-Scale Rollout",
          content: "Organization-wide expansion and continuous ROI governance.",
        },
      ],
      images: [],
      charts: [],
      style: {},
      sources,
    };
  }

  if (layout === "hero-photo") {
    return {
      id,
      order,
      layout: "hero-photo",
      badge: `STRATEGIC VISION • ${order}/${total}`,
      title: `Setting the Next Benchmark in ${topic.slice(0, 50)}`,
      subtitle:
        instructions ||
        "Pairing bold innovation with deterministic, enterprise-grade execution",
      textBlocks: [
        {
          id: `${id}-tb1`,
          badge: "FOCUS",
          heading: "Built for Long-Term Leadership",
          content: `Designed for high-impact adoption across ${audience.slice(0, 38)}`,
        },
      ],
      images,
      charts: [],
      style: { overlayOpacity: 0.62 },
      sources,
    };
  }

  return {
    id,
    order,
    layout,
    badge: `STRATEGIC INSIGHTS • ${order}/${total}`,
    title: `Operational Excellence: ${topic.slice(0, 48)}`,
    subtitle: `Addressing core opportunities and priorities for ${audience.slice(0, 42)}`,
    textBlocks: [
      {
        id: `${id}-tb1`,
        badge: "01",
        heading: "Accelerated Turnaround",
        content: "Eliminates manual handoffs and compresses execution cycles by over 60%.",
      },
      {
        id: `${id}-tb2`,
        badge: "02",
        heading: "End-to-End Observability",
        content: "Unified telemetry dashboards provide instant visibility into every KPI.",
      },
      {
        id: `${id}-tb3`,
        badge: "03",
        heading: "Adaptive Governance",
        content:
          instructions
            ? instructions.slice(0, 110)
            : "Seamless integration with existing enterprise infrastructure and security policies.",
      },
    ],
    images,
    charts: [],
    style: {},
    sources,
  };
}
