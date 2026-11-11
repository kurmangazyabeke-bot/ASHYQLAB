"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wand2,
  Globe,
  FileText,
  ClipboardPaste,
  FlaskConical,
  Sparkles,
  Layers,
  GraduationCap,
  Languages,
  Camera,
  Save,
  ChevronDown,
  FolderKanban,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { usePresentations } from "@/context/presentation-context";
import {
  ImageStyleMode,
  PresentationFontId,
  PresentationLanguage,
} from "@/types/presentation";

type RagSourceMode = "none" | "file" | "paste" | "vsh";
type IllustrationMode = "wikipedia-web" | "ai-3d";

const QUICK_TOPIC_CHIPS: Array<{
  icon: string;
  label: string;
  topic: string;
  lang: PresentationLanguage;
  styleId: string;
  fontFamily: PresentationFontId;
}> = [
  {
    icon: "🎤",
    label: "Димаш Құдайберген",
    topic:
      "Димаш Құдайберген: өмірбаяны, 6 октавалық вокалдық феномені және әлемдік сахнадағы триумфы",
    lang: "kk",
    styleId: "creative",
    fontFamily: "playfair",
  },
  {
    icon: "🚀",
    label: "Kyzylorda Hub",
    topic:
      "Kyzylorda Hub: өңірлік IT-инновациялар орталығы, стартаптар инкубациясы және цифрлық экожүйе",
    lang: "kk",
    styleId: "futuristic",
    fontFamily: "montserrat",
  },
  {
    icon: "⚛️",
    label: "Физика: Ньютон",
    topic:
      "Законы движения Ньютона: инерция, основной закон динамики, действие и противодействие в механике",
    lang: "ru",
    styleId: "educational",
    fontFamily: "manrope",
  },
  {
    icon: "🌿",
    label: "Биология: Клетка",
    topic:
      "Строение эукариотической клетки и митохондрии: органоиды, энергетический обмен и синтез АТФ",
    lang: "ru",
    styleId: "educational",
    fontFamily: "manrope",
  },
  {
    icon: "🤖",
    label: "ИИ и Нейросети",
    topic:
      "Искусственный интеллект и глубокие нейронные сети: архитектура трансформеров, генеративные модели и будущее технологий",
    lang: "ru",
    styleId: "futuristic",
    fontFamily: "montserrat",
  },
  {
    icon: "📜",
    label: "Абай мұрасы",
    topic:
      "Абай Құнанбайұлы: қара сөздері, поэзиясы, пәлсапалық дүниетанымы және қазақ руханиятындағы орны",
    lang: "kk",
    styleId: "creative",
    fontFamily: "playfair",
  },
];

const VSH_LAB_PRESETS = [
  {
    title: "Лабораторная №1: Закон Ома для участка цепи",
    topic:
      "Лабораторная работа: Исследование зависимости силы тока от напряжения и сопротивления (Закон Ома)",
    context:
      "Включить цель лабораторной работы, приборы и материалы (амперметр, вольтметр, реостат, источник тока), ход измерений, формулу I = U / R, таблицу погрешностей и выводы.",
  },
  {
    title: "Зертханалық №2: Фотосинтез процесі және хлорофилл",
    topic:
      "Зертханалық жұмыс: Өсімдік жапырағындағы фотосинтез процесі мен крахмалдың түзілуін зерттеу",
    context:
      "Зертханалық жұмыстың мақсаты, құрал-жабдықтар, тәжірибе кезеңдері, жарық пен хлорофиллдің рөлі және қорытынды тұжырымдарды қамту.",
  },
  {
    title: "Лабораторная №3: Кислотно-щелочное титрование (pH)",
    topic:
      "Лабораторная работа по химии: Определение водородного показателя pH растворов с помощью индикаторов",
    context:
      "Описать шкалу pH, реакцию нейтрализации, изменение окраски лакмуса, фенолфталеина и метилоранжа, технику безопасности и результаты опыта.",
  },
];

