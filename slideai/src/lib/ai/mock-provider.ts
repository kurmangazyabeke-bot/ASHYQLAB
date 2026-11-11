import {
  AlemGeneratedSlide,
  AlemPresentationPayload,
  GeneratePresentationRequest,
  RegenerateSingleSlideRequest,
} from "@/lib/ai/schemas";
import { SlideLayoutType } from "@/types/presentation";

/**
 * Качественная ротация макетов без неподтверждённой статистики (без выдуманных цифр)
 */
const QUALITATIVE_LAYOUT_SEQUENCE: SlideLayoutType[] = [
  "text-image",
  "three-cards",
  "image-text",
  "hero-photo",
  "timeline",
  "three-cards",
  "text-image",
];

/**
 * Извлекает явно переданные пользователем числовые пары (например, "Q1=25, Q2=45, Q3=70")
 * для построения программной диаграммы chart-stats без выдумывания статистики.
 */
function extractUserProvidedChartData(
  instructions: string
): Array<{ label: string; value: number }> {
  if (!instructions) return [];
  const regex =
    /([A-Za-zА-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ0-9][\wА-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ\s.-]{0,24}?)\s*[:=]\s*(\d+(?:\.\d+)?)/g;
  const items: Array<{ label: string; value: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(instructions)) !== null && items.length < 6) {
    const label = match[1].trim().slice(0, 28);
    const value = Number(match[2]);
    if (label.length >= 1 && Number.isFinite(value) && value >= 0 && value <= 1_000_000) {
      items.push({ label, value });
    }
  }
  return items.length >= 2 ? items : [];
}

/**
 * Mock AI Provider для демонстрационного режима (когда API-ключи ALEM Plus не заданы)
 * и для сквозного тестирования конвейера генерации.
 *
 * Строго соблюдает правила:
 * - Возвращает валидный структурированный JSON со всеми обязательными полями
 * - Не возвращает HTML
 * - Не выдумывает статистику, проценты, научные исследования или фальшивые источники
 * - Генерирует полноценное развёрнутое содержание на русском, казахском и английском языках
 */
export async function generateWithMockAlemProvider(
  req: GeneratePresentationRequest
): Promise<AlemPresentationPayload> {
  const count = Math.max(5, Math.min(20, req.slideCount || 8));
  const topic = req.topic.trim();
  const audience = req.audience.trim() || "Профессиональная аудитория";
  const instructions = req.instructions.trim();

  if (req.language === "kk") {
    return buildKazakhDemoPayload(topic, audience, instructions, count);
  }
  if (req.language === "en") {
    return buildEnglishDemoPayload(topic, audience, instructions, count);
  }
  return buildRussianDemoPayload(topic, audience, instructions, count);
}

