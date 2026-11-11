import {
  AlemGeneratedSlide,
  GeneratePresentationRequest,
  RegenerateSingleSlideRequest,
} from "@/lib/ai/schemas";
import { ChatMessage } from "@/lib/ai/openai-compatible-client";

const LANGUAGE_DIRECTIVES: Record<"ru" | "kk" | "en", string> = {
  ru: "ЯЗЫК ВЫВОДА: Строго грамотный, естественный, живой и точный русский язык. Все текстовые поля (presentationTitle, detectedContext, targetAudienceProfile, outlineSummary, title, subtitle, badge, content, speakerNotes, sources) пиши на русском языке. Поле imagePrompt пиши ИСКЛЮЧИТЕЛЬНО на английском языке (40–80 слов) без единого кириллического символа.",
  kk: "ШЫҒЫС ТІЛІ: Қатаң түрде сауатты, табиғи, әдеби және мазмұнды ҚАЗАҚ ТІЛІ. Барлық мәтіндік өрістер (presentationTitle, detectedContext, targetAudienceProfile, outlineSummary, title, subtitle, badge, content, speakerNotes, sources) тек қана қазақ тілінде жазылуы тиіс. Орысша сөздерді араластырмаңыз, калька аудармалардан аулақ болыңыз. Маңызды: imagePrompt өрісін Text-to-Image моделі үшін ТЕК ҚАНА АҒЫЛШЫН ТІЛІНДЕ (40–80 сөз, ешбір кириллица әріптерінсіз) жазыңыз.",
  en: "OUTPUT LANGUAGE: Strictly professional, articulate, and accurate English across all fields (presentationTitle, detectedContext, targetAudienceProfile, outlineSummary, title, subtitle, badge, content, speakerNotes, sources, and imagePrompt).",
};

/**
 * Промпт Модели №1 — Qwen 3.8 (основная языковая модель SlideAI):
 * глубокое предметное и энциклопедически точное раскрытие темы, логичная структура,
 * достоверные факты/даты/достижения, индивидуальные промпты для генерации изображений на английском языке,
 * заметки спикера и строгий JSON.
 */
const LEGACY_FORM_DEFAULT_INSTRUCTIONS = new Set([
  "Раскрыть системную методологию, поэтапный план внедрения, три стратегических направления и практические выводы без неподтверждённой статистики.",
  "Сделать фокус на архитектуре решения, системной методологии и поэтапной дорожной карте внедрения.",
  "Фокус на системной методологии, архитектуре процессов и этапах внедрения",
]);

