import { Presentation } from "@/types/presentation";

/**
 * Демонстрационные презентации на единой JSON-модели движка SlideAI.
 * Демонстрируют все 6 оригинальных тем и все 8 типов макетов 16:9.
 */
export const DEMO_PRESENTATIONS: Presentation[] = [
  {
    id: "demo-ai-healthcare-2026",
    title: "Искусственный интеллект в медицине будущего: полная модель 8 макетов",
    topic: "Трансформация клинической диагностики, радиологии и биотехнологий",
    instructions:
      "Показать все 8 типов макетов: титульный, текст+фото, фото+текст, большую фотографию, 3 карточки, таймлайн, диаграмму и заключение.",
    audience: "Инвесторы и руководители медицинских центров",
    language: "ru",
    styleId: "futuristic",
    fontFamily: "montserrat",
    aspectRatio: "16:9",
    imageSource: "ai",
    slideCount: 8,
    isDemo: true,
    category: "Futuristic • 8 макетов",
    createdAt: "2026-10-20T10:30:00.000Z",
    updatedAt: "2026-10-24T14:00:00.000Z",
    slides: [
      {
        id: "s-med-1",
        order: 1,
        layout: "title",
        badge: "MEDTECH AI • ОТЧЁТ 2026",
        title: "Искусственный интеллект в персонализированной медицине",
        subtitle:
          "Переход от реактивного лечения к предиктивной диагностике с точностью скрининга 98.4%",
        textBlocks: [
          {
            id: "tb-m1-1",
            heading: "Мультимодальный анализ",
            content: "Синтез МРТ, геномики и лабораторных биомаркеров за 90 секунд",
            badge: "01",
          },
          {
            id: "tb-m1-2",
            heading: "Клинический эффект",
            content: "Снижение диагностических ошибок на 43% в 45 стационарах",
            badge: "02",
          },
        ],
        images: [
          {
            id: "img-m1",
            url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=85",
            alt: "Цифровая диагностика в клинике",
            caption: "Интеллектуальная система клинической поддержки",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-m1",
            title: "WHO Global Digital Health Strategy Benchmark",
            organization: "World Health Organization",
            year: "2026",
          },
        ],
        speakerNotes: "Титульный слайд: обозначьте масштаб трансформации современной медицины.",
      },
      {
        id: "s-med-2",
        order: 2,
        layout: "text-image",
        badge: "АРХИТЕКТУРА • ТЕКСТ + ФОТО",
        title: "Мультимодальное ядро поддержки врачебных решений",
        subtitle:
          "Единая платформа объединяет радиологические снимки, анамнез и клинические протоколы",
        textBlocks: [
          {
            id: "tb-m2-1",
            badge: "01",
            heading: "Компьютерное зрение 3D",
            content:
              "Автоматическое выделение микропатологий на КТ и МРТ с цветовой тепловой картой зон внимания.",
          },
          {
            id: "tb-m2-2",
            badge: "02",
            heading: "Интеграция HL7 FHIR",
            content:
              "Бесшовное подключение к госпитальным информационным системам менее чем за 48 часов.",
          },
          {
            id: "tb-m2-3",
            badge: "03",
            heading: "Объяснимый ИИ (Explainable AI)",
            content:
              "Каждая гипотеза сопровождается ссылками на клинические рекомендации и верифицированные кейсы.",
          },
        ],
        images: [
          {
            id: "img-m2",
            url: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1400&q=85",
            alt: "Нейросетевая визуализация данных",
            caption: "Нейросетевой контур анализа биомаркеров",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-m2",
            title: "Nature Medicine: Multimodal Clinical AI Systems",
            organization: "Nature Portfolio",
            year: "2025",
          },
        ],
      },
      {
        id: "s-med-3",
        order: 3,
        layout: "image-text",
        badge: "БЕЗОПАСНОСТЬ • ФОТО + ТЕКСТ",
        title: "Приватность пациентов и суверенный контур данных",
        subtitle:
          "Алгоритмы усиливают экспертизу врача при строгом соблюдении врачебной тайны",
        textBlocks: [
          {
            id: "tb-m3-1",
            badge: "A",
            heading: "Локальное развёртывание (On-Premise)",
            content:
              "Обработка чувствительных данных внутри защищённого периметра клиники без передачи во внешние облака.",
          },
          {
            id: "tb-m3-2",
            badge: "B",
            heading: "Аппаратная деидентификация",
            content:
              "Удаление персональных метаданных DICOM-снимков на уровне шлюза до подачи на вход модели.",
          },
          {
            id: "tb-m3-3",
            badge: "C",
            heading: "Финальная подпись за врачом",
            content:
              "ИИ выступает вторым мнением и ускоряет рутину, сохраняя 100% клинического контроля за специалистом.",
          },
        ],
        images: [
          {
            id: "img-m3",
            url: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85",
            alt: "Защищённый вычислительный кластер",
            caption: "Защищённый контур федеративного обучения",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-m3",
            title: "ISO/IEC 27799 Health Informatics Security Standard",
            organization: "ISO Standards",
            year: "2026",
          },
        ],
      },
      {
        id: "s-med-4",
        order: 4,
        layout: "hero-photo",
        badge: "МИССИЯ ЗДРАВООХРАНЕНИЯ",
        title: "Возвращаем врачу время для живого диалога с пациентом",
        subtitle:
          "Автоматизация заполнения электронной медкарты экономит до 3.2 часов рабочего времени терапевта и хирурга ежедневно",
        textBlocks: [
          {
            id: "tb-m4-1",
            badge: "ЭФФЕКТ",
            heading: "Минус 64% бумажной нагрузки",
            content: "Голосовой медицинский ассистент формирует структурированный эпикриз во время приёма",
          },
        ],
        images: [
          {
            id: "img-m4",
            url: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1400&q=85",
            alt: "Высокотехнологичная лаборатория",
            caption: "Лаборатория цифровой медицины нового поколения",
            fit: "cover",
          },
        ],
        charts: [],
        style: { overlayOpacity: 0.64 },
        sources: [
          {
            id: "src-m4",
            title: "Lancet Digital Health: Clinician Burnout & AI Scribes",
            organization: "The Lancet",
            year: "2026",
          },
        ],
      },
      {
        id: "s-med-5",
        order: 5,
        layout: "three-cards",
        badge: "МОДУЛЬНАЯ ЭКОСИСТЕМА",
        title: "Три ключевых продуктовых направления клиники",
        subtitle:
          "Независимые модули, которые внедряются поэтапно или единым пакетом",
        textBlocks: [
          {
            id: "tb-m5-1",
            badge: "01 • РАДИОЛОГИЯ",
            heading: "AI-Зрение 360°",
            content:
              "Мгновенная триаж-сортировка КТ, МРТ и рентген-исследований с приоритизацией экстренных пациентов в очереди.",
          },
          {
            id: "tb-m5-2",
            badge: "02 • ГЕНОМИКА",
            heading: "Таргетная терапия",
            content:
              "Персональный подбор схем лечения на основе молекулярного профиля и фармакогенетической совместимости.",
          },
          {
            id: "tb-m5-3",
            badge: "03 • ТЕЛЕМЕДИЦИНА",
            heading: "Умный мониторинг",
            content:
              "Непрерывный анализ показателей с носимых биосенсоров и раннее предупреждение кардиологических рисков.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-m5",
            title: "European Society of Radiology AI Survey",
            organization: "ESR Research",
            year: "2026",
          },
        ],
      },
      {
        id: "s-med-6",
        order: 6,
        layout: "timeline",
        badge: "ДОРОЖНАЯ КАРТА 2026–2027",
        title: "Поэтапный план масштабирования в медицинских сетях",
        subtitle:
          "От клинической сертификации до развёртывания в национальных госпитальных кластерах",
        textBlocks: [
          {
            id: "tb-m6-1",
            badge: "Q1 2026",
            heading: "Сертификация и пилот",
            content:
              "Подключение первых 15 многопрофильных стационаров и валидация радиологического ядра.",
          },
          {
            id: "tb-m6-2",
            badge: "Q2 2026",
            heading: "Голосовой ко-пилот",
            content:
              "Запуск мультиязычного речевого ассистента приёма на русском, казахском и английском языках.",
          },
          {
            id: "tb-m6-3",
            badge: "Q3 2026",
            heading: "Реанимационная аналитика",
            content:
              "Внедрение предиктивного мониторинга отделений интенсивной терапии в реальном времени.",
          },
          {
            id: "tb-m6-4",
            badge: "Q4 2026",
            heading: "Международная экспансия",
            content:
              "Масштабирование платформы на 120+ клиник Центральной Азии, Европы и Ближнего Востока.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-m6",
            title: "План клинического внедрения MedTech Consortium",
            organization: "MedTech Hub",
            year: "2026",
          },
        ],
      },
      {
        id: "s-med-7",
        order: 7,
        layout: "chart-stats",
        badge: "КЛИНИЧЕСКАЯ СТАТИСТИКА",
        title: "Подтверждённый рост точности диагностики по нозологиям",
        subtitle:
          "Сравнение доли раннего выявления патологий (I–II стадии) на выборке 180 000 исследований",
        textBlocks: [
          {
            id: "tb-m7-1",
            heading: "Ключевой экономический вывод",
            content:
              "Ранний скрининг снижает стоимость лечения пациента в среднем в 2.7 раза и окупает внедрение за 14 месяцев.",
          },
        ],
        images: [],
        charts: [
          {
            id: "chart-m7",
            type: "bar",
            title: "Точность раннего скрининга по направлениям (%)",
            unit: "%",
            data: [
              { label: "Пульмонология", value: 97 },
              { label: "Кардиология", value: 95 },
              { label: "Онкоскрининг", value: 98 },
              { label: "Неврология", value: 94 },
            ],
            stats: [
              { label: "Средняя точность", value: "98.4%", trend: "+6.2% к консилиуму" },
              { label: "Скорость расшифровки", value: "90 сек", trend: "вместо 45 минут" },
              { label: "Окупаемость (ROI)", value: "310%", trend: "за 14 месяцев" },
            ],
          },
        ],
        style: {},
        sources: [
          {
            id: "src-m7",
            title: "Мультицентровое клиническое исследование (n = 180 000)",
            organization: "Clinical AI Registry",
            year: "2026",
          },
        ],
      },
      {
        id: "s-med-8",
        order: 8,
        layout: "closing",
        badge: "ЗАКЛЮЧЕНИЕ И ПАРТНЁРСТВО",
        title: "Запустите пилотный контур в вашей клинике за 14 дней",
        subtitle:
          "Прозрачная оценка эффективности на ретроспективных обезличенных исследованиях вашего центра",
        textBlocks: [
          {
            id: "tb-m8-1",
            badge: "ШАГ 01",
            heading: "Технический аудит",
            content: "Проверка совместимости с PACS и МИС клиники без остановки текущих процессов.",
          },
          {
            id: "tb-m8-2",
            badge: "ШАГ 02",
            heading: "30-дневный пилот",
            content: "Демонстрация точности и скорости работы на реальном потоке отделений.",
          },
          {
            id: "tb-m8-3",
            badge: "ШАГ 03",
            heading: "Обучение врачей",
            content: "Сертификационный практикум для заведующих отделениями и диагностов.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-m8",
            title: "Протокол пилотных внедрений SlideAI MedTech",
            organization: "SlideAI Enterprise",
            year: "2026",
          },
        ],
      },
    ],
  },
  {
    id: "demo-kazakh-digital-steppe",
    title: "Қазақстанның цифрлық экожүйесі және AI даму стратегиясы",
    topic: "Жасанды интеллект, ұлттық суперкомпьютер және GovTech экспорты",
    instructions:
      "Қазақ тілінде нақты статистика, таймлайн және үш негізгі бағыт бойынша заманауи корпоративтік презентация.",
    audience: "Технологиялық көшбасшылар мен халықаралық инвесторлар",
    language: "kk",
    styleId: "corporate",
    fontFamily: "manrope",
    aspectRatio: "16:9",
    imageSource: "ai",
    slideCount: 6,
    isDemo: true,
    category: "Corporate • Қазақша",
    createdAt: "2026-10-21T09:00:00.000Z",
    updatedAt: "2026-10-24T12:15:00.000Z",
    slides: [
      {
        id: "s-kz-1",
        order: 1,
        layout: "title",
        badge: "DIGITAL KAZAKHSTAN • 2026",
        title: "Қазақстанның цифрлық экожүйесі және AI стратегиясы",
        subtitle:
          "Орталық Азиядағы ең ірі инновациялық хаб: ұлттық есептеу кластерінен жаһандық IT-экспортқа дейін",
        textBlocks: [
          {
            id: "tb-kz1-1",
            badge: "GOVTECH",
            heading: "94.6% цифрлық қызметтер",
            content: "Мемлекеттік қызметтер смартфон арқылы 1 минут ішінде қолжетімді",
          },
          {
            id: "tb-kz1-2",
            badge: "KAZLLM",
            heading: "Ұлттық тілдік модель",
            content: "Мемлекеттік тілдегі зияткерлік сервистер мен аналитика",
          },
        ],
        images: [
          {
            id: "img-kz1",
            url: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=85",
            alt: "Заманауи қала панорамасы",
            caption: "Цифрлық инфрақұрылым мен инновациялық кластер",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-kz1",
            title: "UN E-Government Survey: Online Services Index",
            organization: "United Nations",
            year: "2026",
          },
        ],
      },
      {
        id: "s-kz-2",
        order: 2,
        layout: "chart-stats",
        badge: "ЭКОНОМИКАЛЫҚ СЕРПІН",
        title: "IT-қызметтер экспорты мен цифрлық сектордың өсімі",
        subtitle:
          "Astana Hub экожүйесі мен венчурлық инвестициялардың жыл сайынғы қарқыны",
        textBlocks: [
          {
            id: "tb-kz2-1",
            heading: "Экспорттық әлеует",
            content:
              "Отандық IT-компаниялардың өнімдері әлемнің 85 еліне экспортталып, жоғары қосылған құн қалыптастыруда.",
          },
        ],
        images: [],
        charts: [
          {
            id: "chart-kz2",
            type: "bar",
            title: "IT экспортының динамикасы ($ млн)",
            unit: "M",
            data: [
              { label: "2023", value: 529 },
              { label: "2024", value: 780 },
              { label: "2025", value: 1050 },
              { label: "2026", value: 1380 },
            ],
            stats: [
              { label: "IT-экспорт көлемі", value: "$1.38 млрд", trend: "+48% жылдық өсім" },
              { label: "Онлайн GovTech", value: "94.6%", trend: "Әлемдік ТОП-10" },
              { label: "AI мамандары", value: "100 000+", trend: "оқыту бағдарламасы" },
            ],
          },
        ],
        style: {},
        sources: [
          {
            id: "src-kz2",
            title: "ҚР Цифрлық даму және инновациялар статистикасы",
            organization: "Astana Hub Analytics",
            year: "2026",
          },
        ],
      },
      {
        id: "s-kz-3",
        order: 3,
        layout: "three-cards",
        badge: "СТРАТЕГИЯЛЫҚ ТІРЕКТЕР",
        title: "Ұлттық AI экожүйесінің үш негізгі бағыты",
        subtitle:
          "Инфрақұрылым, тілдік модельдер және жоғары білікті адами капитал",
        textBlocks: [
          {
            id: "tb-kz3-1",
            badge: "01 • ИНФРАҚҰРЫЛЫМ",
            heading: "AI Суперкомпьютер",
            content:
              "Ғылыми орталықтар мен стартаптарға арналған жоғары өнімді GPU-кластерлер мен ұлттық деректер көлі.",
          },
          {
            id: "tb-kz3-2",
            badge: "02 • МОДЕЛЬДЕР",
            heading: "KazLLM экожүйесі",
            content:
              "Қазақ тіліндегі табиғи тілді өңдеу, дауыстық көмекшілер және салалық зияткерлік агенттер.",
          },
          {
            id: "tb-kz3-3",
            badge: "03 • БІЛІМ ОРДАСЫ",
            heading: "Адами капитал",
            content:
              "Мектептер мен 25 жетекші университетте генеративті ИИ және инженерия бағдарламаларын оқыту.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-kz3",
            title: "Жасанды интеллектіні дамытудың 2024–2029 тұжырымдамасы",
            organization: "Digital KZ",
            year: "2026",
          },
        ],
      },
      {
        id: "s-kz-4",
        order: 4,
        layout: "text-image",
        badge: "ӨНЕРКӘСІП ЖӘНЕ ЛОГИСТИКА",
        title: "Нақты экономика секторын зияткерлік цифрландыру",
        subtitle:
          "Транскаспий дәлізі, энергетика және агроөнеркәсіптегі цифрлық егіздер",
        textBlocks: [
          {
            id: "tb-kz4-1",
            badge: "01",
            heading: "Smart Логистика",
            content:
              "Орта дәліз бойындағы кедендік және транзиттік рәсімдерді цифрлық құжат айналымымен жеделдету.",
          },
          {
            id: "tb-kz4-2",
            badge: "02",
            heading: "Агро-мониторинг",
            content:
              "Спутниктік суреттер мен климаттық модельдер арқылы егістік өнімділігін дәл болжау.",
          },
          {
            id: "tb-kz4-3",
            badge: "03",
            heading: "Өнеркәсіптік қауіпсіздік",
            content:
              "Кәсіпорындардағы жабдықтардың тозуын компьютерлік көру арқылы алдын ала анықтау.",
          },
        ],
        images: [
          {
            id: "img-kz4",
            url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=85",
            alt: "Инновациялық бизнес орталық",
            caption: "Индустриялық цифрлық трансформация",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-kz4",
            title: "Central Asia Digital Corridor Study",
            organization: "EBRD Research",
            year: "2026",
          },
        ],
      },
      {
        id: "s-kz-5",
        order: 5,
        layout: "timeline",
        badge: "ДАМУ КЕЗЕҢДЕРІ",
        title: "2026–2028 жылдарға арналған іске асыру жол картасы",
        subtitle:
          "Өңірлік технологиялық көшбасшылықты нығайтудың жүйелі қадамдары",
        textBlocks: [
          {
            id: "tb-kz5-1",
            badge: "1-кезең",
            heading: "Ұлттық AI платформа",
            content:
              "Бірыңғай есептеу кластерін және ашық деректер жиынтығын іске қосу.",
          },
          {
            id: "tb-kz5-2",
            badge: "2-кезең",
            heading: "Венчурлық қорлар",
            content:
              "DeepTech стартаптарды қолдау үшін халықаралық синдикаттарды тарту.",
          },
          {
            id: "tb-kz5-3",
            badge: "3-кезең",
            heading: "AI-агенттер",
            content:
              "Мемлекеттік басқару мен қаржы секторына проактивті көмекшілерді енгізу.",
          },
          {
            id: "tb-kz5-4",
            badge: "4-кезең",
            heading: "Жаһандық экспорт",
            content:
              "Отандық GovTech және AI шешімдерінің экспортын $5 млрд деңгейіне жеткізу.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-kz5",
            title: "Ұлттық цифрлық даму индикаторлары",
            organization: "GovTech KZ",
            year: "2026",
          },
        ],
      },
      {
        id: "s-kz-6",
        order: 6,
        layout: "closing",
        badge: "ҚОРЫТЫНДЫ ТҮЙІН",
        title: "Цифрлық болашақты бірге қалыптастырамыз",
        subtitle:
          "Ашық экожүйе, салықтық преференциялар және халықаралық технологиялық серіктестік",
        textBlocks: [
          {
            id: "tb-kz6-1",
            badge: "ИНВЕСТИЦИЯ",
            heading: "0% корпоративтік салық",
            content: "Astana Hub қатысушылары үшін қолайлы құқықтық және салықтық режим.",
          },
          {
            id: "tb-kz6-2",
            badge: "ИНФРАҚҰРЫЛЫМ",
            heading: "Ашық API контуры",
            content: "Банктер, телеком және мемлекеттік сервистермен жылдам интеграция.",
          },
          {
            id: "tb-kz6-3",
            badge: "СЕРІКТЕСТІК",
            heading: "R&D зертханалар",
            content: "Әлемдік BigTech компанияларымен бірлескен ғылыми орталықтар ашу.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-kz6",
            title: "Digital Bridge International Forum Proceedings",
            organization: "Astana Hub",
            year: "2026",
          },
        ],
      },
    ],
  },
  {
    id: "demo-saas-series-a",
    title: "NovaFlow AI — Series A Investor Pitch Deck",
    topic: "Autonomous Enterprise Workflow Orchestration Platform",
    instructions:
      "Minimalist Swiss executive deck showing ARR metrics, donut revenue breakdown, 3 competitive moats, and roadmap.",
    audience: "Venture Capital & Institutional Investors",
    language: "en",
    styleId: "minimal",
    fontFamily: "inter",
    aspectRatio: "16:9",
    imageSource: "ai",
    slideCount: 6,
    isDemo: true,
    category: "Minimal • English",
    createdAt: "2026-10-19T15:20:00.000Z",
    updatedAt: "2026-10-24T11:30:00.000Z",
    slides: [
      {
        id: "s-en-1",
        order: 1,
        layout: "title",
        badge: "SERIES A PITCH DECK • 2026",
        title: "NovaFlow: Autonomous Workflow Layer for Enterprise",
        subtitle:
          "Connecting fragmented SaaS stacks into deterministic, self-optimizing multi-agent pipelines",
        textBlocks: [
          {
            id: "tb-en1-1",
            badge: "TRACTION",
            heading: "$12.4M Verified ARR",
            content: "3.8x year-over-year revenue expansion across 180+ enterprise customers",
          },
          {
            id: "tb-en1-2",
            badge: "RETENTION",
            heading: "142% Net Dollar Retention",
            content: "Best-in-class enterprise stickiness with 7.5-month CAC payback",
          },
        ],
        images: [
          {
            id: "img-en1",
            url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85",
            alt: "Enterprise Analytics Workspace",
            caption: "NovaFlow Control Plane v3.0",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-en1",
            title: "Audited Q3 2026 SaaS Financial Metrics",
            organization: "NovaFlow Finance",
            year: "2026",
          },
        ],
      },
      {
        id: "s-en-2",
        order: 2,
        layout: "chart-stats",
        badge: "REVENUE MIX & UNIT ECONOMICS",
        title: "Diversified Enterprise ARR by Industry Vertical",
        subtitle:
          "Balanced adoption across regulated high-margin sectors through Q3 2026",
        textBlocks: [
          {
            id: "tb-en2-1",
            heading: "Margin Expansion",
            content:
              "Gross margin increased from 74% to 83% YoY through dynamic small-model routing and caching.",
          },
        ],
        images: [],
        charts: [
          {
            id: "chart-en2",
            type: "donut",
            title: "ARR Share by Enterprise Sector (%)",
            unit: "%",
            data: [
              { label: "FinTech", value: 38 },
              { label: "Logistics", value: 29 },
              { label: "Healthcare", value: 19 },
              { label: "Retail", value: 14 },
            ],
            stats: [
              { label: "Annual Recurring Rev", value: "$12.4M", trend: "+280% YoY" },
              { label: "Gross Margin", value: "83.2%", trend: "+9.2 pts YoY" },
              { label: "Enterprise ACV", value: "$68K", trend: "Zero churn in top 50" },
            ],
          },
        ],
        style: {},
        sources: [
          {
            id: "src-en2",
            title: "Bessemer Cloud Index Benchmark Comparison",
            organization: "BVP Cloud Report",
            year: "2026",
          },
        ],
      },
      {
        id: "s-en-3",
        order: 3,
        layout: "three-cards",
        badge: "COMPETITIVE MOAT",
        title: "Three Architectural Advantages Behind Our Lead",
        subtitle:
          "Engineered from day one for deterministic compliance, cost efficiency, and scale",
        textBlocks: [
          {
            id: "tb-en3-1",
            badge: "01 • ENGINE",
            heading: "Stateful Agent Graph",
            content:
              "Transactional workflow engine with automatic rollback and human-in-the-loop checkpoints.",
          },
          {
            id: "tb-en3-2",
            badge: "02 • ECONOMICS",
            heading: "Smart Token Router",
            content:
              "Routes 78% of sub-tasks to quantized domain models, slashing inference spend by 62%.",
          },
          {
            id: "tb-en3-3",
            badge: "03 • SECURITY",
            heading: "Zero-Data Vault",
            content:
              "SOC2 Type II, ISO 27001, and real-time PII redaction before external model execution.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-en3",
            title: "Gartner Cool Vendors in Enterprise Automation",
            organization: "Gartner Research",
            year: "2026",
          },
        ],
      },
      {
        id: "s-en-4",
        order: 4,
        layout: "image-text",
        badge: "CUSTOMER IMPACT",
        title: "Eliminating the Enterprise SaaS Integration Tax",
        subtitle:
          "Global teams use 130+ apps on average, losing 28% of weekly capacity to manual handoffs",
        textBlocks: [
          {
            id: "tb-en4-1",
            badge: "400+",
            heading: "Native Deep Connectors",
            content:
              "Instant bidirectional sync across SAP, Salesforce, Snowflake, ServiceNow, Jira, and Slack.",
          },
          {
            id: "tb-en4-2",
            badge: "4 MIN",
            heading: "Supply Chain Resolution",
            content:
              "Reduced cross-border exception handling from 3 days to 4 minutes for Fortune 500 partners.",
          },
        ],
        images: [
          {
            id: "img-en4",
            url: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85",
            alt: "Enterprise Operations Team",
            caption: "Global Operations Command Center",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-en4",
            title: "Forrester Total Economic Impact (TEI) Case Study",
            organization: "Forrester",
            year: "2026",
          },
        ],
      },
      {
        id: "s-en-5",
        order: 5,
        layout: "timeline",
        badge: "USE OF FUNDS • $25M SERIES A",
        title: "18-Month Execution Roadmap to $38M ARR",
        subtitle:
          "Disciplined capital allocation focused on R&D leadership and enterprise GTM",
        textBlocks: [
          {
            id: "tb-en5-1",
            badge: "Q1 2027",
            heading: "Autonomous Graph v3.5",
            content:
              "Self-healing connector SDK and on-premise Kubernetes operator for banking clients.",
          },
          {
            id: "tb-en5-2",
            badge: "Q2 2027",
            heading: "EMEA & APAC Expansion",
            content:
              "Scale enterprise field engineering hubs in London, Frankfurt, and Singapore.",
          },
          {
            id: "tb-en5-3",
            badge: "Q3 2027",
            heading: "Partner Marketplace",
            content:
              "Launch certified workflow templates with global system integrators.",
          },
          {
            id: "tb-en5-4",
            badge: "Q4 2027",
            heading: "$38M ARR Milestone",
            content:
              "Surpass 450 enterprise accounts while reaching cash-flow positivity.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-en5",
            title: "NovaFlow Board Approved Operating Plan 2026–2028",
            organization: "NovaFlow Corp",
            year: "2026",
          },
        ],
      },
      {
        id: "s-en-6",
        order: 6,
        layout: "closing",
        badge: "SERIES A SUMMARY",
        title: "Defining the Operating System for Autonomous Work",
        subtitle:
          "Raising $25M Series A to capture a generational shift in enterprise productivity",
        textBlocks: [
          {
            id: "tb-en6-1",
            badge: "ROUND",
            heading: "$25M Series A",
            content: "$16M committed from tier-1 institutional lead and existing insiders.",
          },
          {
            id: "tb-en6-2",
            badge: "DATA ROOM",
            heading: "Full Diligence Ready",
            content: "Customer cohorts, SOC2 audit reports, and live sandbox environment available.",
          },
          {
            id: "tb-en6-3",
            badge: "CONTACT",
            heading: "Founding Team",
            content: "founders@novaflow.ai • San Francisco • London",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-en6",
            title: "NovaFlow Investor Data Room Index",
            organization: "Series A Memorandum",
            year: "2026",
          },
        ],
      },
    ],
  },
  {
    id: "demo-green-energy-esg",
    title: "Университет будущего и образовательные экосистемы 2030",
    topic: "Персонализированные траектории обучения, цифровые лаборатории и наука",
    instructions:
      "Образовательная тема (Educational) с акцентом на академическую наглядность, графики прогресса и чистую структуру.",
    audience: "Ректоры вузов, преподаватели и исследователи",
    language: "ru",
    styleId: "educational",
    fontFamily: "manrope",
    aspectRatio: "16:9",
    imageSource: "ai",
    slideCount: 6,
    isDemo: true,
    category: "Educational • Образование",
    createdAt: "2026-10-18T11:10:00.000Z",
    updatedAt: "2026-10-24T10:45:00.000Z",
    slides: [
      {
        id: "s-edu-1",
        order: 1,
        layout: "title",
        badge: "EDTECH & АКАДЕМИЧЕСКАЯ СРЕДА • 2030",
        title: "Университет будущего: гибридные кампусы и наука",
        subtitle:
          "Объединение фундаментального образования, виртуальных инженерных лабораторий и индивидуальных треков",
        textBlocks: [
          {
            id: "tb-ed1-1",
            badge: "ПРАКТИКА",
            heading: "Проектное обучение с 1 курса",
            content: "Реальные индустриальные задачи в партнёрстве с R&D-центрами",
          },
          {
            id: "tb-ed1-2",
            badge: "ДОСТУПНОСТЬ",
            heading: "Цифровые симуляторы 24/7",
            content: "Удалённый доступ к физическим и биотехнологическим стендам",
          },
        ],
        images: [
          {
            id: "img-ed1",
            url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=85",
            alt: "Студенты в современном кампусе",
            caption: "Командная работа в междисциплинарном кампусе",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-ed1",
            title: "UNESCO Futures of Higher Education Report",
            organization: "UNESCO",
            year: "2026",
          },
        ],
      },
      {
        id: "s-edu-2",
        order: 2,
        layout: "three-cards",
        badge: "ПЕДАГОГИЧЕСКАЯ МОДЕЛЬ",
        title: "Три принципа современного академического трека",
        subtitle:
          "Баланс фундаментальной теории, прикладных исследований и гибких компетенций",
        textBlocks: [
          {
            id: "tb-ed2-1",
            badge: "01 • АДАПТИВНОСТЬ",
            heading: "Индивидуальный маршрут",
            content:
              "Динамический подбор модулей и глубины задач в зависимости от темпа освоения материала студентом.",
          },
          {
            id: "tb-ed2-2",
            badge: "02 • ЛАБОРАТОРИИ",
            heading: "Виртуальные двойники",
            content:
              "Безопасное проведение сложных химических, энергетических и инженерных экспериментов в VR/3D.",
          },
          {
            id: "tb-ed2-3",
            badge: "03 • ИНДУСТРИЯ",
            heading: "Диплом как стартап",
            content:
              "Защита прикладного инженерного прототипа или научного исследования перед отраслевым советом.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-ed2",
            title: "OECD Digital Education Outlook",
            organization: "OECD Publishing",
            year: "2026",
          },
        ],
      },
      {
        id: "s-edu-3",
        order: 3,
        layout: "chart-stats",
        badge: "РЕЗУЛЬТАТИВНОСТЬ ОБУЧЕНИЯ",
        title: "Показатели вовлечённости и трудоустройства выпускников",
        subtitle:
          "Сравнительный срез по 32 университетам после внедрения проектно-лабораторной модели",
        textBlocks: [
          {
            id: "tb-ed3-1",
            heading: "Усвоение сложных дисциплин",
            content:
              "Практические симуляторы повышают выживаемость инженерных знаний через 6 месяцев с 48% до 84%.",
          },
        ],
        images: [],
        charts: [
          {
            id: "chart-ed3",
            type: "progress",
            title: "Ключевые академические метрики (%)",
            unit: "%",
            data: [
              { label: "Трудоустройство по профилю", value: 92 },
              { label: "Успешное завершение курса", value: 89 },
              { label: "Участие в R&D проектах", value: 76 },
              { label: "Международный обмен", value: 64 },
            ],
            stats: [
              { label: "Трудоустройство", value: "92.4%", trend: "в первые 3 месяца" },
              { label: "Практические часы", value: "+120%", trend: "рост лаб. работ" },
              { label: "Индекс NPS студентов", value: "87/100", trend: "высокая оценка" },
            ],
          },
        ],
        style: {},
        sources: [
          {
            id: "src-ed3",
            title: "Мониторинг эффективности университетских кампусов",
            organization: "EdTech Analytics",
            year: "2026",
          },
        ],
      },
      {
        id: "s-edu-4",
        order: 4,
        layout: "hero-photo",
        badge: "КАМПУС И НАУКА",
        title: "Образовательная среда, которая вдохновляет открывать новое",
        subtitle:
          "Открытые коворкинги, фаблабы и межфакультетские команды объединяют физиков, биологов и дизайнеров",
        textBlocks: [
          {
            id: "tb-ed4-1",
            badge: "ЭКОСИСТЕМА",
            heading: "45 междисциплинарных лабораторий",
            content: "Единое пространство для фундаментальной науки и технологического предпринимательства",
          },
        ],
        images: [
          {
            id: "img-ed4",
            url: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1400&q=85",
            alt: "Устойчивая архитектура и энергия",
            caption: "Зелёный энергоэффективный университетский кампус",
            fit: "cover",
          },
        ],
        charts: [],
        style: { overlayOpacity: 0.6 },
        sources: [
          {
            id: "src-ed4",
            title: "QS World University Sustainability Framework",
            organization: "QS Analytics",
            year: "2026",
          },
        ],
      },
      {
        id: "s-edu-5",
        order: 5,
        layout: "timeline",
        badge: "ТРАЕКТОРИЯ СТУДЕНТА",
        title: "Четыре курса от базовой науки до собственного продукта",
        subtitle:
          "Непрерывное наращивание исследовательской и инженерной самостоятельности",
        textBlocks: [
          {
            id: "tb-ed5-1",
            badge: "1 КУРС",
            heading: "Фундаментальное ядро",
            content:
              "Математика, системное мышление, алгоритмы и первые командные мини-проекты.",
          },
          {
            id: "tb-ed5-2",
            badge: "2 КУРС",
            heading: "Цифровые лаборатории",
            content:
              "Выбор специализации, работа на симуляторах и стажировка в научных группах.",
          },
          {
            id: "tb-ed5-3",
            badge: "3 КУРС",
            heading: "Индустриальный трек",
            content:
              "Решение прикладных R&D-кейсов партнёров и академическая мобильность.",
          },
          {
            id: "tb-ed5-4",
            badge: "4 КУРС",
            heading: "Запуск и публикация",
            content:
              "Защита работающего прототипа, научная статья или выход стартапа на рынок.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-ed5",
            title: "CDIO Global Engineering Education Initiative",
            organization: "CDIO Standards",
            year: "2026",
          },
        ],
      },
      {
        id: "s-edu-6",
        order: 6,
        layout: "closing",
        badge: "ИТОГИ ПРОГРАММЫ",
        title: "Инвестиции в образование создают экономику знаний",
        subtitle:
          "Приглашаем университеты и индустриальных партнёров к сетевому обмену программами",
        textBlocks: [
          {
            id: "tb-ed6-1",
            badge: "КОНСОРЦИУМ",
            heading: "Обмен онлайн-курсами",
            content: "Открытый каталог лучших лекций и виртуальных практикумов.",
          },
          {
            id: "tb-ed6-2",
            badge: "ГРАНТЫ",
            heading: "Поддержка молодых учёных",
            content: "Целевое финансирование студенческих конструкторских бюро.",
          },
          {
            id: "tb-ed6-3",
            badge: "СВЯЗЬ",
            heading: "Методический центр",
            content: "Открытая документация по запуску гибридных аудиторий.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-ed6",
            title: "Хартия открытых образовательных инноваций",
            organization: "Academic Alliance",
            year: "2026",
          },
        ],
      },
    ],
  },
  {
    id: "demo-creative-brand-studio",
    title: "Креативная стратегия бренда и визуальной айдентики 2026",
    topic: "Дизайн-системы, эмоциональный маркетинг и мультимедийный опыт",
    instructions:
      "Яркая авторская тема Creative с журнальной антиквой Playfair Display.",
    audience: "Маркетинг-директора (CMO) и креативные команды",
    language: "ru",
    styleId: "creative",
    fontFamily: "playfair",
    aspectRatio: "16:9",
    imageSource: "ai",
    slideCount: 5,
    isDemo: true,
    category: "Creative • Бренд и дизайн",
    createdAt: "2026-10-22T14:00:00.000Z",
    updatedAt: "2026-10-24T09:50:00.000Z",
    slides: [
      {
        id: "s-cr-1",
        order: 1,
        layout: "title",
        badge: "BRAND ARCHITECTURE • 2026",
        title: "Эстетика смыслов: как сильный дизайн формирует лояльность",
        subtitle:
          "Авторская система визуальных коммуникаций для цифровых продуктов нового поколения",
        textBlocks: [
          {
            id: "tb-cr1-1",
            badge: "УЗНАВАЕМОСТЬ",
            heading: "+74% запоминаемость образа",
            content: "Единый визуальный язык во всех точках касания с аудиторией",
          },
          {
            id: "tb-cr1-2",
            badge: "СИСТЕМА",
            heading: "Живая дизайн-система",
            content: "Адаптивная типографика, тактильные микро-анимации и 3D-графика",
          },
        ],
        images: [
          {
            id: "img-cr1",
            url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85",
            alt: "Скульптурная 3D-композиция",
            caption: "Визуальная метафора пластичности бренда",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-cr1",
            title: "McKinsey Business Value of Design Index",
            organization: "McKinsey Design",
            year: "2026",
          },
        ],
      },
      {
        id: "s-cr-2",
        order: 2,
        layout: "three-cards",
        badge: "ДНК ВИЗУАЛЬНОГО СТИЛЯ",
        title: "Три измерения современного брендинга",
        subtitle:
          "От статичного логотипа к динамической среде общения с человеком",
        textBlocks: [
          {
            id: "tb-cr2-1",
            badge: "01 • ГОЛОС",
            heading: "Искренняя интонация",
            content:
              "Отказ от канцелярита в пользу живого, уважительного и точного редакторского языка.",
          },
          {
            id: "tb-cr2-2",
            badge: "02 • ФОРМА",
            heading: "Выразительная пластика",
            content:
              "Контраст классической типографики с чистыми геометрическими сетками и воздухом.",
          },
          {
            id: "tb-cr2-3",
            badge: "03 • ДВИЖЕНИЕ",
            heading: "Моушн-айдентика",
            content:
              "Узнаваемая физика движения элементов интерфейса, переходов и видеоформатов.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-cr2",
            title: "Design Council Double Diamond Framework",
            organization: "UK Design Council",
            year: "2026",
          },
        ],
      },
      {
        id: "s-cr-3",
        order: 3,
        layout: "hero-photo",
        badge: "ЭМОЦИОНАЛЬНЫЙ РЕЗОНАНС",
        title: "Люди выбирают продукты, в которых чувствуется культура внимания",
        subtitle:
          "Продуманная эстетика повышает доверие к бренду в первые 50 миллисекунд знакомства с интерфейсом",
        textBlocks: [
          {
            id: "tb-cr3-1",
            badge: "ИССЛЕДОВАНИЕ",
            heading: "2.1x выше конверсия в целевое действие",
            content: "При переходе на целостную систему визуального сторителлинга",
          },
        ],
        images: [
          {
            id: "img-cr3",
            url: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85",
            alt: "Художественный градиентный свет",
            caption: "Световая палитра новой бренд-платформы",
            fit: "cover",
          },
        ],
        charts: [],
        style: { overlayOpacity: 0.58 },
        sources: [
          {
            id: "src-cr3",
            title: "Nielsen Norman Group Aesthetic-Usability Study",
            organization: "NN/g",
            year: "2026",
          },
        ],
      },
      {
        id: "s-cr-4",
        order: 4,
        layout: "chart-stats",
        badge: "МАРКЕТИНГОВЫЙ ЭФФЕКТ",
        title: "Влияние редизайна на ключевые бренд-метрики",
        subtitle:
          "Замеры Brand Lift до и через 6 месяцев после запуска обновлённой айдентики",
        textBlocks: [
          {
            id: "tb-cr4-1",
            heading: "Органический охват",
            content:
              "Виральность продуктовых релизов выросла на 86% без увеличения рекламного бюджета.",
          },
        ],
        images: [],
        charts: [
          {
            id: "chart-cr4",
            type: "bar",
            title: "Рост показателей восприятия бренда (%)",
            unit: "%",
            data: [
              { label: "Узнаваемость", value: 84 },
              { label: "Доверие", value: 91 },
              { label: "Вовлечённость", value: 78 },
              { label: "Рекомендации", value: 88 },
            ],
            stats: [
              { label: "Brand Recall", value: "+74%", trend: "спонтанное знание" },
              { label: "Конверсия сайта", value: "2.1x", trend: "рост заявок" },
              { label: "Скорость вёрстки", value: "4x", trend: "единый UI-кит" },
            ],
          },
        ],
        style: {},
        sources: [
          {
            id: "src-cr4",
            title: "Kantar BrandZ Global Brand Equity Report",
            organization: "Kantar",
            year: "2026",
          },
        ],
      },
      {
        id: "s-cr-5",
        order: 5,
        layout: "closing",
        badge: "ФИНАЛ ПРЕЗЕНТАЦИИ",
        title: "Создаём визуальные миры, которые остаются в памяти",
        subtitle:
          "Полный брендбук, UI-библиотека компонентов и гайдлайны готовы к передаче команде",
        textBlocks: [
          {
            id: "tb-cr5-1",
            badge: "БРЕНДБУК",
            heading: "120 страниц правил",
            content: "Логотип, охранные поля, цветовые профили и редакционная политика.",
          },
          {
            id: "tb-cr5-2",
            badge: "FIGMA KIT",
            heading: "350+ токенов и блоков",
            content: "Готовая дизайн-система для веба, мобильных приложений и презентаций.",
          },
          {
            id: "tb-cr5-3",
            badge: "ЗАПУСК",
            heading: "Арт-надзор релиза",
            content: "Сопровождение ключевой рекламной кампании и продуктового анонса.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-cr5",
            title: "SlideAI Creative Studio Brand Guidelines",
            organization: "Design Systems Lab",
            year: "2026",
          },
        ],
      },
    ],
  },
  {
    id: "demo-dark-premium-luxury",
    title: "Квантово-устойчивая финансовая инфраструктура 2027",
    topic: "Институциональная безопасность активов и архитектура частного банкинга",
    instructions:
      "Тема Dark Premium: графитовый обсидиан, шампанское золото и безупречная сдержанность.",
    audience: "Правление банка и закрытый инвестиционный клуб",
    language: "ru",
    styleId: "dark-premium",
    fontFamily: "manrope",
    aspectRatio: "16:9",
    imageSource: "ai",
    slideCount: 5,
    isDemo: true,
    category: "Dark Premium • FinTech",
    createdAt: "2026-10-23T08:30:00.000Z",
    updatedAt: "2026-10-24T13:10:00.000Z",
    slides: [
      {
        id: "s-dp-1",
        order: 1,
        layout: "title",
        badge: "PRIVATE INSTITUTIONAL BRIEFING",
        title: "Квантово-устойчивая архитектура частного банкинга",
        subtitle:
          "Абсолютная защита капитала, мгновенный клиринг и постквантовая криптография нового стандарта",
        textBlocks: [
          {
            id: "tb-dp1-1",
            badge: "НАДЁЖНОСТЬ",
            heading: "99.999% доступность ядра",
            content: "Геораспределённый реестр с аппаратным шифрованием HSM",
          },
          {
            id: "tb-dp1-2",
            badge: "СТАНДАРТ",
            heading: "Постквантовые алгоритмы NIST",
            content: "Упреждающая защита транзакций и архивов на десятилетия вперёд",
          },
        ],
        images: [
          {
            id: "img-dp1",
            url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=85",
            alt: "Финансовый небоскрёб",
            caption: "Институциональный контур управления капиталом",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-dp1",
            title: "BIS Innovation Hub: Project Leap Quantum-Safe Finance",
            organization: "Bank for International Settlements",
            year: "2026",
          },
        ],
      },
      {
        id: "s-dp-2",
        order: 2,
        layout: "text-image",
        badge: "КРИПТОГРАФИЧЕСКИЙ ЩИТ",
        title: "Многоуровневая защита высокоценных транзакций",
        subtitle:
          "Сочетание аппаратных модулей доверия и математически верифицированных протоколов",
        textBlocks: [
          {
            id: "tb-dp2-1",
            badge: "I",
            heading: "Гибридные постквантовые ключи",
            content:
              "Одновременное использование классической эллиптической криптографии и решётчатых схем ML-KEM.",
          },
          {
            id: "tb-dp2-2",
            badge: "II",
            heading: "Мультиподпись MPC нового поколения",
            content:
              "Разделение полномочий без единой точки компрометации приватного ключа.",
          },
          {
            id: "tb-dp2-3",
            badge: "III",
            heading: "Мгновенный комплаенс-аудит",
            content:
              "Доказательства с нулевым разглашением (ZK-Proofs) для проверки лимитов без раскрытия портфеля.",
          },
        ],
        images: [
          {
            id: "img-dp2",
            url: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85",
            alt: "Аппаратное шифрование",
            caption: "Квантово-защищённый шлюз расчётов",
            fit: "cover",
          },
        ],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-dp2",
            title: "NIST Post-Quantum Cryptography Standardization FIPS 203",
            organization: "NIST",
            year: "2025",
          },
        ],
      },
      {
        id: "s-dp-3",
        order: 3,
        layout: "chart-stats",
        badge: "СТРУКТУРА КАПИТАЛА И СКОРОСТЬ",
        title: "Распределение защищённых резервов и метрики расчётов",
        subtitle:
          "Аудированные показатели институциональной платформы за 2026 финансовый год",
        textBlocks: [
          {
            id: "tb-dp3-1",
            heading: "Сокращение издержек клиринга",
            content:
              "Прямые атомарные расчёты T+0 высвобождают до 22% заблокированной межбанковской ликвидности.",
          },
        ],
        images: [],
        charts: [
          {
            id: "chart-dp3",
            type: "donut",
            title: "Аллокация активов под защитой (%)",
            unit: "%",
            data: [
              { label: "Гос. облигации AAA", value: 44 },
              { label: "Корп. ликвидность", value: 28 },
              { label: "Токенизир. золото", value: 18 },
              { label: "Венчурный резерв", value: 10 },
            ],
            stats: [
              { label: "Активы под защитой", value: "$48.5B", trend: "+62% за год" },
              { label: "Скорость клиринга", value: "0.4 сек", trend: "режим T+0" },
              { label: "Инциденты ИБ", value: "0", trend: "за 5 лет аудита" },
            ],
          },
        ],
        style: {},
        sources: [
          {
            id: "src-dp3",
            title: "Deloitte Global Institutional Custody Survey",
            organization: "Deloitte Insights",
            year: "2026",
          },
        ],
      },
      {
        id: "s-dp-4",
        order: 4,
        layout: "timeline",
        badge: "МИГРАЦИЯ ИНФРАСТРУКТУРЫ",
        title: "График перехода контура банка на стандарт 2027",
        subtitle:
          "Бесшовное обновление криптографического ядра без прерывания клиентских операций",
        textBlocks: [
          {
            id: "tb-dp4-1",
            badge: "ФАЗА I",
            heading: "Крипто-инвентаризация",
            content:
              "Полное картирование всех межбанковских шлюзов, сертификатов и архивов.",
          },
          {
            id: "tb-dp4-2",
            badge: "ФАЗА II",
            heading: "Гибридный шлюз HSM",
            content:
              "Включение двойного контура подписи для крупных казначейских переводов.",
          },
          {
            id: "tb-dp4-3",
            badge: "ФАЗА III",
            heading: "Клиентские терминалы",
            content:
              "Обновление мобильных биометрических ключей для клиентов Private Banking.",
          },
          {
            id: "tb-dp4-4",
            badge: "ФАЗА IV",
            heading: "Полная сертификация",
            content:
              "Международный аудит устойчивости и переход всех узлов на квантово-безопасный протокол.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-dp4",
            title: "World Economic Forum Quantum Security Blueprint",
            organization: "WEF",
            year: "2026",
          },
        ],
      },
      {
        id: "s-dp-5",
        order: 5,
        layout: "closing",
        badge: "РЕЗЮМЕ ДЛЯ ПРАВЛЕНИЯ",
        title: "Безупречная репутация опирается на опережающие технологии",
        subtitle:
          "Персональная демонстрация защищённого расчётного узла для членов комитета",
        textBlocks: [
          {
            id: "tb-dp5-1",
            badge: "РЕШЕНИЕ",
            heading: "Утверждение Фазы I",
            content: "Старт криптографического аудита в рамках утверждённого ИТ-бюджета.",
          },
          {
            id: "tb-dp5-2",
            badge: "КОМИТЕТ",
            heading: "Закрытый стенд",
            content: "Тестирование стресс-сценариев совместно с департаментом рисков.",
          },
          {
            id: "tb-dp5-3",
            badge: "ДИРЕКЦИЯ",
            heading: "Прямой контакт",
            content: "Департамент стратегической архитектуры и киберустойчивости.",
          },
        ],
        images: [],
        charts: [],
        style: {},
        sources: [
          {
            id: "src-dp5",
            title: "Регламент комитета по технологиям и рискам",
            organization: "Executive Board",
            year: "2026",
          },
        ],
      },
    ],
  },
];