/**
 * Автоматически определяет язык презентации по тексту темы (Қазақша / Русский / English).
 */
function detectLanguageFromTopic(text: string): PresentationLanguage {
  const clean = (text || "").trim();
  if (!clean) return "kk";

  // Казахские специфические буквы или характерные слова
  if (
    /[ӘәІіҢңҒғҮүҰұҚқӨөҺһ]/.test(clean) ||
    /\b(димаш|дмаш|абай|қазақ|мектеп|сабақ|білім|тарихы|мұрасы|туралы|және|мен)\b/i.test(
      clean
    )
  ) {
    return "kk";
  }

  // Кириллица без казахских букв -> русский
  if (/[А-Яа-яЁё]/.test(clean)) {
    return "ru";
  }

  // Латиница -> если Kyzylorda Hub или казахские транслитерации, оставляем русский/казахский или английский
  if (/\b(kyzylorda|astana|almaty|qazaq|dimash|abai)\b/i.test(clean)) {
    return "kk";
  }

  return "en";
}

/**
 * Автоматический подбор дизайн-темы и шрифта под характер темы
 */
function pickDesignForTopic(
  topic: string,
  illustrationMode: IllustrationMode
): {
  styleId: string;
  fontFamily: PresentationFontId;
  imageStyleMode: ImageStyleMode;
} {
  const lower = topic.toLowerCase();

  if (
    /димаш|дмаш|абай|музык|өнер|әдебиет|мәдениет|поэзия|искусств|истори|тарих/.test(
      lower
    )
  ) {
    return {
      styleId: "creative",
      fontFamily: "playfair",
      imageStyleMode:
        illustrationMode === "ai-3d" ? "3d" : "photorealistic",
    };
  }

  if (
    /физик|биолог|хими|клетк|ньютон|закон|урок|сабақ|мектеп|лаборатор|ғылым|наук/.test(
      lower
    )
  ) {
    return {
      styleId: "educational",
      fontFamily: "manrope",
      imageStyleMode:
        illustrationMode === "ai-3d" ? "3d" : "photorealistic",
    };
  }

  if (/ии\b|нейросет|ai\b|hub|стартап|космос|марс|цифр|робот|it\b/.test(lower)) {
    return {
      styleId: "futuristic",
      fontFamily: "montserrat",
      imageStyleMode:
        illustrationMode === "ai-3d" ? "3d" : "photorealistic",
    };
  }

  return {
    styleId: "minimal",
    fontFamily: "inter",
    imageStyleMode:
      illustrationMode === "ai-3d" ? "3d" : "photorealistic",
  };
}