function buildRussianDemoPayload(
  topic: string,
  audience: string,
  instructions: string,
  count: number
): AlemPresentationPayload {
  const slides: AlemGeneratedSlide[] = [];
  const outlineSummary: string[] = [];

  const thematicModules = [
    {
      badge: "ДЕМО • КОНТЕКСТ И АКТУАЛЬНОСТЬ",
      title: `Предметный контекст и значимость темы: ${topic.slice(0, 56)}`,
      subtitle: `Ключевые факторы, определяющие внимание со стороны сегмента «${audience.slice(0, 55)}»`,
      blocks: [
        {
          badge: "01",
          heading: "Трансформация подходов",
          body: `Современное развитие направления «${topic.slice(0, 60)}» требует перехода от разрозненных действий к целостной методологии и прозрачной координации процессов.`,
        },
        {
          badge: "02",
          heading: "Запрос целевой аудитории",
          body: `Для аудитории «${audience.slice(0, 50)}» первостепенное значение имеют предсказуемость результата, понятная логика решений и снижение операционной неопределённости.`,
        },
        {
          badge: "03",
          heading: "Практический фокус",
          body: instructions
            ? `Учтён ключевой вектор задачи: ${instructions.slice(0, 180)}`
            : "Приоритет отдаётся воспроизводимым практикам, которые можно внедрять поэтапно без нарушения текущей деятельности.",
        },
      ],
      imagePrompt: `Modern architectural editorial illustration representing ${topic}, clean geometric composition, soft studio lighting, widescreen 16:9, no text`,
      speakerNotes: `Раскройте предпосылки выбора темы «${topic}» и объясните, почему она важна именно для аудитории «${audience}» сегодня.`,
    },
    {
      badge: "ДЕМО • ТРИ ОПОРНЫХ НАПРАВЛЕНИЯ",
      title: "Фундаментальные составляющие системного подхода",
      subtitle: "Взаимосвязь методологии, инструментов реализации и культуры взаимодействия",
      blocks: [
        {
          badge: "01 • МЕТОДОЛОГИЯ",
          heading: "Чёткая структура целей",
          body: "Формулирование ясных критериев качества и разграничение зон ответственности позволяют синхронизировать работу всех участников инициативы.",
        },
        {
          badge: "02 • ИНСТРУМЕНТЫ",
          heading: "Технологическая и процессная база",
          body: "Опора на стандартизированные рабочие контуры снижает долю ручных согласований и обеспечивает преемственность знаний внутри команды.",
        },
        {
          badge: "03 • ЦЕННОСТЬ",
          heading: "Ориентация на пользователя",
          body: `Каждое проектное решение проверяется через призму реального удобства и практической пользы для представителей сегмента «${audience.slice(0, 42)}».`,
        },
      ],
      imagePrompt: `Minimalist three-pillar conceptual 3D sculpture in glass and brushed metal symbolizing strategy, technology and people, widescreen 16:9, no text`,
      speakerNotes: "Последовательно представьте три столпа концепции, подчеркнув, что устойчивый результат достигается только при их балансе.",
    },
    {
      badge: "ДЕМО • АРХИТЕКТУРА И МЕХАНИКА",
      title: "Организация рабочих процессов и взаимодействие элементов",
      subtitle: "Как выстраивается согласованная работа от постановки задачи до получения результата",
      blocks: [
        {
          badge: "A",
          heading: "Единый информационный контур",
          body: "Структурированный обмен данными устраняет дублирование функций и помогает принимать взвешенные решения на основе актуальной картины.",
        },
        {
          badge: "B",
          heading: "Модульный принцип развития",
          body: "Независимость функциональных блоков позволяет обновлять отдельные участки системы и адаптировать их под новые требования без перестройки всей базы.",
        },
        {
          badge: "C",
          heading: "Контроль качества на каждом шаге",
          body: "Встроенные точки проверки помогают своевременно выявлять узкие места и корректировать курс до возникновения существенных рисков.",
        },
      ],
      imagePrompt: `Clean isometric system workflow diagram aesthetic with glowing pathways and modular nodes, futuristic studio environment, 16:9, no text`,
      speakerNotes: "Объясните внутреннюю механику работы: почему модульность защищает проект от устаревания и упрощает масштабирование.",
    },
    {
      badge: "ДЕМО • СТРАТЕГИЧЕСКОЕ ВИДЕНИЕ",
      title: `Долгосрочная перспектива развития в сфере «${topic.slice(0, 52)}»`,
      subtitle: "Создание устойчивой среды, способной адаптироваться к будущим вызовам без потери качества",
      blocks: [
        {
          badge: "ФОКУС",
          heading: "Культура непрерывного совершенствования",
          body: "Сочетание стратегической дисциплины и открытости к обратной связи формирует долгосрочное преимущество в динамичной среде.",
        },
      ],
      imagePrompt: `Wide cinematic architectural horizon at dawn symbolizing long-term strategic vision for ${topic}, high contrast, atmospheric depth, 16:9, no text`,
      speakerNotes: "Сделайте эмоциональный и смысловой акцент на долгосрочном видении проекта.",
    },
    {
      badge: "ДЕМО • ЭТАПЫ РЕАЛИЗАЦИИ",
      title: "Логическая последовательность внедрения инициативы",
      subtitle: "Пошаговый маршрут от первичной диагностики до устойчивой регулярной практики",
      blocks: [
        {
          badge: "ЭТАП 01",
          heading: "Диагностика и целеполагание",
          body: "Анализ текущего состояния, уточнение запросов заинтересованных сторон и фиксация базовых рамок проекта.",
        },
        {
          badge: "ЭТАП 02",
          heading: "Проектирование и подготовка",
          body: "Разработка целевой схемы процессов, подготовка регламентов и распределение ролей в рабочей группе.",
        },
        {
          badge: "ЭТАП 03",
          heading: "Пилотная апробация",
          body: "Проверка выбранных решений на ограниченном контуре, сбор качественной обратной связи и тонкая настройка.",
        },
        {
          badge: "ЭТАП 04",
          heading: "Масштабирование и развитие",
          body: "Перенос успешных наработок на все целевые участки и закрепление регулярного цикла улучшений.",
        },
      ],
      imagePrompt: `Stepped architectural pathway with soft illuminated milestones leading forward, clean modern studio render, 16:9, no text`,
      speakerNotes: "Пройдитесь по четырём этапам дорожной карты, обратив внимание на важность пилотной апробации перед масштабированием.",
    },
    {
      badge: "ДЕМО • УПРАВЛЕНИЕ РИСКАМИ",
      title: "Факторы устойчивости и предупреждение типовых ограничений",
      subtitle: "Проактивные меры для сохранения управляемости и высокого качества исполнения",
      blocks: [
        {
          badge: "01 • РЕСУРСЫ",
          heading: "Разумная приоритизация",
          body: "Концентрация усилий на наиболее значимых задачах предотвращает распыление внимания команды на второстепенные детали.",
        },
        {
          badge: "02 • КОММУНИКАЦИИ",
          heading: "Прозрачность договорённостей",
          body: "Регулярная синхронизация ожиданий со стейкхолдерами исключает разночтения при оценке промежуточных итогов.",
        },
        {
          badge: "03 • АДАПТАЦИЯ",
          heading: "Поддержка при переходе",
          body: "Понятные инструкции и методическое сопровождение помогают участникам быстро освоить обновлённый порядок работы.",
        },
      ],
      imagePrompt: `Balanced geometric shield and structural equilibrium abstract art, calm sapphire and slate palette, 16:9, no text`,
      speakerNotes: "Покажите зрелость подхода: мы заранее учитываем организационные и коммуникационные риски.",
    },
  ];

  for (let i = 0; i < count; i++) {
    const order = i + 1;
    const isFirst = i === 0;
    const isLast = i === count - 1;

    if (isFirst) {
      outlineSummary.push(`Титульный обзор темы «${topic.slice(0, 60)}»`);
      slides.push({
        title: topic.slice(0, 110),
        subtitle: instructions
          ? `Демонстрационная концепция: ${instructions.slice(0, 150)}`
          : `Системный обзор концепции, архитектуры и этапов реализации для аудитории «${audience.slice(0, 60)}»`,
        slideType: "title",
        badge: "ДЕМО-РЕЖИМ • SLIDEAI STUDIO",
        content: [
          {
            badge: "01",
            heading: "Структурированная концепция",
            body: "Последовательное раскрытие ключевых идей, механизмов реализации и практических шагов без вымышленных цифр.",
          },
          {
            badge: "02",
            heading: "Фокус на аудитории",
            body: `Содержание выстроено с учётом задач и профессиональных интересов сегмента «${audience.slice(0, 55)}».`,
          },
        ],
        imagePrompt: `Hero editorial key visual for presentation about ${topic}, refined lighting, modern futuristic composition, 16:9 aspect ratio, no text`,
        speakerNotes: `Приветствуйте слушателей. Сообщите, что презентация подготовлена в демонстрационном режиме SlideAI по теме «${topic}».`,
        sources: [
          {
            title: "Методологический каркас проекта (Демонстрационный режим без внешних API)",
            organization: "SlideAI Demo Engine",
          },
        ],
      });
      continue;
    }

    if (isLast) {
      outlineSummary.push("Итоговые выводы и практические следующие шаги");
      slides.push({
        title: `Ключевые выводы и следующие шаги: ${topic.slice(0, 62)}`,
        subtitle: "Переход от концептуального согласования к организованной практической работе",
        slideType: "closing",
        badge: `ДЕМО • ЗАКЛЮЧЕНИЕ (${order}/${count})`,
        content: [
          {
            badge: "ШАГ 01",
            heading: "Фиксация приоритетов",
            body: "Совместное утверждение ключевых целей, границ первого этапа и ожидаемых качественных результатов.",
          },
          {
            badge: "ШАГ 02",
            heading: "Формирование рабочей группы",
            body: `Распределение ролей и настройка регулярного контура взаимодействия с представителями «${audience.slice(0, 42)}».`,
          },
          {
            badge: "ШАГ 03",
            heading: "Запуск пилотного цикла",
            body: "Переход к практической проверке решений на выбранном участке с последующей оценкой эффективности.",
          },
        ],
        imagePrompt: `Clean uplifting architectural atrium symbolizing completion, clarity and collaboration, widescreen 16:9, no text`,
        speakerNotes: "Подведите итог выступления, выделите три конкретных следующих шага и пригласите аудиторию к обсуждению.",
        sources: [
          {
            title: "Итоговое резюме демонстрационной модели (Режим «Демо»)",
            organization: "SlideAI Demo Engine",
          },
        ],
      });
      continue;
    }

    const userChartItems = extractUserProvidedChartData(instructions);
    if (userChartItems.length >= 2 && i === Math.min(count - 2, 3)) {
      const chartSlideTitle = `Целевые показатели и динамика (по данным пользователя)`;
      outlineSummary.push(chartSlideTitle);
      slides.push({
        title: chartSlideTitle,
        subtitle: `Программная визуализация параметров, указанных в задании к презентации`,
        slideType: "chart-stats",
        badge: `ДЕМО • ПРОГРАММНАЯ ДИАГРАММА • ${order}/${count}`,
        content: [
          {
            badge: "ДАННЫЕ",
            heading: "Опора на исходные показатели",
            body: "Диаграмма построена программно в векторном формате строго на основе числовых параметров, переданных автором презентации.",
          },
          {
            badge: "ТОЧНОСТЬ",
            heading: "Редактируемая структура",
            body: "Все категории и значения остаются интерактивными в редакторе и экспортируются в нативные диаграммы PowerPoint.",
          },
        ],
        chart: {
          type: "bar",
          title: `Параметры: ${topic.slice(0, 60)}`,
          unit: "",
          data: userChartItems,
        },
        imagePrompt: `Programmatic vector chart placeholder for ${topic}, clean minimal background, 16:9, no text`,
        speakerNotes:
          "Прокомментируйте ключевые значения на программной диаграмме, опираясь на переданные исходные показатели.",
        sources: [
          {
            title: "Исходные показатели из проектного задания пользователя",
            organization: "Внутренние данные автора",
          },
        ],
      });
      continue;
    }

    const mod = thematicModules[(i - 1) % thematicModules.length];
    const layout =
      QUALITATIVE_LAYOUT_SEQUENCE[(i - 1) % QUALITATIVE_LAYOUT_SEQUENCE.length];

    const blocksForLayout =
      layout === "hero-photo"
        ? mod.blocks.slice(0, 1)
        : layout === "timeline"
        ? thematicModules[4].blocks
        : mod.blocks.slice(0, 3);

    const slideTitle =
      i > thematicModules.length
        ? `${mod.title.slice(0, 88)} (Аспект ${i})`
        : mod.title;

    outlineSummary.push(slideTitle.slice(0, 120));

    slides.push({
      title: slideTitle,
      subtitle: mod.subtitle,
      slideType: layout,
      badge: `${mod.badge} • ${order}/${count}`,
      content: blocksForLayout,
      imagePrompt: mod.imagePrompt,
      speakerNotes: mod.speakerNotes,
      sources: [
        {
          title: "Качественный аналитический обзор предметной области (Демо-режим)",
          organization: "SlideAI Demo Engine",
        },
      ],
    });
  }

  return {
    presentationTitle: `${topic.slice(0, 105)} (Демо)`,
    detectedContext: `Концептуальное и практическое раскрытие темы «${topic.slice(0, 100)}» в демонстрационном режиме без использования неподтверждённых статистических данных.`,
    targetAudienceProfile: `Целевой сегмент: ${audience}. Ожидает логичной аргументации, ясной структуры и применимых на практике выводов.`,
    language: "ru",
    outlineSummary,
    slides,
  };
}