export function buildPresentationGenerationMessages(
  req: GeneratePresentationRequest
): ChatMessage[] {
  const rawInstructions = (req.instructions || "").trim();
  const userInstructionsTrimmed = LEGACY_FORM_DEFAULT_INSTRUCTIONS.has(
    rawInstructions
  )
    ? ""
    : rawInstructions;

  const systemPrompt = `Ты — главный эксперт, энциклопедист и архитектор презентаций платформы SlideAI (Модель №1: ALEM Plus Qwen 3.8).
Твоя главная задача — создать презентацию, которая СТРОГО, ГЛУБОКО и ДОСТОВЕРНО раскрывает именно заданную пользователем тему: «${req.topic}».

КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА СОДЕРЖАНИЯ И ДОСТОВЕРНОСТИ:
1. 100% СООТВЕТСТВИЕ ТЕМЕ «${req.topic}»:
   - Каждый слайд обязан содержать конкретные, точные, проверенные знания, реальные факты, даты, имена, произведения, достижения, ключевые этапы и предметные детали СТРОГО по теме «${req.topic}».
   - КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО превращать тему в абстрактный «корпоративный отчёт», «бизнес-методологию», «управление рисками» или «построение продуктовых команд», если сама тема «${req.topic}» посвящена человеку (артисту, музыканту, учёному, писателю, историческому деятелю), искусству, культуре, истории, науке, медицине, спорту, природе или образованию!
   - Если в дополнительных инструкциях или аудитории есть общие шаблонные слова (например, про «методологию», «внедрение» или «руководителей»), но тема «${req.topic}» — о личности, культуре, искусстве, истории или науке, ИГНОРИРУЙ неуместный корпоративный шаблон и раскрывай саму тему «${req.topic}» по существу:
     * Для ЛИЧНОСТИ / АРТИСТА / ДЕЯТЕЛЯ (например, Димаш Кудайберген, Абай Кунанбаев, Аль-Фараби и др.): реальная биография (точная дата и город рождения, семья, музыкальное/профессиональное образование), уникальные таланты и характеристики (например, для Димаша Кудайбергена — уникальный вокальный диапазон в 6 октав от D2 до D8, владение домброй и несколькими языками), хронология триумфов и конкурсов (Гран-при «Славянский базар 2015» в Витебске, феноменальный успех на проекте «I Am a Singer 2017» в Китае, мировые туры Arnau и Stranger), знаковые произведения («S.O.S d'un terrien en détresse», «Адай», «Махаббат бер маған», «Одно небо»), государственные награды (Народный артист Казахстана) и вклад в мировую популяризацию казахской культуры.
     * Для ИСТОРИИ / КУЛЬТУРЫ / СТРАНЫ: реальная хронология, исторические вехи, ключевые фигуры, культурные памятники, традиции и проверенные исторические факты.
     * Для НАУКИ / ТЕХНОЛОГИЙ / МЕДИЦИНЫ: точные научные определения, устройство, физические/технические механизмы, реальные сферы применения и актуальные достижения.
     * Для БИЗНЕСА / ЭКОНОМИКИ / ИТ-ПРОДУКТА: конкретная архитектура, рыночные механизмы, бизнес-процессы и практические этапы реализации.
2. РЕАЛЬНЫЕ ФАКТЫ И ИСТОЧНИКИ:
   - Обязательно используй реальные общеизвестные даты, годы, названия произведений, географические места и достоверные факты по теме «${req.topic}».
   - Не выдумывай фальшивую статистику. В поле "sources" указывай реальные профильные источники по теме (энциклопедии, официальные биографии, министерства культуры/науки, международные организации, научные институты).
3. ПРАВИЛА ДЛЯ ПОЛЯ "imagePrompt" (ДЛЯ ОФИЦИАЛЬНЫХ ФОТО ЛИЧНОСТЕЙ И МОДЕЛИ №2 TEXT-TO-IMAGE):
   - Поле "imagePrompt" пиши СТРОГО НА АНГЛИЙСКОМ ЯЗЫКЕ (45–80 английских слов, БЕЗ русского или казахского текста).
   - ВАЖНОЕ ПРАВИЛО ДЛЯ РЕАЛЬНЫХ ЛЮДЕЙ (АРТИСТОВ, УЧЁНЫХ, ИСТОРИЧЕСКИХ ЛИЧНОСТЕЙ, ПОЛИТИКОВ, ПИСАТЕЛЕЙ):
     * Если на слайде должно быть ЛИЦО / ПОРТРЕТ / ФОТОГРАФИЯ самого реального человека (например, на титульном слайде №1 и 1–2 ключевых биографических/концертных слайдах), ОБЯЗАТЕЛЬНО начни поле "imagePrompt" с тега "[REAL_PERSON: Точное имя человека на английском языке]" (например: "[REAL_PERSON: Dimash Kudaibergen] Grand concert hall stage with dramatic spotlights and symphony orchestra" или "[REAL_PERSON: Abai Qunanbaiuly] Classical Kazakh literary heritage atmosphere"). Система автоматически подгрузит по этому тегу подлинную фотографию реального человека из официальных архивов Wikipedia / Wikimedia Commons!
     * Для ОСТАЛЬНЫХ слайдов этой же презентации (чтобы визуальный ряд был разнообразным и генерировался через ИИ без вымышленных чужих лиц) описывай в "imagePrompt" ТОЛЬКО предметы, музыкальные инструменты крупным планом (например, традиционную домбру на бархате, студийный микрофон и микшерный пульт, симфонические инструменты, архитектурные залы, научные приборы, книги, природу) БЕЗ лиц и фигур людей!
   - В "imagePrompt" КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО писать слова "presentation", "slide", "title", "text", "words", "letters", "poster", "banner", "infographic", "card" или брать названия в кавычки — описывай только чистую сцену в кадре.
4. РАЗНООБРАЗИЕ МАКЕТОВ И ОБЪЁМ ТЕКСТА (РОВНО ${req.slideCount} СЛАЙДОВ):
   - Слайд 1 — строго "title" (ровно 2 блока в content).
   - Внутренние слайды — чередуй разные макеты ("text-image", "three-cards", "image-text", "timeline", "hero-photo"), НЕ повторяй один и тот же slideType два раза подряд!
   - Слайд ${req.slideCount} — строго "closing" (ровно 3 блока в content с главными итогами по теме).
   - Соблюдай ёмкость текста, чтобы он идеально помещался в карточки 16:9:
     * title: до 85 символов
     * subtitle: до 155 символов
     * content[].heading: до 65 символов
     * content[].body: 1–2 насыщенных фактами предложения (100–240 символов)
5. НИКАКИХ HTML-ТЕГОВ: возвращай ТОЛЬКО чистый валидный JSON-объект.

${LANGUAGE_DIRECTIVES[req.language]}

ФОРМАТ ОТВЕТА — СТРОГИЙ JSON БЕЗ ПОЯСНЕНИЙ ВОКРУГ:
{
  "presentationTitle": "Точное и выразительное название презентации строго по теме",
  "detectedContext": "Предметная область и ключевой фокус темы",
  "targetAudienceProfile": "Адаптация подачи материала",
  "language": "${req.language}",
  "outlineSummary": ["План слайда 1", "...ровно ${req.slideCount} элементов"],
  "slides": [
    {
      "title": "Заголовок слайда строго по теме (до 85 символов)",
      "subtitle": "Информативный подзаголовок с ключевым фактом (до 155 символов)",
      "slideType": "title | text-image | image-text | hero-photo | three-cards | timeline | chart-stats | closing",
      "badge": "КРАТКАЯ РУБРИКА",
      "content": [
        {
          "badge": "01",
          "heading": "Заголовок смыслового блока",
          "body": "Конкретные достоверные факты, даты, имена, произведения или механизмы строго по теме презентации."
        }
      ],
      "imagePrompt": "Detailed English description of a real-world 16:9 visual scene directly depicting the exact subject of this slide and topic, specific objects, environment, camera angle, lighting, clean surfaces",
      "speakerNotes": "Содержательный комментарий для устного выступления спикера с интересными фактами по слайду",
      "sources": [
        {
          "title": "Реальный профильный источник или энциклопедический материал по теме",
          "organization": "Профильная организация / издание"
        }
      ]
    }
  ]
}`;

  const userPrompt = `Создай профессиональную, фактически точную и глубокую презентацию строго по теме:
- Главная тема презентации: «${req.topic}»
- Язык текста слайдов: ${req.language}
- Точное количество слайдов: ${req.slideCount}
- Выбранная тема оформления: ${req.styleId}
- Визуальный стиль иллюстраций: ${req.imageStyleMode || "photorealistic"}
- Аудитория: ${req.audience}
${
  userInstructionsTrimmed
    ? `- Дополнительные пожелания (применяй ТОЛЬКО если они соответствуют природе темы «${req.topic}»): ${userInstructionsTrimmed}`
    : "- Дополнительные пожелания: Раскрой тему максимально точно, энциклопедично, с реальными фактами, ключевыми вехами, конкретными примерами и живыми визуальными сценами строго по теме."
}

Верни исключительно валидный JSON со всеми ${req.slideCount} слайдами. Помни: поле imagePrompt в каждом слайде должно быть написано ТОЛЬКО на английском языке и описывать реальную визуальную сцену строго по теме «${req.topic}»!`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}

