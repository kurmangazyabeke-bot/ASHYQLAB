"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Sparkles,
  Users,
  Globe2,
  Layers,
  Palette,
  Monitor,
  Image as ImageIcon,
  Upload,
  EyeOff,
  Wand2,
  Check,
  AlertTriangle,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { SlideCanvas } from "@/components/slide-canvas";
import {
  PRESENTATION_STYLES,
  IMAGE_STYLE_MODES,
  getDefaultImageStyleForTheme,
  getImageStyleConfig,
  getStyleById,
  CURATED_AI_IMAGES,
  FONT_OPTIONS,
} from "@/lib/styles";
import { LANGUAGE_LABELS, compressImageFile } from "@/lib/utils";
import {
  ImageSourceType,
  ImageStyleMode,
  PresentationFontId,
  PresentationLanguage,
  Slide,
} from "@/types/presentation";
import { usePresentations } from "@/context/presentation-context";

const TOPIC_SUGGESTIONS: {
  label: string;
  topic: string;
  lang: PresentationLanguage;
  audience: string;
  instructions: string;
}[] = [
  {
    label: "🇰🇿 Димаш Құдайберген — әлемдік феномен",
    topic: "Димаш Құдайберген: өмірбаяны, вокалдық феномені және әлемдік сахнадағы триумфы",
    lang: "kk",
    audience: "Широкая аудитория",
    instructions:
      "Димаштың Ақтөбедегі балалық шағы мен музыкалық білімі, 6 октавалық сирек вокалдық диапазоны, Витебскідегі «Славян базары» (2015), «I Am a Singer» (2017), Bastau, Arnau, Stranger әлемдік турнелері және қазақ мәдениетін әлемге танытудағы рөлі туралы нақты деректермен баяндау.",
  },
  {
    label: "🇰🇿 Цифрлық білім беру (Қазақша)",
    topic: "Жасанды интеллект негізіндегі заманауи мектеп пен университет экожүйесі",
    lang: "kk",
    audience: "Білім беру саласының басшылары мен ұстаздар",
    instructions:
      "Қазақ тіліндегі адаптивті оқыту платформалары, цифрлық зертханалар және оқушылардың үлгерімін талдау туралы айту.",
  },
  {
    label: "🇷🇺 Стартап-питч для инвесторов",
    topic: "Платформа автоматизации клиентской поддержки с помощью AI-агентов",
    lang: "ru",
    audience: "Венчурные инвесторы и бизнес-ангелы",
    instructions:
      "Показать объём рынка, проблему ручной поддержки, unit-экономику и план масштабирования на 2026–2027 годы.",
  },
  {
    label: "🇬🇧 Global FinTech Strategy (EN)",
    topic: "Next-Generation Cross-Border Payments & Treasury Infrastructure",
    lang: "en",
    audience: "Enterprise CFOs & Financial Partners",
    instructions:
      "Focus on instant settlement, regulatory compliance, liquidity optimization, and cost reduction metrics.",
  },
  {
    label: "🇷🇺 Кибербезопасность предприятия",
    topic: "Zero-Trust архитектура и защита корпоративных данных в облаке",
    lang: "ru",
    audience: "Совет директоров и ИТ-директора (CIO/CISO)",
    instructions:
      "Отразить риски утечек, многофакторную защиту, автоматическое реагирование на инциденты и окупаемость ИБ.",
  },
];

const AUDIENCE_PRESETS = [
  "Широкая аудитория",
  "Студенты и академическое сообщество",
  "Ценители культуры и искусства",
  "Руководители и бизнес-команды",
  "Инвесторы и совет директоров",
  "ИТ-специалисты и инженеры",
  "Государственный сектор и регуляторы",
];

const LEGACY_CORPORATE_INSTRUCTIONS = new Set([
  "Раскрыть системную методологию, поэтапный план внедрения, три стратегических направления и практические выводы без неподтверждённой статистики.",
  "Сделать фокус на архитектуре решения, системной методологии и поэтапной дорожной карте внедрения.",
  "Фокус на системной методологии, архитектуре процессов и этапах внедрения",
]);