function buildKazakhDemoPayload(
  topic: string,
  audience: string,
  instructions: string,
  count: number
): AlemPresentationPayload {
  const slides: AlemGeneratedSlide[] = [];
  const outlineSummary: string[] = [];

  const kzModules = [
    {
      badge: "ДЕМО • ӨЗЕКТІЛІК ЖӘНЕ КОНТЕКСТ",
      title: `Тақырыптың маңыздылығы мен алғышарттары: ${topic.slice(0, 52)}`,
      subtitle: `«${audience.slice(0, 52)}» аудиториясы үшін негізгі басымдықтар мен заманауи талаптар`,
      blocks: [
        {
          badge: "01",
          heading: "Жүйелі көзқарас қажеттілігі",
          body: `«${topic.slice(0, 55)}» бағытын тиімді дамыту үшін жекелеген шаралардан біртұтас құрылымдық әдіснамаға көшу маңызды.`,
        },
        {
          badge: "02",
          heading: "Аудитория сұранысы",
          body: `«${audience.slice(0, 48)}» өкілдері үшін шешімдердің ашықтығы, процестердің түсініктілігі және тәжірибелік қолданылуы бірінші орында тұрады.`,
        },
        {
          badge: "03",
          heading: "Тәжірибелік бағдар",
          body: instructions
            ? `Ескерілген негізгі нұсқаулық: ${instructions.slice(0, 170)}`
            : "Негізгі назар күнделікті жұмыс барысына кедергі келтірмей, кезең-кезеңімен енгізуге болатын тиімді тәсілдерге аударылады.",
        },
      ],
      imagePrompt: `Modern architectural concept illustration for ${topic}, clean lines, balanced lighting, widescreen 16:9, no text`,
      speakerNotes: `«${topic}» тақырыбының өзектілігін ашып, оның «${audience}» үшін неліктен маңызды екенін түсіндіріңіз.`,
    },
    {
      badge: "ДЕМО • ҮШ ТІРЕКТІ БАҒЫТ",
      title: "Тұжырымдаманың үш негізгі тірегі",
      subtitle: "Әдіснама, іске асыру құралдары және адами әлеуеттің өзара үйлесімі",
      blocks: [
        {
          badge: "01 • ӘДІСНАМА",
          heading: "Айқын мақсат қою",
          body: "Міндеттер мен жауапкершілік шегін нақты белгілеу барлық қатысушылардың іс-қимылын бір арнаға тоғыстырады.",
        },
        {
          badge: "02 • ҚҰРАЛДАР",
          heading: "Икемді инфрақұрылым",
          body: "Стандартталған жұмыс тәртібі артық келісу кезеңдерін қысқартып, команда ішіндегі білім сабақтастығын сақтайды.",
        },
        {
          badge: "03 • ҚҰНДЫЛЫҚ",
          heading: "Пайдаланушыға қолайлылық",
          body: `Әрбір ұсынылған қадам «${audience.slice(0, 42)}» тобының нақты қажеттіліктері мен жұмыс ерекшеліктеріне бейімделеді.`,
        },
      ],
      imagePrompt: `Three harmonious geometric pillars in modern studio lighting representing methodology, tools, and human value, 16:9, no text`,
      speakerNotes: "Үш негізгі бағыттың бірін-бірі толықтыратынын және тұрақты нәтижеге негіз болатынын атап өтіңіз.",
    },
    {
      badge: "ДЕМО • ҚҰРЫЛЫМ ЖӘНЕ ТЕТІКТЕР",
      title: "Жұмыс процестерін ұйымдастыру және өзара байланыс",
      subtitle: "Міндетті қоюдан бастап сапалы нәтижеге дейінгі үйлесімді жүйе",
      blocks: [
        {
          badge: "A",
          heading: "Бірыңғай ақпараттық кеңістік",
          body: "Деректер мен құжаттардың жүйелі алмасуы қайталанатын әрекеттерді жойып, негізделген шешім қабылдауға мүмкіндік береді.",
        },
        {
          badge: "B",
          heading: "Модульдік даму қағидаты",
          body: "Жүйенің жекелеген бөліктерін негізгі құрылымды бұзбай-ақ жаңартуға және жаңа талаптарға икемдеуге болады.",
        },
        {
          badge: "C",
          heading: "Сапаны үздіксіз бақылау",
          body: "Әр кезеңдегі аралық тексеру нүктелері ықтимал қиындықтарды ерте анықтап, уақтылы түзету енгізуді қамтамасыз етеді.",
        },
      ],
      imagePrompt: `Clean modular digital ecosystem visualization with interconnected nodes, sapphire and gold tones, 16:9, no text`,
      speakerNotes: "Модульдік құрылымның артықшылықтарын және сапаны бақылау тетіктерін сипаттаңыз.",
    },
    {
      badge: "ДЕМО • СТРАТЕГИЯЛЫҚ КӨРІНІС",
      title: `«${topic.slice(0, 50)}» саласындағы ұзақ мерзімді даму бағдары`,
      subtitle: "Болашақ өзгерістерге бейімделе алатын орнықты әрі сенімді орта қалыптастыру",
      blocks: [
        {
          badge: "БАСЫМДЫҚ",
          heading: "Үздіксіз жетілдіру мәдениеті",
          body: "Стратегиялық тәртіп пен кері байланысқа ашықтық кез келген өзгермелі ортада ұзақ мерзімді бәсекелік артықшылық береді.",
        },
      ],
      imagePrompt: `Inspiring wide architectural skyline at sunrise symbolizing sustainable future growth, crisp photographic look, 16:9, no text`,
      speakerNotes: "Жобаның ұзақ мерзімді миссиясы мен стратегиялық маңызына тоқталыңыз.",
    },
    {
      badge: "ДЕМО • ІСКЕ АСЫРУ КЕЗЕҢДЕРІ",
      title: "Жобаны кезең-кезеңімен енгізудің жол картасы",
      subtitle: "Бастапқы талдаудан бастап тұрақты тәжірибеге көшудің қисынды реті",
      blocks: [
        {
          badge: "01 КЕЗЕҢ",
          heading: "Талдау және мақсаттарды бекіту",
          body: "Ағымдағы жағдайды зерделеу, мүдделі тараптардың талаптарын нақтылау және жоба шекарасын айқындау.",
        },
        {
          badge: "02 КЕЗЕҢ",
          heading: "Жобалау және дайындық",
          body: "Мақсатты жұмыс сұлбасын әзірлеу, ішкі ережелерді дайындау және жұмыс тобындағы рөлдерді бөлу.",
        },
        {
          badge: "03 КЕЗЕҢ",
          heading: "Пилоттық сынақтан өткізу",
          body: "Таңдалған шешімдерді шектеулі аймақта тексеру, кері байланыс жинау және қажетті түзетулер енгізу.",
        },
        {
          badge: "04 КЕЗЕҢ",
          heading: "Кеңейту және тұрақтандыру",
          body: "Сәтті тәжірибені барлық негізгі бөлімшелерге тарату және тұрақты даму циклін бекіту.",
        },
      ],
      imagePrompt: `Modern timeline pathway with glowing milestones in clean minimalist style, widescreen 16:9, no text`,
      speakerNotes: "Төрт кезеңнің реттілігін түсіндіріп, пилоттық сынақтың тәуекелдерді азайтудағы рөлін көрсетіңіз.",
    },
    {
      badge: "ДЕМО • ТҰРАҚТЫЛЫҚ ФАКТОРЛАРЫ",
      title: "Тәуекелдердің алдын алу және басқару тиімділігі",
      subtitle: "Жобаның сапалы орындалуын қамтамасыз ететін ұйымдастырушылық шаралар",
      blocks: [
        {
          badge: "01 • РЕСУРС",
          heading: "Дұрыс басымдық беру",
          body: "Ең маңызды міндеттерге күш жұмылдыру команда уақытын тиімді пайдалануға жол ашады.",
        },
        {
          badge: "02 • БАЙЛАНЫС",
          heading: "Ашық коммуникация",
          body: "Аралық нәтижелерді тұрақты талқылау барлық қатысушылар арасында ортақ түсінік қалыптастырады.",
        },
        {
          badge: "03 • ҚОЛДАУ",
          heading: "Әдістемелік сүйемелдеу",
          body: "Түсінікті нұсқаулықтар мен оқыту шаралары жаңа жұмыс тәсілдерін тез меңгеруге көмектеседі.",
        },
      ],
      imagePrompt: `Abstract geometric balance and structural harmony artwork, deep teal and warm amber accents, 16:9, no text`,
      speakerNotes: "Ұйымдастырушылық тәуекелдерді басқару жолдарын баяндаңыз.",
    },
  ];

  for (let i = 0; i < count; i++) {
    const order = i + 1;
    if (i === 0) {
      outlineSummary.push(`«${topic.slice(0, 60)}» тақырыбына кіріспе шолу`);
      slides.push({
        title: topic.slice(0, 110),
        subtitle: instructions
          ? `Демонстрациялық жоба: ${instructions.slice(0, 145)}`
          : `«${audience.slice(0, 55)}» аудиториясына арналған құрылымдық тұжырымдама мен іске асыру бағдары`,
        slideType: "title",
        badge: "ДЕМО РЕЖИМІ • SLIDEAI STUDIO",
        content: [
          {
            badge: "01",
            heading: "Логикалық құрылым",
            body: "Ойдан шығарылған дерексіз, нақты себеп-салдарлық талдау мен тәжірибелік қадамдар жүйесі.",
          },
          {
            badge: "02",
            heading: "Мақсатты бағыт",
            body: `Мазмұн «${audience.slice(0, 50)}» тобының кәсіби сұраныстарына сәйкес құрастырылған.`,
          },
        ],
        imagePrompt: `Modern Kazakhstan futuristic architectural inspiration for ${topic}, clean composition, 16:9 widescreen, no text`,
        speakerNotes: `Тыңдаушылармен амандасып, «${topic}» тақырыбындағы демонстрациялық презентацияның мақсатын таныстырыңыз.`,
        sources: [
          {
            title: "Әдіснамалық құрылымдық шолу (Сыртқы API кілттерінсіз Демо режимі)",
            organization: "SlideAI Demo Engine",
          },
        ],
      });
      continue;
    }

    if (i === count - 1) {
      outlineSummary.push("Қорытынды тұжырымдар және нақты келесі қадамдар");
      slides.push({
        title: `Қорытынды және келесі қадамдар: ${topic.slice(0, 60)}`,
        subtitle: "Тұжырымдаманы мақұлдаудан жүйелі іс-әрекетке көшу кезеңі",
        slideType: "closing",
        badge: `ДЕМО • ҚОРЫТЫНДЫ (${order}/${count})`,
        content: [
          {
            badge: "01 ҚАДАМ",
            heading: "Басымдықтарды бекіту",
            body: "Бірінші кезеңнің негізгі міндеттері мен күтілетін сапалық нәтижелерін бірлесіп мақұлдау.",
          },
          {
            badge: "02 ҚАДАМ",
            heading: "Жұмыс тобын құру",
            body: `«${audience.slice(0, 40)}» өкілдерімен тұрақты үйлестіру және өзара іс-қимыл тәртібін орнату.`,
          },
          {
            badge: "03 ҚАДАМ",
            heading: "Пилоттық бастама",
            body: "Таңдалған бағыт бойынша алғашқы тәжірибелік қадамдарды бастау және нәтижені бағалау.",
          },
        ],
        imagePrompt: `Bright modern conference hall atrium symbolizing partnership and clear next steps, 16:9, no text`,
        speakerNotes: "Негізгі ойды түйіндеп, аудиторияны ашық талқылауға шақырыңыз.",
        sources: [
          {
            title: "Қорытынды әдістемелік түйін (Демо режимі)",
            organization: "SlideAI Demo Engine",
          },
        ],
      });
      continue;
    }

    const kzChartItems = extractUserProvidedChartData(instructions);
    if (kzChartItems.length >= 2 && i === Math.min(count - 2, 3)) {
      const chartTitleKz = "Пайдаланушы ұсынған көрсеткіштер динамикасы";
      outlineSummary.push(chartTitleKz);
      slides.push({
        title: chartTitleKz,
        subtitle: "Тапсырмада берілген сандық мәндер негізіндегі бағдарламалық диаграмма",
        slideType: "chart-stats",
        badge: `ДЕМО • ДИАГРАММА • ${order}/${count}`,
        content: [
          {
            badge: "ДЕРЕК",
            heading: "Нақты бастапқы көрсеткіштер",
            body: "Диаграмма растрлық сурет ретінде емес, автор енгізген мәндер бойынша бағдарламалық векторлық түрде құрылды.",
          },
          {
            badge: "ИКЕМДІЛІК",
            heading: "Толық өңдеу мүмкіндігі",
            body: "Редакторда және PowerPoint экспортында әрбір санат пен мәнді тікелей өзгертуге болады.",
          },
        ],
        chart: {
          type: "bar",
          title: `Көрсеткіштер: ${topic.slice(0, 58)}`,
          unit: "",
          data: kzChartItems,
        },
        imagePrompt: `Programmatic vector chart layout for ${topic}, clean background, 16:9, no text`,
        speakerNotes: "Пайдаланушы берген негізгі көрсеткіштердің арақатынасына назар аударыңыз.",
        sources: [
          {
            title: "Пайдаланушының бастапқы жобалық деректері",
            organization: "Авторлық дереккөз",
          },
        ],
      });
      continue;
    }

    const mod = kzModules[(i - 1) % kzModules.length];
    const layout =
      QUALITATIVE_LAYOUT_SEQUENCE[(i - 1) % QUALITATIVE_LAYOUT_SEQUENCE.length];
    const blocks =
      layout === "hero-photo"
        ? mod.blocks.slice(0, 1)
        : layout === "timeline"
        ? kzModules[4].blocks
        : mod.blocks.slice(0, 3);

    const slideTitle =
      i > kzModules.length ? `${mod.title.slice(0, 88)} (${i}-бөлім)` : mod.title;

    outlineSummary.push(slideTitle.slice(0, 120));

    slides.push({
      title: slideTitle,
      subtitle: mod.subtitle,
      slideType: layout,
      badge: `${mod.badge} • ${order}/${count}`,
      content: blocks,
      imagePrompt: mod.imagePrompt,
      speakerNotes: mod.speakerNotes,
      sources: [
        {
          title: "Пәндік саланың сапалық-әдіснамалық сипаттамасы (Демо режимі)",
          organization: "SlideAI Demo Engine",
        },
      ],
    });
  }

  return {
    presentationTitle: `${topic.slice(0, 105)} (Демо)`,
    detectedContext: `«${topic.slice(0, 95)}» тақырыбын расталмаған статистикасыз, сапалық және құрылымдық тұрғыдан жан-жақты ашу (Демо режимі).`,
    targetAudienceProfile: `Мақсатты аудитория: ${audience}. Жүйелі дәйектемені, сауатты қазақ тілін және іс жүзінде қолданылатын ұсыныстарды күтеді.`,
    language: "kk",
    outlineSummary,
    slides,
  };
}