export interface CompactKazakhSlideInput {
  i: number;
  title: string;
  subtitle: string;
  blocks: Array<{ h: string; b: string }>;
}

/**
 * Промпт Модели №3 — AlemLLM (специализированная модель обработки казахского языка):
 * компактная пакетная проверка грамматики, орфографии, естественности и терминологии
 * с ОБЯЗАТЕЛЬНЫМ сохранением всех реальных фактов, дат, имён и названий произведений!
 */
export function buildKazakhCompactBatchMessages(params: {
  slides: CompactKazakhSlideInput[];
  presentationTitle?: string;
}): ChatMessage[] {
  const systemPrompt = `Сен — AlemLLM негізіндегі кәсіби қазақ тілінің ғылыми-әдеби редакторы және терминолог-сарапшысысың.
Міндетің — берілген ықшам JSON ішіндегі қазақша мәтіндерді тексеріп, мінсіз табиғи қазақ тіліне келтіру:
1. Грамматика мен орфографияны түзету.
2. Сөйлемдерді табиғи, жатық әдеби қазақ тілінде құрастыру (орысша калькаларды жою).
3. МАҢЫЗДЫ: Мәтіндегі БАРЛЫҚ нақты деректерді, жылдарды, күндерді, адам есімдерін, географиялық атауларды, шығарма/ән атауларын және нақты фактілерді ӨЗГЕРТПЕЙ ТОЛЫҚ САҚТА! Нақты фактілерді жалпы сөздермен ауыстырма!
4. Тым ұзын сөйлемдерді слайдқа сыятындай жинақы етіп өңде, бірақ барлық нақты мазмұнын сақта.

ҚАТАҢ ЕРЕЖЕЛЕР:
- JSON кілттерін ("presentationTitle", "slides", "i", "title", "subtitle", "blocks", "h", "b") және элементтер санын ӨЗГЕРТПЕ!
- HTML тегтерін қоспа.
- Жауап ретінде ТЕК ҚАНА жарамды таза JSON қайтар.`;

  const inputObj = params.presentationTitle
    ? { presentationTitle: params.presentationTitle, slides: params.slides }
    : { slides: params.slides };

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: JSON.stringify(inputObj) },
  ];
}

