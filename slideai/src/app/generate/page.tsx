"use client";

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  SlidersHorizontal,
  BrainCircuit,
  LayoutGrid,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Database,
  Palette,
  PartyPopper,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  usePresentations,
  LiveGenerationStageUpdate,
} from "@/context/presentation-context";
import { Presentation } from "@/types/presentation";
import { getImageStyleConfig, getStyleById } from "@/lib/styles";
import { LANGUAGE_LABELS } from "@/lib/utils";

interface RealStageDefinition {
  step: number;
  status: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function GeneratePage() {
  const router = useRouter();
  const { pendingConfig, createPresentationFromConfig, aiStatus } =
    usePresentations();

  const config = useMemo(
    () =>
      pendingConfig || {
        topic: "Искусственный интеллект в современном бизнесе",
        instructions: "",
        audience: "Широкая аудитория",
        language: "ru" as const,
        slideCount: 8,
        styleId: "futuristic",
        fontFamily: "montserrat" as const,
        aspectRatio: "16:9" as const,
        imageSource: "ai" as const,
        generateThreeCardImages: false,
        simulateError: false,
      },
    [pendingConfig]
  );

  const stylePreset = getStyleById(config.styleId);
  const langInfo = LANGUAGE_LABELS[config.language] || LANGUAGE_LABELS.ru;
  const isDemoMode = aiStatus.mode === "demo";
  const isImageDemoMode = (aiStatus.imageProvider?.mode || "demo") === "demo";
  const imageModeLabel = getImageStyleConfig(config.imageStyleMode).name;

  // Реальные статусы выполнения конвейера ALEM Plus (без фиктивных процентов)
  const stages: RealStageDefinition[] = useMemo(
    () => [
      {
        step: 1,
        status: "Анализируем тему.",
        description: `Проверка входных параметров, контекста темы и профиля аудитории «${config.audience}»`,
        icon: BrainCircuit,
      },
      {
        step: 2,
        status: "Создаём структуру.",
        description: `Проектирование драматургии и разнообразных макетов для ${config.slideCount} слайдов формата 16:9`,
        icon: LayoutGrid,
      },
      {
        step: 3,
        status: "Генерируем содержание.",
        description: isDemoMode
          ? "Формирование заголовков, тезисов, заметок спикера и промптов сцен (режим «Демо»)"
          : "Генерация заголовков, развёрнутых пунктов, заметок спикера и промптов сцен через Qwen 3.8",
        icon: FileText,
      },
      {
        step: 4,
        status: "Проверяем язык.",
        description:
          config.language === "kk"
            ? isDemoMode
              ? "Проверка казахского текста и строгая валидация структуры JSON (режим «Демо»)"
              : "Проверка грамматики, терминологии и естественности казахского языка через AlemLLM + Zod"
            : "Лингвистический контроль и строгая валидация структуры JSON через схему Zod",
        icon: ShieldCheck,
      },
      {
        step: 5,
        status: "Создаём изображения.",
        description:
          config.imageSource === "none"
            ? "Подготовка чистых типографических макетов и программных диаграмм"
            : config.imageSource === "upload"
              ? "Привязка и сохранение загруженных пользователем изображений"
              : isImageDemoMode
                ? `Генерация студийных демо-визуалов 16:9 (${imageModeLabel})`
                : `Генерация уникальных тематических изображений 16:9 через ALEM Plus Text-to-Image (${imageModeLabel})`,
        icon: ImageIcon,
      },
      {
        step: 6,
        status: "Оформляем слайды.",
        description: `Применение дизайн-темы «${stylePreset.name}», типографики и единой координатной сетки 16:9`,
        icon: Palette,
      },
      {
        step: 7,
        status: "Сохраняем результат.",
        description:
          "Сохраняем презентацию и изображения в вашем аккаунте",
        icon: Database,
      },
      {
        step: 8,
        status: "Презентация готова.",
        description: "Все этапы завершены — переходим в интерактивный редактор презентации",
        icon: PartyPopper,
      },
    ],
    [
      config.audience,
      config.imageSource,
      config.language,
      config.slideCount,
      imageModeLabel,
      isDemoMode,
      isImageDemoMode,
      stylePreset.name,
    ]
  );

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [stageDetailMap, setStageDetailMap] = useState<Record<number, string>>(
    {}
  );
  const [statusLogs, setStatusLogs] = useState<string[]>([
    "1. Анализируем тему.",
  ]);
  const [hasError, setHasError] = useState(false);
  const [errorReason, setErrorReason] = useState("");
  const [shouldSimulateFail, setShouldSimulateFail] = useState<boolean>(
    Boolean(config.simulateError)
  );
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [generatedIsDemo, setGeneratedIsDemo] = useState<boolean>(isDemoMode);
  const [runAttempt, setRunAttempt] = useState(0);

  const manualCancelRef = useRef(false);
  const stageListenerRef = useRef<
    ((stageEvent: LiveGenerationStageUpdate) => void) | null
  >(null);
  const inFlightAttemptRef = useRef<{
    attempt: number;
    promise: Promise<Presentation>;
  } | null>(null);
  const runtimeRef = useRef({
    config,
    shouldSimulateFail,
    isDemoMode,
    createPresentationFromConfig,
    router,
  });
  runtimeRef.current = {
    config,
    shouldSimulateFail,
    isDemoMode,
    createPresentationFromConfig,
    router,
  };

  const addLog = useCallback((msg: string) => {
    setStatusLogs((prev) => {
      if (prev[prev.length - 1] === msg) return prev;
      return [...prev.slice(-9), msg];
    });
  }, []);

  useEffect(() => {
    let disposed = false;
    let redirectTimer: ReturnType<typeof setTimeout> | null = null;
    manualCancelRef.current = false;

    const current = runtimeRef.current;

    stageListenerRef.current = (stageEvent) => {
      if (disposed || manualCancelRef.current) return;
      setCurrentStep((prev) => Math.max(prev, stageEvent.step));
      if (stageEvent.detail) {
        setStageDetailMap((prev) => ({
          ...prev,
          [stageEvent.step]: stageEvent.detail!,
        }));
      }
      addLog(
        `${stageEvent.step}. ${stageEvent.status}${
          stageEvent.detail ? ` (${stageEvent.detail})` : ""
        }`
      );
    };

    if (
      !inFlightAttemptRef.current ||
      inFlightAttemptRef.current.attempt !== runAttempt
    ) {
      setCurrentStep(1);
      setStageDetailMap({});

      if (current.isDemoMode) {
        addLog("Режим «Демо»: API-ключи ALEM Plus не заданы.");
      } else {
        addLog(
          "Серверный конвейер ALEM Plus подключён (Qwen 3.8 • Text-to-Image • AlemLLM)."
        );
      }

      const promise = current.createPresentationFromConfig(
        {
          ...current.config,
          simulateError: current.shouldSimulateFail,
        },
        (stageEvent) => {
          stageListenerRef.current?.(stageEvent);
        }
      );

      inFlightAttemptRef.current = {
        attempt: runAttempt,
        promise,
      };
    }

    inFlightAttemptRef.current.promise
      .then((created) => {
        if (disposed || manualCancelRef.current) return;
        setGeneratedIsDemo(
          Boolean(created.isDemo) ||
            created.generationMeta?.imageMode === "demo"
        );
        setCurrentStep(8);
        setGeneratedId(created.id);

        redirectTimer = setTimeout(() => {
          if (!disposed && !manualCancelRef.current) {
            runtimeRef.current.router.push(`/editor/${created.id}`);
          }
        }, 650);
      })
      .catch((err: unknown) => {
        if (disposed || manualCancelRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : "Сбой при обращении к конвейеру генерации презентаций.";
        setHasError(true);
        setErrorReason(message);
        addLog(`Ошибка: ${message}`);
      });

    return () => {
      disposed = true;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [runAttempt, addLog]);

  const handleRetry = () => {
    manualCancelRef.current = false;
    runtimeRef.current.shouldSimulateFail = false;
    setShouldSimulateFail(false);
    setHasError(false);
    setErrorReason("");
    setGeneratedId(null);
    setCurrentStep(1);
    addLog("Повторный запуск конвейера генерации ALEM Plus...");
    setRunAttempt((prev) => prev + 1);
  };

  const handleTriggerDemoError = () => {
    if (generatedId) return;
    manualCancelRef.current = true;
    setHasError(true);
    setErrorReason(
      "Тестовая остановка конвейера генерации (проверка обработки ошибок и повторного запуска)."
    );
    addLog("Вызвана тестовая остановка. Нажмите «Повторить попытку».");
  };

  const activeStageObj =
    stages.find((s) => s.step === currentStep) || stages[0];
  const isFinished = Boolean(generatedId) && currentStep === 8 && !hasError;

  return (
    <div className="container mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant="glow" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              ALEM Plus (Qwen 3.8 • Text-to-Image • AlemLLM)
            </Badge>

            {(isDemoMode || generatedIsDemo) && (
              <Badge
                variant="outline"
                className="border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold"
              >
                Демо • Без внешних API-ключей
              </Badge>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            {hasError
              ? "Генерация приостановлена"
              : isFinished
                ? "Презентация готова."
                : activeStageObj.status}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
            Тема:{" "}
            <span className="font-semibold text-foreground">
              «{config.topic}»
            </span>
          </p>
        </div>

        {/* Main Real-Status Card */}
        <Card className="border-border/80 shadow-2xl overflow-hidden">
          <CardContent className="p-6 sm:p-8 space-y-7">
            {/* Real Execution Stage Header (No Fake Percentages) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {hasError ? (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                  ) : isFinished ? (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-500">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-bold flex items-center gap-2">
                      <span>
                        {hasError
                          ? "Требуется повторная попытка"
                          : activeStageObj.status}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {langInfo.flag} {langInfo.label} • {config.slideCount}{" "}
                      слайдов • Стиль: {stylePreset.name} • 16:9 •{" "}
                      {isDemoMode ? "Режим «Демо»" : "ALEM Plus"}
                    </div>
                  </div>
                </div>

                <Badge variant="secondary" className="font-bold shrink-0">
                  Этап {currentStep} из {stages.length}
                </Badge>
              </div>

              {/* 8 Discrete Real Stage Segments */}
              <div className="grid grid-cols-8 gap-1.5 pt-1">
                {stages.map((s) => {
                  const completed =
                    (isFinished && s.step <= 8) || s.step < currentStep;
                  const active = !isFinished && s.step === currentStep;
                  return (
                    <div
                      key={s.step}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        hasError && active
                          ? "bg-rose-500"
                          : completed
                            ? "bg-emerald-500"
                            : active
                              ? "bg-violet-500 animate-pulse"
                              : "bg-secondary"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Error Alert Box with Retry Button */}
            <AnimatePresence>
              {hasError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 space-y-4"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-rose-600 dark:text-rose-300">
                        Ошибка при выполнении этапа генерации
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {errorReason}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      onClick={handleRetry}
                      size="sm"
                      className="gap-1.5"
                    >
                      <RotateCcw className="h-4 w-4" />
                      Повторить попытку
                    </Button>
                    <Link href="/create">
                      <Button variant="outline" size="sm" className="gap-1.5">
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Изменить параметры
                      </Button>
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 8 Real Execution Statuses List */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Реальные статусы выполнения конвейера
              </div>
              <div className="space-y-2">
                {stages.map((stage) => {
                  const Icon = stage.icon;
                  const isCompleted =
                    !hasError &&
                    (isFinished || stage.step < currentStep);
                  const isCurrent =
                    !isFinished && stage.step === currentStep;
                  const isErrorStage = hasError && stage.step === currentStep;
                  const liveDetail = stageDetailMap[stage.step];

                  return (
                    <div
                      key={stage.step}
                      className={`flex items-start gap-3.5 rounded-2xl border p-3.5 transition-all ${
                        isErrorStage
                          ? "border-rose-500/40 bg-rose-500/5"
                          : isCurrent
                            ? "border-violet-500/50 bg-violet-500/10 shadow-sm"
                            : isCompleted
                              ? "border-emerald-500/25 bg-emerald-500/5"
                              : "border-border/60 bg-muted/20 opacity-60"
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isErrorStage
                            ? "bg-rose-500/20 text-rose-500"
                            : isCompleted
                              ? "bg-emerald-500/20 text-emerald-500"
                              : isCurrent
                                ? "bg-violet-600 text-white"
                                : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {isErrorStage ? (
                          <AlertTriangle className="h-4 w-4" />
                        ) : isCompleted ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : isCurrent ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold">
                            {stage.step}. {stage.status}
                          </span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider shrink-0">
                            {isErrorStage ? (
                              <span className="text-rose-500">Сбой</span>
                            ) : isCompleted ? (
                              <span className="text-emerald-500">Выполнено</span>
                            ) : isCurrent ? (
                              <span className="text-violet-500">
                                {liveDetail || "Выполняется"}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">
                                Ожидание
                              </span>
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {stage.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Status Messages Console */}
            <div className="rounded-2xl border border-border/80 bg-slate-950 text-slate-200 p-4 space-y-2 font-mono text-xs">
              <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2">
                <span>Журнал состояния AI Provider Layer (без секретов)</span>
                <span className="text-violet-400">
                  {hasError
                    ? "STATUS: ERROR"
                    : isDemoMode
                      ? "MODE: DEMO"
                      : "MODE: ALEM PLUS"}
                </span>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {statusLogs.map((log, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span className="text-violet-400 select-none">›</span>
                    <span
                      className={
                        i === statusLogs.length - 1
                          ? "text-white font-semibold"
                          : "text-slate-400"
                      }
                    >
                      {log}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
              {!hasError && !generatedId ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTriggerDemoError}
                  className="text-xs"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  Симулировать ошибку (тест повтора)
                </Button>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                <Link href="/create">
                  <Button variant="ghost" size="sm">
                    Назад к параметрам
                  </Button>
                </Link>
                {generatedId && (
                  <Link href={`/editor/${generatedId}`}>
                    <Button size="sm">
                      Открыть в редакторе
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