function buildEnglishDemoPayload(
  topic: string,
  audience: string,
  instructions: string,
  count: number
): AlemPresentationPayload {
  const slides: AlemGeneratedSlide[] = [];
  const outlineSummary: string[] = [];

  const enModules = [
    {
      badge: "DEMO • STRATEGIC CONTEXT",
      title: `Domain Context & Relevance: ${topic.slice(0, 58)}`,
      subtitle: `Core drivers shaping priorities for ${audience.slice(0, 60)}`,
      blocks: [
        {
          badge: "01",
          heading: "Shift Toward Systemic Execution",
          body: `Advancing ${topic.slice(0, 60)} requires moving beyond ad-hoc initiatives toward a cohesive operational methodology and clear ownership.`,
        },
        {
          badge: "02",
          heading: "Stakeholder Expectations",
          body: `Decision-makers within ${audience.slice(0, 48)} prioritize predictability, transparent governance, and practical maintainability.`,
        },
        {
          badge: "03",
          heading: "Guiding Directive",
          body: instructions
            ? `Aligned with key objective: ${instructions.slice(0, 175)}`
            : "Focused on repeatable workflows that integrate smoothly without disrupting day-to-day continuity.",
        },
      ],
      imagePrompt: `Architectural editorial visual representing ${topic}, clean minimalist geometry, soft daylight, widescreen 16:9, no text`,
      speakerNotes: `Introduce the strategic background of ${topic} and frame why it matters directly to ${audience}.`,
    },
    {
      badge: "DEMO • THREE CORE PILLARS",
      title: "Foundational Pillars of a Sustainable Framework",
      subtitle: "Balancing clear governance, modular tooling, and human-centric adoption",
      blocks: [
        {
          badge: "01 • GOVERNANCE",
          heading: "Structured Alignment",
          body: "Well-defined quality criteria and clear decision rights keep cross-functional teams aligned around shared outcomes.",
        },
        {
          badge: "02 • ARCHITECTURE",
          heading: "Modular Capabilities",
          body: "Standardized building blocks reduce manual coordination overhead while preserving long-term adaptability.",
        },
        {
          badge: "03 • ADOPTION",
          heading: "Audience-Centric Value",
          body: `Every workflow is designed around clarity, usability, and tangible operational value for ${audience.slice(0, 42)}.`,
        },
      ],
      imagePrompt: `Three sleek glass and metal architectural columns in studio lighting representing governance, architecture and value, 16:9, no text`,
      speakerNotes: "Walk through each of the three pillars and explain how they reinforce one another.",
    },
    {
      badge: "DEMO • OPERATIONAL MECHANICS",
      title: "Workflow Architecture & Component Interaction",
      subtitle: "How information, decisions, and quality checks flow across the system",
      blocks: [
        {
          badge: "A",
          heading: "Unified Context Layer",
          body: "Consistent documentation and shared visibility eliminate redundant handoffs across participating teams.",
        },
        {
          badge: "B",
          heading: "Composable Design",
          body: "Decoupled functional stages allow teams to refine individual processes without destabilizing the broader platform.",
        },
        {
          badge: "C",
          heading: "Embedded Quality Gates",
          body: "Structured review checkpoints surface bottlenecks early, preventing downstream operational friction.",
        },
      ],
      imagePrompt: `Isometric modern workflow architecture with clean glowing connectors, dark indigo studio background, 16:9, no text`,
      speakerNotes: "Highlight how modular design reduces risk during iterative rollouts.",
    },
    {
      badge: "DEMO • LONG-TERM VISION",
      title: `Building Durable Capability in ${topic.slice(0, 55)}`,
      subtitle: "Establishing an adaptable foundation ready for evolving organizational demands",
      blocks: [
        {
          badge: "VISION",
          heading: "Continuous Operational Learning",
          body: "Pairing disciplined execution with structured feedback loops creates compounding institutional resilience.",
        },
      ],
      imagePrompt: `Cinematic wide horizon over modern sustainable campus at sunrise, high contrast editorial photography style, 16:9, no text`,
      speakerNotes: "Pause on the overarching vision to connect tactical execution with long-term value.",
    },
    {
      badge: "DEMO • IMPLEMENTATION ROADMAP",
      title: "Phased Rollout & Execution Milestones",
      subtitle: "A structured progression from discovery to organization-wide adoption",
      blocks: [
        {
          badge: "PHASE 01",
          heading: "Discovery & Scoping",
          body: "Map existing workflows, align stakeholder expectations, and establish qualitative evaluation criteria.",
        },
        {
          badge: "PHASE 02",
          heading: "Blueprint & Readiness",
          body: "Design target operating procedures, configure core tools, and define team responsibilities.",
        },
        {
          badge: "PHASE 03",
          heading: "Controlled Pilot",
          body: "Validate the workflow within a focused environment, gather practitioner feedback, and refine execution.",
        },
        {
          badge: "PHASE 04",
          heading: "Scale & Governance",
          body: "Expand proven practices across units supported by clear playbooks and periodic review cadences.",
        },
      ],
      imagePrompt: `Clean horizontal architectural bridge with four illuminated milestones, minimalist 3D render, 16:9, no text`,
      speakerNotes: "Explain the four rollout phases and emphasize why the pilot stage de-risks adoption.",
    },
    {
      badge: "DEMO • RISK MITIGATION",
      title: "Safeguards for Reliable Delivery & Adoption",
      subtitle: "Proactive organizational practices that keep implementation on track",
      blocks: [
        {
          badge: "01 • FOCUS",
          heading: "Deliberate Scope Control",
          body: "Prioritizing high-impact workflows first prevents team fatigue and accelerates visible progress.",
        },
        {
          badge: "02 • CLARITY",
          heading: "Transparent Communication",
          body: "Regular stakeholder briefings ensure shared understanding of milestones and trade-offs.",
        },
        {
          badge: "03 • ENABLEMENT",
          heading: "Practical Onboarding",
          body: "Concise documentation and guided walkthroughs empower teams to adopt new standards confidently.",
        },
      ],
      imagePrompt: `Minimalist geometric balance sculpture in warm ivory and cobalt blue tones, studio render, 16:9, no text`,
      speakerNotes: "Address common implementation risks and how structured governance mitigates them.",
    },
  ];

  for (let i = 0; i < count; i++) {
    const order = i + 1;
    if (i === 0) {
      outlineSummary.push(`Executive introduction to ${topic.slice(0, 65)}`);
      slides.push({
        title: topic.slice(0, 110),
        subtitle: instructions
          ? `Demo Concept Deck: ${instructions.slice(0, 150)}`
          : `Structured framework, architecture, and phased roadmap tailored for ${audience.slice(0, 60)}`,
        slideType: "title",
        badge: "DEMO MODE • SLIDEAI STUDIO",
        content: [
          {
            badge: "01",
            heading: "Qualitative Depth",
            body: "Substantive architectural and operational insights without unverified or fabricated statistics.",
          },
          {
            badge: "02",
            heading: "Tailored Perspective",
            body: `Structured around the decision-making context of ${audience.slice(0, 52)}.`,
          },
        ],
        imagePrompt: `Refined widescreen editorial cover visual representing ${topic}, modern lighting, 16:9, no text`,
        speakerNotes: `Welcome the audience and introduce this SlideAI Demo Mode briefing on ${topic}.`,
        sources: [
          {
            title: "Conceptual Methodology Overview (Demo Mode — No External API Key)",
            organization: "SlideAI Demo Engine",
          },
        ],
      });
      continue;
    }

    if (i === count - 1) {
      outlineSummary.push("Executive summary and actionable next steps");
      slides.push({
        title: `Summary & Recommended Next Steps: ${topic.slice(0, 58)}`,
        subtitle: "Moving from conceptual alignment to structured pilot execution",
        slideType: "closing",
        badge: `DEMO • CONCLUSION (${order}/${count})`,
        content: [
          {
            badge: "STEP 01",
            heading: "Confirm Scope & Priorities",
            body: "Align key stakeholders on initial boundaries, responsibilities, and qualitative success criteria.",
          },
          {
            badge: "STEP 02",
            heading: "Assemble Working Group",
            body: `Establish a regular coordination cadence with representatives from ${audience.slice(0, 42)}.`,
          },
          {
            badge: "STEP 03",
            heading: "Initiate Pilot Workflow",
            body: "Launch a focused first iteration and evaluate practical outcomes before broader rollout.",
          },
        ],
        imagePrompt: `Bright modern architecturalcollab space symbolizing alignment and forward momentum, 16:9, no text`,
        speakerNotes: "Summarize the core message, highlight the three next steps, and open the floor for discussion.",
        sources: [
          {
            title: "Executive Action Framework (Demo Mode)",
            organization: "SlideAI Demo Engine",
          },
        ],
      });
      continue;
    }

    const enChartItems = extractUserProvidedChartData(instructions);
    if (enChartItems.length >= 2 && i === Math.min(count - 2, 3)) {
      const chartTitleEn = "User-Provided Metrics & Trajectory";
      outlineSummary.push(chartTitleEn);
      slides.push({
        title: chartTitleEn,
        subtitle: "Programmatic vector chart built strictly from user-supplied parameters",
        slideType: "chart-stats",
        badge: `DEMO • PROGRAMMATIC CHART • ${order}/${count}`,
        content: [
          {
            badge: "DATA",
            heading: "Grounded in Provided Inputs",
            body: "Rendered programmatically as a crisp vector chart rather than a raster image, using only explicit figures from your brief.",
          },
          {
            badge: "EDITABLE",
            heading: "Native Chart Export",
            body: "All series labels and values remain editable in the studio inspector and export to native PowerPoint charts.",
          },
        ],
        chart: {
          type: "bar",
          title: `Metrics: ${topic.slice(0, 60)}`,
          unit: "",
          data: enChartItems,
        },
        imagePrompt: `Programmatic vector chart layout for ${topic}, clean minimal background, 16:9, no text`,
        speakerNotes: "Walk through the user-provided metrics displayed in the programmatic chart.",
        sources: [
          {
            title: "User-Provided Project Brief Parameters",
            organization: "Author Input Data",
          },
        ],
      });
      continue;
    }

    const mod = enModules[(i - 1) % enModules.length];
    const layout =
      QUALITATIVE_LAYOUT_SEQUENCE[(i - 1) % QUALITATIVE_LAYOUT_SEQUENCE.length];
    const blocks =
      layout === "hero-photo"
        ? mod.blocks.slice(0, 1)
        : layout === "timeline"
        ? enModules[4].blocks
        : mod.blocks.slice(0, 3);

    const slideTitle =
      i > enModules.length ? `${mod.title.slice(0, 88)} (Part ${i})` : mod.title;

    outlineSummary.push(slideTitle.slice(0, 120));

    slides.push({
      title: slideTitle,
      subtitle: mod.subtitle,
      slideType: layout,
      badge: `${mod.badge} • ${order}/${count}`,
      content: blocks,
      imagePrompt: mod.imagePrompt,
      speakerNotes: mod.speakerNotes,
      sources: [
        {
          title: "Qualitative Domain Architecture Overview (Demo Mode)",
          organization: "SlideAI Demo Engine",
        },
      ],
    });
  }

  return {
    presentationTitle: `${topic.slice(0, 105)} (Demo)`,
    detectedContext: `Qualitative strategic and operational exploration of "${topic.slice(0, 100)}" in Demo Mode without unverified numerical claims.`,
    targetAudienceProfile: `Target audience: ${audience}. Focused on clear logic, practical governance, and actionable execution steps.`,
    language: "en",
    outlineSummary,
    slides,
  };
}