export default function CreatePresentationPage() {
  const router = useRouter();
  const { pendingConfig, setPendingConfig, aiStatus } = usePresentations();
  const isDemoMode = aiStatus.mode === "demo";
  const isImageDemoMode = (aiStatus.imageProvider?.mode || "demo") === "demo";

  const [topic, setTopic] = useState(pendingConfig?.topic || "");
  const [instructions, setInstructions] = useState(() => {
    const init = (pendingConfig?.instructions || "").trim();
    return LEGACY_CORPORATE_INSTRUCTIONS.has(init) ? "" : init;
  });
  const [audience, setAudience] = useState(() => {
    const init = (pendingConfig?.audience || "").trim();
    if (
      !init ||
      init === "Руководители компаний и продуктовые команды" ||
      init === "Инвесторы и совет директоров"
    ) {
      return "Широкая аудитория";
    }
    return init;
  });
  const [language, setLanguage] = useState<PresentationLanguage>(
    pendingConfig?.language || "ru"
  );
  const [slideCount, setSlideCount] = useState<number>(
    pendingConfig?.slideCount || 8
  );
  const [styleId, setStyleId] = useState<string>(
    pendingConfig?.styleId || "futuristic"
  );
  const [fontFamily, setFontFamily] = useState<PresentationFontId>(
    pendingConfig?.fontFamily || "montserrat"
  );
  const [imageSource, setImageSource] = useState<ImageSourceType>(
    pendingConfig?.imageSource || "ai"
  );
  const [imageStyleMode, setImageStyleMode] = useState<ImageStyleMode>(
    pendingConfig?.imageStyleMode ||
      getDefaultImageStyleForTheme(pendingConfig?.styleId || "futuristic")
  );
  const [generateThreeCardImages, setGenerateThreeCardImages] =
    useState<boolean>(pendingConfig?.generateThreeCardImages ?? false);
  const [customImages, setCustomImages] = useState<string[]>(
    pendingConfig?.customImages || [CURATED_AI_IMAGES[2].url]
  );
  const [customImageUrlInput, setCustomImageUrlInput] = useState("");
  const [simulateError, setSimulateError] = useState(false);
  const [topicError, setTopicError] = useState("");

  const selectedStyle = getStyleById(styleId);
  const selectedImageModeInfo = getImageStyleConfig(imageStyleMode);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      try {
        const compressed = await compressImageFile(file);
        setCustomImages((prev) => [compressed, ...prev]);
      } catch {
        // Ignore invalid files
      }
    }
  };

  const handleAddCustomImageUrl = () => {
    if (!customImageUrlInput.trim()) return;
    setCustomImages((prev) => [customImageUrlInput.trim(), ...prev]);
    setCustomImageUrlInput("");
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setTopicError("Пожалуйста, укажите тему презентации");
      return;
    }
    setTopicError("");

    setPendingConfig({
      topic: topic.trim(),
      instructions: instructions.trim(),
      audience: audience.trim() || "Широкая аудитория",
      language,
      slideCount,
      styleId: selectedStyle.id,
      fontFamily,
      aspectRatio: "16:9",
      imageSource,
      imageStyleMode,
      generateThreeCardImages,
      customImages,
      simulateError,
    });

    router.push("/generate");
  };

  // Live preview slide reflecting current form state (Unified Slide JSON Model)
  const previewSlide: Slide = {
    id: "preview-cover",
    order: 1,
    layout: "title",
    badge: `SLIDEAI • ${LANGUAGE_LABELS[language]?.native.toUpperCase()} • ${slideCount} СЛАЙДОВ`,
    title: topic.trim() || "Заголовок вашей будущей презентации",
    subtitle:
      instructions.trim() ||
      `Структурированная презентация в формате 16:9 для аудитории «${audience}»`,
    textBlocks: [
      {
        id: "ptb-1",
        badge: "01",
        heading: "Целевая аудитория",
        content: audience || "Профессиональное сообщество",
      },
      {
        id: "ptb-2",
        badge: "02",
        heading: `Шаблон ${selectedStyle.name}`,
        content: `8 типов макетов 16:9 • Шрифт ${
          FONT_OPTIONS.find((f) => f.id === fontFamily)?.name || "Inter"
        }`,
      },
    ],
    images:
      imageSource === "none"
        ? []
        : [
            {
              id: "pimg-1",
              url:
                imageSource === "upload"
                  ? customImages[0] || CURATED_AI_IMAGES[0].url
                  : CURATED_AI_IMAGES[0].url,
              alt: topic,
              caption: selectedStyle.tagline,
              fit: "cover",
            },
          ],
    charts: [],
    style: { fontFamily },
    sources: [
      {
        id: "psrc-1",
        title: "Единая JSON-модель движка SlideAI",
        organization: "SlideAI Studio",
        year: "2026",
      },
    ],
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="glow" className="gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Конвейер ALEM Plus (Qwen 3.8 • Text-to-Image • AlemLLM)
              </Badge>
              {isDemoMode ? (
                <Badge
                  variant="outline"
                  className="border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold"
                >
                  Демо • API-ключи не заданы
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-bold"
                >
                  ALEM Plus активен
                </Badge>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Создание новой презентации
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              Задайте тему, аудиторию, язык, объём и визуальный стиль — SlideAI
              проверит структуру через Zod и соберёт презентацию в формате 16:9.
            </p>
          </div>
        </div>

        {/* Quick Topic Inspiration Chips */}
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Быстрые шаблоны сценариев:
          </span>
          <div className="flex flex-wrap gap-2">
            {TOPIC_SUGGESTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setTopic(item.topic);
                  setLanguage(item.lang);
                  setAudience(item.audience);
                  setInstructions(item.instructions);
                  setTopicError("");
                }}
                className="rounded-xl border border-border/70 bg-card/70 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-violet-500/40 transition-all"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <form
          onSubmit={handleGenerate}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left Form Column (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Topic & Instructions */}
            <Card className="border-border/80">
              <CardContent className="p-6 space-y-5">
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-bold">
                    <Wand2 className="h-4 w-4 text-violet-500" />
                    Тема презентации *
                  </label>
                  <Input
                    value={topic}
                    onChange={(e) => {
                      const nextTopic = e.target.value;
                      setTopic(nextTopic);
                      if (topicError) setTopicError("");
                      if (
                        LEGACY_CORPORATE_INSTRUCTIONS.has(instructions.trim()) ||
                        TOPIC_SUGGESTIONS.some(
                          (s) =>
                            s.instructions.trim() === instructions.trim() &&
                            s.topic.trim() !== nextTopic.trim()
                        )
                      ) {
                        setInstructions("");
                      }
                    }}
                    placeholder="Например: Димаш Құдайберген, История Казахстана, Искусственный интеллект..."
                    className="h-11 text-base"
                  />
                  {topicError && (
                    <p className="text-xs text-rose-500 font-medium">
                      {topicError}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="flex items-center justify-between text-sm font-bold">
                    <span>Дополнительные инструкции</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      Тон, ключевые факты, акценты
                    </span>
                  </label>
                  <Textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Укажите ключевые тезисы, цифры, желаемую структуру или тон повествования..."
                    rows={3}
                  />
                </div>

                {/* Target Audience */}
                <div className="space-y-2.5">
                  <label className="flex items-center gap-2 text-sm font-bold">
                    <Users className="h-4 w-4 text-violet-500" />
                    Целевая аудитория
                  </label>
                  <Input
                    value={audience}
                    onChange={(e) => setAudience(e.target.value)}
                    placeholder="Для кого предназначена презентация?"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {AUDIENCE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAudience(preset)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all ${
                          audience === preset
                            ? "bg-violet-600 text-white"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 2. Language, Slide Count (5-20) & Format 16:9 */}
            <Card className="border-border/80">
              <CardContent className="p-6 space-y-6">
                {/* Language selector */}
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold">
                    <Globe2 className="h-4 w-4 text-violet-500" />
                    Язык презентации
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(["kk", "ru", "en"] as PresentationLanguage[]).map(
                      (langKey) => {
                        const info = LANGUAGE_LABELS[langKey];
                        const isSelected = language === langKey;
                        return (
                          <button
                            key={langKey}
                            type="button"
                            onClick={() => setLanguage(langKey)}
                            className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-all ${
                              isSelected
                                ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20"
                                : "border-border/70 bg-background/50 hover:border-violet-500/40"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-xl">{info.flag}</span>
                              <div>
                                <div className="text-sm font-bold">
                                  {info.label}
                                </div>
                                <div className="text-[11px] text-muted-foreground">
                                  {info.native}
                                </div>
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="h-4 w-4 text-violet-500" />
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Slide Count 5 to 20 */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-bold">
                      <Layers className="h-4 w-4 text-violet-500" />
                      Количество слайдов
                    </label>
                    <span className="rounded-xl bg-violet-500/15 border border-violet-500/30 px-3 py-1 text-sm font-extrabold text-violet-600 dark:text-violet-300">
                      {slideCount} слайдов
                    </span>
                  </div>

                  <Slider
                    value={[slideCount]}
                    min={5}
                    max={20}
                    step={1}
                    onValueChange={(vals) => setSlideCount(vals[0])}
                    className="py-2"
                  />

                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Минимум: 5 слайдов (Краткий питч)</span>
                    <span>Оптимально: 8–12</span>
                    <span>Максимум: 20 слайдов (Полный отчёт)</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[5, 7, 8, 10, 12, 15, 20].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setSlideCount(num)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                          slideCount === num
                            ? "bg-violet-600 text-white"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {num} сл.
                      </button>
                    ))}
                  </div>
                </div>

                {/* Aspect Ratio 16:9 */}
                <div className="flex items-center justify-between rounded-2xl border border-violet-500/25 bg-violet-500/5 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-14 items-center justify-center rounded-lg border-2 border-violet-500 bg-violet-500/15 text-xs font-extrabold text-violet-500">
                      16:9
                    </div>
                    <div>
                      <div className="text-sm font-bold flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-violet-500" />
                        Широкоэкранный формат 16:9
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Стандарт современных проекторов, мониторов и PowerPoint
                        (1920×1080 px)
                      </p>
                    </div>
                  </div>
                  <Badge variant="glow">Активен</Badge>
                </div>
              </CardContent>
            </Card>

            {/* 3. Visual Style Selector */}
            <Card className="border-border/80">
              <CardContent className="p-6 space-y-4">
                <label className="flex items-center gap-2 text-sm font-bold">
                  <Palette className="h-4 w-4 text-violet-500" />
                  Стиль оформления
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PRESENTATION_STYLES.map((style) => {
                    const isSelected = style.id === selectedStyle.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => {
                          setStyleId(style.id);
                          setFontFamily(style.defaultFont);
                          setImageStyleMode(
                            getDefaultImageStyleForTheme(style.id)
                          );
                        }}
                        className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                          isSelected
                            ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20"
                            : "border-border/70 bg-background/50 hover:border-violet-500/40"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-2">
                          <div className="flex items-center gap-1.5">
                            {style.previewColors.map((hex, i) => (
                              <span
                                key={i}
                                className="h-4 w-4 rounded-full border border-white/20 shadow-sm"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-muted text-muted-foreground">
                            {style.isDark ? "Dark" : "Light"}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-bold flex items-center justify-between">
                            <span>{style.name}</span>
                            {isSelected && (
                              <Check className="h-4 w-4 text-violet-500" />
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                            {style.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Выбор шрифта */}
                <div className="pt-3 border-t border-border/60 space-y-2">
                  <span className="text-xs font-bold text-muted-foreground">
                    Типографика презентации:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {FONT_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFontFamily(f.id)}
                        style={{ fontFamily: f.cssFamily }}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                          fontFamily === f.id
                            ? "border-violet-500 bg-violet-600 text-white"
                            : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 4. Image Type Selector */}
            <Card className="border-border/80">
              <CardContent className="p-6 space-y-4">
                <label className="flex items-center gap-2 text-sm font-bold">
                  <ImageIcon className="h-4 w-4 text-violet-500" />
                  Тип изображений в презентации
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setImageSource("ai")}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      imageSource === "ai"
                        ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20"
                        : "border-border/70 bg-background/50 hover:border-violet-500/40"
                    }`}
                  >
                    <Sparkles className="h-5 w-5 text-violet-500 mb-2" />
                    <div>
                      <div className="text-sm font-bold">AI-иллюстрации</div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Автоматический подбор визуалов под тему каждого слайда
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImageSource("upload")}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      imageSource === "upload"
                        ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20"
                        : "border-border/70 bg-background/50 hover:border-violet-500/40"
                    }`}
                  >
                    <Upload className="h-5 w-5 text-cyan-500 mb-2" />
                    <div>
                      <div className="text-sm font-bold">
                        Загруженные пользователем
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Использовать ваши фото, скриншоты или ссылки
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImageSource("none")}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      imageSource === "none"
                        ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20"
                        : "border-border/70 bg-background/50 hover:border-violet-500/40"
                    }`}
                  >
                    <EyeOff className="h-5 w-5 text-amber-500 mb-2" />
                    <div>
                      <div className="text-sm font-bold">Без изображений</div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Строгая деловая типографика, метрики и модульные блоки
                      </p>
                    </div>
                  </button>
                </div>

                {/* 6 режимов ALEM Plus Text-to-Image + настройки карточек */}
                {imageSource === "ai" && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                          Режим визуализации ALEM Plus Text-to-Image (16:9)
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Единый визуальный стиль всех слайдов без текста и водяных знаков
                        </p>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          isImageDemoMode
                            ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold"
                            : "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold"
                        }
                      >
                        {isImageDemoMode
                          ? "ImageProvider: Демо"
                          : "ALEM Text-to-Image"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {IMAGE_STYLE_MODES.map((m) => {
                        const isModeActive = imageStyleMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setImageStyleMode(m.id)}
                            className={`rounded-xl border p-3 text-left transition-all ${
                              isModeActive
                                ? "border-violet-500 bg-violet-500/15 ring-2 ring-violet-500/20"
                                : "border-border/70 bg-background/60 hover:border-violet-500/40"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">
                                {m.name}{" "}
                                <span className="font-normal text-muted-foreground">
                                  ({m.labelRu})
                                </span>
                              </span>
                              {isModeActive && (
                                <Check className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[10.5px] text-muted-foreground mt-1 line-clamp-2">
                              {m.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/70 px-3.5 py-2.5">
                      <div className="pr-3">
                        <div className="text-xs font-semibold">
                          Отдельные иллюстрации для слайдов «Три карточки»
                        </div>
                        <div className="text-[10.5px] text-muted-foreground">
                          Генерирует 3 индивидуальных 16:9 визуала под каждую карточку. Диаграммы строятся программно, а для реальных исторических событий предлагается загрузка подлинных архивных снимков.
                        </div>
                      </div>
                      <Switch
                        checked={generateThreeCardImages}
                        onCheckedChange={setGenerateThreeCardImages}
                      />
                    </div>
                  </motion.div>
                )}

                {/* Custom Upload Panel if imageSource === 'upload' */}
                {imageSource === "upload" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="rounded-2xl border border-dashed border-violet-500/40 bg-violet-500/5 p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">
                          Ваши изображения для слайдов
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Загрузите файлы с компьютера или добавьте прямую ссылку
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 transition-colors">
                        <Upload className="h-3.5 w-3.5" />
                        Выбрать файлы
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="flex gap-2">
                      <Input
                        value={customImageUrlInput}
                        onChange={(e) => setCustomImageUrlInput(e.target.value)}
                        placeholder="Или вставьте URL изображения (https://...)"
                        className="h-9 text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddCustomImageUrl}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Добавить
                      </Button>
                    </div>

                    {customImages.length > 0 && (
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                        {customImages.map((img, i) => (
                          <div
                            key={i}
                            className="relative group aspect-video rounded-lg overflow-hidden border border-border"
                          >
                            <img
                              src={img}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setCustomImages((prev) =>
                                  prev.filter((_, idx) => idx !== i)
                                )
                              }
                              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-rose-400 transition-opacity"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Sticky Preview & Submit Column (5 cols) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <Card className="border-border/80 overflow-hidden shadow-xl">
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Живой предпросмотр обложки (16:9)
                  </span>
                  <Badge variant="glow">{selectedStyle.name}</Badge>
                </div>

                {/* Live 16:9 Thumbnail/Preview */}
                <SlideCanvas
                  slide={previewSlide}
                  stylePreset={selectedStyle}
                  fontFamily={fontFamily}
                  imageSource={imageSource}
                  mode="thumbnail"
                  slideNumber={1}
                  totalSlides={slideCount}
                />

                {/* Summary Spec Table */}
                <div className="rounded-xl bg-muted/50 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Режим ИИ:</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      {isDemoMode
                        ? "Демо (API-ключи не заданы)"
                        : "ALEM Plus (Qwen 3.8)"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Язык:</span>
                    <span className="font-semibold">
                      {LANGUAGE_LABELS[language]?.flag}{" "}
                      {LANGUAGE_LABELS[language]?.label}
                      {language === "kk" && !isDemoMode ? " (+ AlemLLM)" : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Объём:</span>
                    <span className="font-semibold">{slideCount} слайдов</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Формат:</span>
                    <span className="font-semibold">16:9 Widescreen</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Иллюстрации:</span>
                    <span className="font-semibold text-right">
                      {imageSource === "ai"
                        ? `${selectedImageModeInfo.name}${
                            isImageDemoMode ? " (Демо)" : " (ALEM T2I)"
                          }`
                        : imageSource === "upload"
                        ? `Загруженные (${customImages.length})`
                        : "Без изображений"}
                    </span>
                  </div>
                </div>

                {/* Optional Error Simulation Toggle for testing Page 3 requirement */}
                <div className="flex items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/5 px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                    <div>
                      <div className="text-xs font-semibold">
                        Демо-режим сбоя при генерации
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Для проверки кнопки «Повторить попытку» на экране генерации
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={simulateError}
                    onCheckedChange={setSimulateError}
                  />
                </div>

                <Button type="submit" size="lg" className="w-full text-base h-12">
                  <Sparkles className="h-5 w-5" />
                  Сгенерировать ({slideCount} слайдов)
                </Button>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
    </div>
  );
}