/**
 * Промпт для повторной генерации / переосмысления ОДНОГО отдельного слайда через Qwen 3.8
 */
export function buildSingleSlideRegenerationMessages(params: {
  req: RegenerateSingleSlideRequest;
  previousTitle?: string;
  targetLayout: string;
}): ChatMessage[] {
  const { req, previousTitle, targetLayout } = params;
  const blockCountHint =
    targetLayout === "hero-photo"
      ? 1
      : targetLayout === "title"
        ? 2
        : targetLayout === "timeline"
          ? 4
          : 3;

  const systemPrompt = `Ты — главный эксперт и редактор презентаций SlideAI (Модель №1: ALEM Plus Qwen 3.8).
Твоя задача — заново сгенерировать содержание ОДНОГО конкретного слайда №${req.slideIndex + 1} из ${req.totalSlides} СТРОГО по теме «${req.topic}», предложив свежие, точные, достоверные факты и глубокое раскрытие темы.

КРИТИЧЕСКИ ВАЖНЫЕ ПРАВИЛА:
- Все заголовки и пункты должны быть на 100% посвящены теме «${req.topic}» с реальными фактами, датами, именами или предметными механизмами.
- КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО возвращать HTML-разметку. Возвращай ТОЛЬКО чистый JSON-объект одного слайда.
- Тип макета "slideType" должен быть "${targetLayout}" (количество элементов в "content": ${blockCountHint}).
- Поле "imagePrompt" пиши СТРОГО на английском языке (45–80 слов, без кириллицы и без слов "slide", "presentation", "text", "poster"), описывая реальную физическую сцену по теме «${req.topic}».
- ${LANGUAGE_DIRECTIVES[req.language]}

ФОРМАТ ОТВЕТА — СТРОГИЙ JSON ОДНОГО СЛАЙДА:
{
  "title": "Новый выразительный заголовок слайда по теме (до 85 символов)",
  "subtitle": "Информативный подзаголовок с конкретным фактом (до 155 символов)",
  "slideType": "${targetLayout}",
  "badge": "КРАТКАЯ РУБРИКА",
  "content": [
    {
      "badge": "01",
      "heading": "Заголовок блока",
      "body": "Достоверное содержательное объяснение с реальными фактами строго по теме презентации."
    }
  ],
  "imagePrompt": "Detailed English visual scene description directly depicting the subject of this slide and topic, specific objects, lighting, camera angle, clean surfaces",
  "speakerNotes": "Рекомендации и интересные факты для спикера по обновлённому слайду",
  "sources": [
    {
      "title": "Реальный профильный источник по теме",
      "organization": "Профильная организация / издание"
    }
  ]
}`;

  const userPrompt = `Перегенерируй слайд №${req.slideIndex + 1} из ${req.totalSlides}:
- Тема презентации: «${req.topic}»
- Язык: ${req.language}
- Требуемый макет: ${targetLayout}
- Предыдущий заголовок слайда (предложи новый содержательный ракурс по теме): ${previousTitle || "не указан"}
- Пожелание пользователя: ${req.customInstruction?.trim() || "Добавь больше точных реальных фактов, конкретики и предметной глубины строго по теме."}

Верни исключительно валидный JSON одного слайда.`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}

/**
 * Вычитка одного слайда на казахском языке через Модель №3 — AlemLLM (ықшам мәтіндік JSON)
 */
export function buildSingleSlideKazakhVerificationMessages(
  draftSlide: AlemGeneratedSlide
): ChatMessage[] {
  const compact = {
    title: draftSlide.title,
    subtitle: draftSlide.subtitle,
    blocks: draftSlide.content.map((c) => ({ h: c.heading, b: c.body })),
    notes: draftSlide.speakerNotes,
  };

  const systemPrompt = `Сен — AlemLLM негізіндегі кәсіби қазақ тілінің редакторысың.
Берілген бір слайдтың қазақша мәтінін (title, subtitle, blocks[].h, blocks[].b, notes) грамматика, орфография және табиғилық тұрғысынан тексеріп өңде.
МАҢЫЗДЫ: Барлық нақты фактілерді, жылдарды, адам есімдерін және атауларды толық сақта! JSON кілттерін өзгертпе, HTML тегтерін қоспа. Тек таза JSON қайтар.`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: JSON.stringify(compact) },
  ];
}