/**
 * Повторная генерация ОДНОГО отдельного слайда в демонстрационном режиме (Mock Provider)
 * с созданием свежего смыслового ракурса на выбранном языке (ru / kk / en).
 */
export async function generateSingleSlideVariationMock(params: {
  req: RegenerateSingleSlideRequest;
  targetLayout: SlideLayoutType;
  previousTitle?: string;
}): Promise<AlemGeneratedSlide> {
  const { req, targetLayout, previousTitle } = params;
  const topic = req.topic.trim();
  const audience = req.audience.trim();
  const customNote = req.customInstruction?.trim();
  const blockCount =
    targetLayout === "hero-photo"
      ? 1
      : targetLayout === "title"
        ? 2
        : targetLayout === "timeline"
          ? 4
          : 3;

  const angleIdx = Math.floor(Math.random() * 3) + (previousTitle ? previousTitle.length % 3 : 0);

  if (req.language === "kk") {
    const kkTitles = [
      `Жаңартылған көзқарас: ${topic.slice(0, 56)}`,
      `Тәжірибелік тетіктер мен басымдықтар: ${topic.slice(0, 48)}`,
      `Стратегиялық үйлесім және даму бағыты: ${topic.slice(0, 46)}`,
    ];
    let pickedTitle = kkTitles[angleIdx % kkTitles.length];
    if (pickedTitle === previousTitle) {
      pickedTitle = kkTitles[(angleIdx + 1) % kkTitles.length];
    }

    const kkBlocks = [
      {
        badge: "01",
        heading: "Құрылымдық айқындық",
        body: customNote
          ? `Ескерілген бағыт: ${customNote.slice(0, 190)}`
          : `«${topic.slice(0, 50)}» бастамасын жүйелі деңгейде үйлестіру және рөлдерді нақты бөлу.`,
      },
      {
        badge: "02",
        heading: "Аудиторияға бейімделу",
        body: `«${audience.slice(0, 48)}» тобы үшін түсінікті әрі іс жүзінде қолдануға ыңғайлы шешімдер жиынтығы.`,
      },
      {
        badge: "03",
        heading: "Тұрақты сапа бақылауы",
        body: "Әрбір кезеңде кері байланыс жинау арқылы процестің тиімділігін үздіксіз арттыру.",
      },
      {
        badge: "04",
        heading: "Кеңейту әлеуеті",
        body: "Сыналған жұмыс үлгісін негізгі инфрақұрылымға кедергісіз енгізу және дамыту.",
      },
    ];

    return {
      title: pickedTitle,
      subtitle: `«${audience.slice(0, 52)}» үшін қайта өңделген мазмұндық құрылым (Слайд ${req.slideIndex + 1})`,
      slideType: targetLayout === "chart-stats" ? "three-cards" : targetLayout,
      badge: `ДЕМО • ЖАҢАРТЫЛҒАН СЛАЙД ${req.slideIndex + 1}`,
      content: kkBlocks.slice(0, blockCount),
      imagePrompt: `Fresh modern editorial composition illustrating ${topic}, refined geometric balance, soft lighting, 16:9 widescreen, no text`,
      speakerNotes: `Слайдтың жаңартылған нұсқасы бойынша «${topic}» тақырыбының негізгі тәжірибелік қырларын атап өтіңіз.`,
      sources: [
        {
          title: "Қайта генерацияланған әдістемелік шолу (Демо режимі)",
          organization: "SlideAI Demo Engine",
        },
      ],
    };
  }

  if (req.language === "en") {
    const enTitles = [
      `Refined Strategic Perspective: ${topic.slice(0, 56)}`,
      `Execution Architecture & Value Drivers: ${topic.slice(0, 48)}`,
      `Operational Alignment & Key Priorities: ${topic.slice(0, 48)}`,
    ];
    let pickedTitle = enTitles[angleIdx % enTitles.length];
    if (pickedTitle === previousTitle) {
      pickedTitle = enTitles[(angleIdx + 1) % enTitles.length];
    }

    const enBlocks = [
      {
        badge: "01",
        heading: "Focused Execution Model",
        body: customNote
          ? `Refined around directive: ${customNote.slice(0, 190)}`
          : `Streamlined coordination across ${topic.slice(0, 50)} to eliminate operational bottlenecks and ambiguity.`,
      },
      {
        badge: "02",
        heading: "Stakeholder Value Delivery",
        body: `Tailored decision framework designed specifically for ${audience.slice(0, 48)} with clear accountability.`,
      },
      {
        badge: "03",
        heading: "Iterative Quality Assurance",
        body: "Structured checkpoints enable rapid course correction while maintaining delivery momentum.",
      },
      {
        badge: "04",
        heading: "Scalable Foundation",
        body: "Modular practices ready for seamless expansion across broader organizational units.",
      },
    ];

    return {
      title: pickedTitle,
      subtitle: `Freshly regenerated analytical angle tailored for ${audience.slice(0, 55)} (Slide ${req.slideIndex + 1})`,
      slideType: targetLayout === "chart-stats" ? "three-cards" : targetLayout,
      badge: `DEMO • REGENERATED SLIDE ${req.slideIndex + 1}`,
      content: enBlocks.slice(0, blockCount),
      imagePrompt: `Fresh sleek architectural visual representing ${topic}, dynamic studio lighting, widescreen 16:9, no text`,
      speakerNotes: `Present this newly regenerated perspective on ${topic}, highlighting practical takeaways for ${audience}.`,
      sources: [
        {
          title: "Regenerated Qualitative Framework (Demo Mode)",
          organization: "SlideAI Demo Engine",
        },
      ],
    };
  }

  const ruTitles = [
    `Обновлённый стратегический ракурс: ${topic.slice(0, 54)}`,
    `Практическая механика и точки роста: ${topic.slice(0, 52)}`,
    `Системная синхронизация и приоритеты: ${topic.slice(0, 50)}`,
  ];
  let pickedTitle = ruTitles[angleIdx % ruTitles.length];
  if (pickedTitle === previousTitle) {
    pickedTitle = ruTitles[(angleIdx + 1) % ruTitles.length];
  }

  const ruBlocks = [
    {
      badge: "01",
      heading: "Выверенная логика решений",
      body: customNote
        ? `Сфокусировано по запросу: ${customNote.slice(0, 190)}`
        : `Переосмысленная структура задач по теме «${topic.slice(0, 50)}» для устранения узких мест и дублирования.`,
    },
    {
      badge: "02",
      heading: "Практическая польза для аудитории",
      body: `Материалы адаптированы под реальный контекст принятия решений сегмента «${audience.slice(0, 48)}».`,
    },
    {
      badge: "03",
      heading: "Прозрачный контур контроля",
      body: "Понятные критерии готовности на каждом шаге позволяют удерживать высокое качество исполнения.",
    },
    {
      badge: "04",
      heading: "Готовность к масштабированию",
      body: "Тиражирование успешных практик на смежные процессы без остановки текущей операционной работы.",
    },
  ];

  return {
    title: pickedTitle,
    subtitle: `Свежая аналитическая редакция слайда №${req.slideIndex + 1} для аудитории «${audience.slice(0, 52)}»`,
    slideType: targetLayout === "chart-stats" ? "three-cards" : targetLayout,
    badge: `ДЕМО • ОБНОВЛЁННЫЙ СЛАЙД ${req.slideIndex + 1}`,
    content: ruBlocks.slice(0, blockCount),
    imagePrompt: `Contemporary studio editorial illustration for ${topic}, new perspective, clean geometry, 16:9, no text`,
    speakerNotes: `Обратите внимание слушателей на обновлённые тезисы по теме «${topic}» и свяжите их с общим маршрутом презентации.`,
    sources: [
      {
        title: "Обновлённый методологический модуль (Режим «Демо»)",
        organization: "SlideAI Demo Engine",
      },
    ],
  };
}