export default function HomePage() {
  const router = useRouter();
  const { presentations, setPendingConfig } = usePresentations();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [ragMode, setRagMode] = useState<RagSourceMode>("none");
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [ragSourceText, setRagSourceText] = useState<string>("");

  const [topic, setTopic] = useState(() =>
    typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("topic") || ""
  );
  const [topicError, setTopicError] = useState<string>("");

  const [slideCount, setSlideCount] = useState<number>(7);
  const [targetLevel, setTargetLevel] = useState<string>(
    "Мектеп (7–11 сынып)"
  );
  const [langChoice, setLangChoice] = useState<"auto" | PresentationLanguage>(
    "auto"
  );
  const [illustrationMode, setIllustrationMode] =
    useState<IllustrationMode>("wikipedia-web");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setRagMode("file");
    try {
      const text = await file.text();
      const cleanSnippet = text
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 750);
      setRagSourceText(cleanSnippet);
      if (!topic.trim()) {
        setTopic(file.name.replace(/\.[^.]+$/, ""));
      }
    } catch {
      setRagSourceText(`Материал из документа: ${file.name}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      setTopicError("Пожалуйста, введите тему презентации или выберите быстрый чип ниже");
      return;
    }
    setTopicError("");

    const resolvedLang: PresentationLanguage =
      langChoice === "auto" ? detectLanguageFromTopic(cleanTopic) : langChoice;

    const autoDesign = pickDesignForTopic(cleanTopic, illustrationMode);

    const ragInstruction =
      ragMode !== "none" && ragSourceText.trim()
        ? `Опираться строго на предоставленный источник/контекст: ${ragSourceText
            .trim()
            .slice(0, 750)}`
        : "";

    setPendingConfig({
      topic: cleanTopic,
      instructions: ragInstruction,
      audience: targetLevel,
      language: resolvedLang,
      slideCount,
      styleId: autoDesign.styleId,
      fontFamily: autoDesign.fontFamily,
      aspectRatio: "16:9",
      imageSource: "ai",
      imageStyleMode: autoDesign.imageStyleMode,
      generateThreeCardImages: false,
      customImages: [],
      simulateError: false,
    });

    router.push("/generate");
  };

  const ragStatusBadgeText =
    ragMode === "file" && uploadedFileName
      ? `Файл: ${uploadedFileName.slice(0, 24)}`
      : ragMode === "paste" && ragSourceText.trim()
      ? `Текст (${ragSourceText.trim().length} симв.)`
      : ragMode === "vsh"
      ? "Лабораторная VSH активна"
      : "Без файла (Общий ИИ)";

  return (
    <div className="min-h-[calc(100vh-76px)] flex flex-col justify-between pb-16">
      {/* MAIN ASHYQLAB HERO + CARD */}
      <section className="pt-6 sm:pt-9 px-4 sm:px-6">
        <div className="mx-auto max-w-[760px]">
          {/* Top Pill Badge */}
          <div className="flex justify-center mb-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900 px-4 py-1.5 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
              <Wand2 className="h-3.5 w-3.5 text-[#E11D48]" />
              <span>
                NotebookLM RAG API • AshyqLab AI Engine • Multi-Page Export
              </span>
            </div>
          </div>

          {/* Main H1 Title */}
          <h1 className="text-center text-3xl sm:text-5xl font-black tracking-tight text-[#0F172A] dark:text-white leading-[1.12] mb-3.5">
            Создайте презентацию
            <br />
            за 15 секунд
          </h1>

          {/* Subtitle */}
          <p className="text-center text-xs sm:text-[15px] text-slate-500 dark:text-slate-400 max-w-lg mx-auto leading-relaxed mb-8">
            Введите тему или загрузите методичку/лабораторную работу — ИИ
            <br className="hidden sm:inline" /> сгенерирует слайды строго по
            вашему источнику
          </p>

          {/* Main Centered Generator White Card */}
          <form
            onSubmit={handleSubmit}
            className="rounded-[28px] border border-slate-200/85 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-[0_22px_60px_-15px_rgba(15,23,42,0.07)] space-y-6"
          >
            {/* 1. База знаний и контекст (NotebookLM RAG) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100">
                  <Save className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
                  <span>База знаний и контекст (NotebookLM RAG):</span>
                </div>
                <span className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800 px-3 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {ragStatusBadgeText}
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.csv,.json,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRagMode("none");
                    setRagSourceText("");
                    setUploadedFileName("");
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                    ragMode === "none"
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Без источника</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    ragMode === "file"
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 text-slate-500" />
                  <span>Загрузить PDF / TXT</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRagMode((prev) => (prev === "paste" ? "none" : "paste"))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    ragMode === "paste"
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <ClipboardPaste className="h-3.5 w-3.5 text-slate-500" />
                  <span>Вставить текст</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRagMode((prev) => (prev === "vsh" ? "none" : "vsh"))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                    ragMode === "vsh"
                      ? "bg-[#0F172A] text-white shadow-xs"
                      : "border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <FlaskConical className="h-3.5 w-3.5 text-slate-500" />
                  <span>Лабораторные VSH</span>
                </button>
              </div>

              {/* Optional expandable RAG input when "Вставить текст" or "Лабораторные VSH" is active */}
              {ragMode === "paste" && (
                <div className="pt-1">
                  <textarea
                    value={ragSourceText}
                    onChange={(e) => setRagSourceText(e.target.value)}
                    rows={3}
                    placeholder="Вставьте сюда текст конспекта, методички или статьи — ИИ создаст презентацию строго по вашим фактам..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-3 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-slate-300"
                  />
                </div>
              )}

              {ragMode === "vsh" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {VSH_LAB_PRESETS.map((lab) => (
                    <button
                      key={lab.title}
                      type="button"
                      onClick={() => {
                        setTopic(lab.topic);
                        setRagSourceText(lab.context);
                        setTopicError("");
                      }}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800 p-2.5 text-left text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-300 hover:bg-rose-50/40 transition-all"
                    >
                      {lab.title}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800" />

            {/* 2. Тема презентации или урока */}
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="ashyqlab-topic-input"
                  className="flex items-center gap-2 text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100"
                >
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 text-white text-[9px]">
                    ✦
                  </span>
                  <span>Тема презентации или урока:</span>
                </label>

                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200/70 dark:border-rose-800/60 px-3 py-0.5 text-[11px] font-semibold text-[#E11D48] dark:text-rose-300">
                  <Sparkles className="h-3 w-3" />
                  <span>Автоматический подбор дизайна и структуры</span>
                </span>
              </div>

              <textarea
                id="ashyqlab-topic-input"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  if (topicError) setTopicError("");
                }}
                rows={3}
                placeholder="Например: «Законы движения Ньютона», «Строение клетки и митохондрии», «Искусственный интеллект и будущее медицины», «Абай Құнанбаев: қара сөздері мен мұрасы», «Колонизация Марса»..."
                className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 p-4 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:border-slate-300 focus:ring-2 focus:ring-rose-500/10 outline-none transition-all resize-none leading-relaxed"
              />

              {topicError && (
                <p className="text-xs font-semibold text-rose-600">
                  {topicError}
                </p>
              )}

              {/* Quick Topic Chips (2 centered rows matching screenshot) */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
                {QUICK_TOPIC_CHIPS.map((chip) => {
                  const isSelected =
                    topic.trim().toLowerCase() ===
                      chip.topic.trim().toLowerCase() ||
                    topic.trim().toLowerCase() ===
                      chip.label.trim().toLowerCase();
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        setTopic(chip.label);
                        if (topicError) setTopicError("");
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        isSelected
                          ? "border-rose-300 bg-rose-50 text-rose-700 shadow-2xs"
                          : "border-slate-200/90 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 hover:border-slate-300"
                      }`}
                    >
                      <span>{chip.icon}</span>
                      <span>{chip.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Three Dropdown Selectors in Light Slate Container */}
            <div className="rounded-2xl border border-slate-200/75 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Слайдтар саны */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <Layers className="h-3.5 w-3.5 text-slate-500" />
                  <span>Слайдтар саны:</span>
                </label>
                <div className="relative">
                  <select
                    value={slideCount}
                    onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="w-full appearance-none rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 pr-8 text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs outline-none focus:border-slate-400"
                  >
                    <option value={5}>5 слайд (Қысқаша шолу)</option>
                    <option value={7}>7 слайд (Оңтайлы сабақ)</option>
                    <option value={8}>8 слайд (Толық сабақ)</option>
                    <option value={10}>10 слайд (Тереңдетілген)</option>
                    <option value={12}>12 слайд (Кешенді жоба)</option>
                    <option value={15}>15 слайд (Үлкен баяндама)</option>
                    <option value={20}>20 слайд (Максимум)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                </div>
              </div>

              {/* Мақсатты деңгей */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <GraduationCap className="h-3.5 w-3.5 text-slate-500" />
                  <span>Мақсатты деңгей:</span>
                </label>
                <div className="relative">
                  <select
                    value={targetLevel}
                    onChange={(e) => setTargetLevel(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 pr-8 text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs outline-none focus:border-slate-400"
                  >
                    <option value="Мектеп (7–11 сынып)">
                      Мектеп (7–11 сынып)
                    </option>
                    <option value="Бастауыш мектеп (1–6 сынып)">
                      Бастауыш мектеп (1–6 сынып)
                    </option>
                    <option value="Колледж және ЖОО (Студенттер)">
                      Колледж және ЖОО (Студенттер)
                    </option>
                    <option value="Кең аудитория (Жалпы)">
                      Кең аудитория (Жалпы)
                    </option>
                    <option value="Бизнес және Стартап">
                      Бизнес және Стартап
                    </option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                </div>
              </div>

              {/* Тілі */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <Languages className="h-3.5 w-3.5 text-slate-500" />
                  <span>Тілі:</span>
                </label>
                <div className="relative">
                  <select
                    value={langChoice}
                    onChange={(e) =>
                      setLangChoice(
                        e.target.value as "auto" | PresentationLanguage
                      )
                    }
                    className="w-full appearance-none rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 pr-8 text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs outline-none focus:border-slate-400"
                  >
                    <option value="auto">✨ Авто (Тақырып бойынша)</option>
                    <option value="kk">🇰🇿 Қазақ тілі (ҚАЗ)</option>
                    <option value="ru">🇷🇺 Русский язык (RU)</option>
                    <option value="en">🇬🇧 English (EN)</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                </div>
              </div>
            </div>

            {/* 4. Источник иллюстраций */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100">
                <Camera className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
                <span>Источник иллюстраций:</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIllustrationMode("wikipedia-web")}
                  className={`flex items-center justify-center gap-2 rounded-2xl border py-3.5 px-4 text-xs sm:text-[13px] font-bold transition-all ${
                    illustrationMode === "wikipedia-web"
                      ? "border-[#0F172A] bg-[#0F172A] text-white shadow-md"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Globe className="h-4 w-4 text-sky-400" />
                  <span>🌎 Реальные фото (Wikipedia / Web)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIllustrationMode("ai-3d")}
                  className={`flex items-center justify-center gap-2 rounded-2xl border py-3.5 px-4 text-xs sm:text-[13px] font-bold transition-all ${
                    illustrationMode === "ai-3d"
                      ? "border-[#0F172A] bg-[#0F172A] text-white shadow-md"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Wand2 className="h-4 w-4 text-rose-500" />
                  <span>🎨 ИИ 3D-генерация</span>
                </button>
              </div>
            </div>

            {/* 5. Primary Gradient Submit Button */}
            <button
              type="submit"
              className="w-full h-14 rounded-2xl text-white font-extrabold text-sm sm:text-[15px] shadow-lg flex items-center justify-center gap-2.5 transition-all hover:opacity-95 active:scale-[0.995] cursor-pointer"
              style={{
                background:
                  "linear-gradient(90deg, #0B132B 0%, #161F3B 42%, #7F1235 78%, #BE123C 100%)",
              }}
            >
              <Wand2 className="h-4 w-4" />
              <span>Сгенерировать WOW-презентацию</span>
            </button>
          </form>

          {/* Compact Recent Presentations Strip below the card */}
          {presentations.length > 0 && (
            <div className="mt-10 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 p-4 shadow-xs backdrop-blur-md">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Ваши недавние презентации ({presentations.length}):</span>
                </div>
                <Link
                  href="/library"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#E11D48] hover:underline"
                >
                  <FolderKanban className="h-3.5 w-3.5" />
                  <span>Менің кабинетім</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {presentations.slice(0, 4).map((pres) => (
                  <Link
                    key={pres.id}
                    href={`/editor/${pres.id}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 px-3.5 py-2.5 hover:border-rose-300 hover:bg-white transition-all"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-[#E11D48]">
                        {pres.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {pres.slides.length} слайд • {pres.language.toUpperCase()}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#E11D48] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
