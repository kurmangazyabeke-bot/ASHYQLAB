"use client";

import { slideFetch } from "../../../../integration/client";
import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Trash2,
  Copy,
  ArrowUp,
  ArrowDown,
  Play,
  Download,
  Palette,
  LayoutTemplate,
  Image as ImageIcon,
  FileText,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Upload,
  FolderKanban,
  FileSpreadsheet,
  Printer,
  FileJson,
  Loader2,
  EyeOff,
  Type,
  BarChart3,
  BookOpen,
  Save,
  RotateCcw,
  Database,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Landmark,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SlideCanvas } from "@/components/slide-canvas";
import { usePresentations } from "@/context/presentation-context";
import {
  PRESENTATION_STYLES,
  IMAGE_STYLE_MODES,
  CURATED_AI_IMAGES,
  FONT_OPTIONS,
  BACKGROUND_PRESETS,
  getDefaultImageStyleForTheme,
  getStyleById,
} from "@/lib/styles";
import {
  LAYOUT_LABELS,
  LANGUAGE_LABELS,
  compressImageFile,
} from "@/lib/utils";
import {
  createSlideByLayout,
  resolveSlideAppearance,
} from "@/lib/presentation-engine";
import {
  ImageSourceType,
  ImageStyleMode,
  PresentationFontId,
  Slide,
  SlideChartType,
  SlideImage,
  SlideLayoutType,
} from "@/types/presentation";
import {
  exportPresentationToJson,
  exportPresentationToPdf,
  exportPresentationToPptx,
} from "@/lib/export-pptx";
import { buildSafePresentationFilename } from "@/lib/export-filename";

const ACCENT_SWATCHES = [
  "#38BDF8",
  "#8B5CF6",
  "#2563EB",
  "#059669",
  "#E11D48",
  "#F59E0B",
  "#14B8A6",
  "#EC4899",
];

const TEXT_COLOR_SWATCHES = [
  { hex: "#FFFFFF", label: "Чистый белый" },
  { hex: "#F8FAFC", label: "Светлый платиновый" },
  { hex: "#FEF3C7", label: "Тёплый кремовый" },
  { hex: "#0F172A", label: "Глубокий графит" },
  { hex: "#0B1F3A", label: "Деловой тёмно-синий" },
  { hex: "#1C1917", label: "Тёмный эспрессо" },
];

export default function PresentationEditorPage() {
  const params = useParams();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const {
    presentations,
    dbSyncStatus,
    aiStatus,
    getPresentationById,
    updatePresentation,
    savePresentationNow,
  } = usePresentations();

  const presentation =
    getPresentationById(rawId || "") || presentations[0];

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [rightTab, setRightTab] = useState<
    "layout" | "style" | "content" | "media"
  >("layout");
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isAddSlideModalOpen, setIsAddSlideModalOpen] = useState(false);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [exportActiveFormat, setExportActiveFormat] = useState<
    "pptx" | "pdf" | null
  >(null);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStageLabel, setExportStageLabel] = useState<string>("");
  const [exportError, setExportError] = useState<{
    format: "pptx" | "pdf";
    message: string;
  } | null>(null);
  const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  // Состояние генерации и управления тематическими изображениями ALEM Plus Text-to-Image
  const [activeImageSlotIndex, setActiveImageSlotIndex] = useState<number>(0);
  const [isGeneratingSlideImage, setIsGeneratingSlideImage] = useState(false);
  const [imageGenProgressMsg, setImageGenProgressMsg] = useState("");
  const [imageGenError, setImageGenError] = useState<string | null>(null);
  const [isRegeneratingSlide, setIsRegeneratingSlide] = useState(false);
  const [slideRegenError, setSlideRegenError] = useState<string | null>(null);
  const [imageRateLimitInfo, setImageRateLimitInfo] = useState<{
    usedInLastMinute: number;
    limitPerMinute: number;
    remainingInMinute: number;
  } | null>(null);

  useEffect(() => {
    setActiveImageSlotIndex(0);
    setImageGenError(null);
    setSlideRegenError(null);
  }, [activeSlideIndex]);

  useEffect(() => {
    slideFetch("/api/ai/images/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.rateLimit) {
          setImageRateLimitInfo(data.rateLimit);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (presentation && activeSlideIndex >= presentation.slides.length) {
      setActiveSlideIndex(Math.max(0, presentation.slides.length - 1));
    }
  }, [presentation, activeSlideIndex]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isPreviewOpen || !presentation) return;
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setActiveSlideIndex((prev) =>
          prev < presentation.slides.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setActiveSlideIndex((prev) => (prev > 0 ? prev - 1 : prev));
      } else if (e.key === "Escape") {
        setIsPreviewOpen(false);
      }
    },
    [isPreviewOpen, presentation]
  );

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!presentation) {
    return (
      <div className="container mx-auto p-12 text-center space-y-4">
        <p className="text-muted-foreground">Презентация не найдена.</p>
        <Link href="/library">
          <Button>Вернуться в библиотеку</Button>
        </Link>
      </div>
    );
  }

  const currentStyle = getStyleById(presentation.styleId);
  const slides = presentation.slides;
  const currentSlide = slides[activeSlideIndex] || slides[0];
  const langInfo = LANGUAGE_LABELS[presentation.language] || LANGUAGE_LABELS.ru;
  const appearance = resolveSlideAppearance(currentSlide, presentation);

  const handleUpdateCurrentSlide = (slideUpdates: Partial<Slide>) => {
    const updatedSlides = slides.map((s, idx) =>
      idx === activeSlideIndex ? { ...s, ...slideUpdates } : s
    );
    updatePresentation(presentation.id, { slides: updatedSlides });
  };

  const handleUpdateSlideStyle = (
    stylePatch: Partial<Slide["style"]>
  ) => {
    handleUpdateCurrentSlide({
      style: {
        ...currentSlide.style,
        ...stylePatch,
      },
    });
  };

  const handleResetSlideStyle = () => {
    handleUpdateCurrentSlide({ style: {} });
  };

  const handleApplyStyleToAllSlides = () => {
    const sharedStyle = { ...currentSlide.style };
    const updatedSlides = slides.map((s) => ({
      ...s,
      style: { ...sharedStyle },
    }));
    updatePresentation(presentation.id, { slides: updatedSlides });
  };

  const handleSwitchLayout = (newLayout: SlideLayoutType) => {
    const patch: Partial<Slide> = { layout: newLayout };

    // При переключении на диаграмму создаём диаграмму программно (без растрового изображения)
    if (newLayout === "chart-stats") {
      patch.images = [];
      patch.imageStatus = "skipped-chart";
      if (!currentSlide.charts || currentSlide.charts.length === 0) {
        patch.charts = [
          {
            id: `chart-${Date.now()}`,
            type: "bar",
            title: "Динамика ключевых показателей (%)",
            unit: "%",
            data: [
              { label: "Q1", value: 42 },
              { label: "Q2", value: 64 },
              { label: "Q3", value: 81 },
              { label: "Q4", value: 96 },
            ],
            stats: [
              { label: "Эффективность", value: "+155%", trend: "за год" },
              { label: "Скорость", value: "3.2x", trend: "ускорение" },
              { label: "Точность", value: "98.4%", trend: "SLA" },
            ],
          },
        ];
      }
    }

    // При переключении на 3 карточки или таймлайн гарантируем минимум 3 блока
    if (
      (newLayout === "three-cards" ||
        newLayout === "timeline" ||
        newLayout === "closing") &&
      currentSlide.textBlocks.length < 3
    ) {
      const extra = [...currentSlide.textBlocks];
      while (extra.length < 3) {
        extra.push({
          id: `tb-${Date.now()}-${extra.length}`,
          badge: `0${extra.length + 1}`,
          heading: `Ключевой блок 0${extra.length + 1}`,
          content: "Краткое и ёмкое описание преимущества или этапа проекта.",
        });
      }
      patch.textBlocks = extra;
    }

    // При переключении на фото-макет гарантируем наличие изображения (кроме исторического предохранителя)
    if (
      (newLayout === "title" ||
        newLayout === "text-image" ||
        newLayout === "image-text" ||
        newLayout === "hero-photo") &&
      (!currentSlide.images || currentSlide.images.length === 0) &&
      currentSlide.imageStatus !== "historical-guard"
    ) {
      const preset =
        CURATED_AI_IMAGES[activeSlideIndex % CURATED_AI_IMAGES.length];
      patch.images = [
        {
          id: `img-${Date.now()}`,
          url: preset.url,
          alt: preset.label,
          caption: preset.label,
          fit: "cover",
          slotIndex: 0,
          provider: "gallery",
          isDemo: false,
        },
      ];
    }

    handleUpdateCurrentSlide(patch);
  };

  const handleAddSlide = (layout: SlideLayoutType) => {
    const insertAt = activeSlideIndex + 1;
    const newSlide = createSlideByLayout(
      layout,
      insertAt + 1,
      presentation.language,
      presentation.topic
    );

    const nextSlides = [
      ...slides.slice(0, insertAt),
      newSlide,
      ...slides.slice(insertAt),
    ].map((s, idx) => ({ ...s, order: idx + 1 }));

    updatePresentation(presentation.id, { slides: nextSlides });
    setActiveSlideIndex(insertAt);
    setIsAddSlideModalOpen(false);
  };

  const handleDuplicateSlide = (index: number) => {
    const source = slides[index];
    if (!source) return;
    const copy: Slide = {
      ...JSON.parse(JSON.stringify(source)),
      id: `slide-${Date.now()}-copy`,
      title: `${source.title} (Копия)`.slice(0, 95),
    };
    const nextSlides = [
      ...slides.slice(0, index + 1),
      copy,
      ...slides.slice(index + 1),
    ].map((s, idx) => ({ ...s, order: idx + 1 }));

    updatePresentation(presentation.id, { slides: nextSlides });
    setActiveSlideIndex(index + 1);
  };

  const handleDeleteSlide = (index: number) => {
    if (slides.length <= 1) return;
    const nextSlides = slides
      .filter((_, idx) => idx !== index)
      .map((s, idx) => ({ ...s, order: idx + 1 }));

    updatePresentation(presentation.id, { slides: nextSlides });
    if (activeSlideIndex >= nextSlides.length) {
      setActiveSlideIndex(nextSlides.length - 1);
    }
  };

  const handleMoveSlide = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const copy = [...slides];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, moved);

    const reordered = copy.map((s, idx) => ({ ...s, order: idx + 1 }));
    updatePresentation(presentation.id, { slides: reordered });
    setActiveSlideIndex(targetIndex);
  };

  const handleDropSlide = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      return;
    }
    const copy = [...slides];
    const [moved] = copy.splice(draggedIndex, 1);
    copy.splice(targetIndex, 0, moved);
    const reordered = copy.map((s, idx) => ({ ...s, order: idx + 1 }));
    updatePresentation(presentation.id, { slides: reordered });
    setActiveSlideIndex(targetIndex);
    setDraggedIndex(null);
  };

  const currentImageStyleMode: ImageStyleMode =
    presentation.imageStyleMode ||
    getDefaultImageStyleForTheme(presentation.styleId);
  const isImageProviderDemo =
    (aiStatus.imageProvider?.mode || "demo") === "demo";

  const activeSlotImage: SlideImage | undefined =
    currentSlide.layout === "three-cards"
      ? currentSlide.images.find((im) => im.slotIndex === activeImageSlotIndex) ||
        currentSlide.images[activeImageSlotIndex]
      : currentSlide.images[0];

  const activeSlotPrompt =
    currentSlide.layout === "three-cards"
      ? currentSlide.cardImagePrompts?.[activeImageSlotIndex] ??
        activeSlotImage?.prompt ??
        currentSlide.imagePrompt ??
        ""
      : currentSlide.imagePrompt ?? activeSlotImage?.prompt ?? "";

  const handleChangeSlotPrompt = (value: string) => {
    if (currentSlide.layout === "three-cards") {
      const nextCardPrompts = [...(currentSlide.cardImagePrompts || ["", "", ""])];
      nextCardPrompts[activeImageSlotIndex] = value;
      handleUpdateCurrentSlide({
        cardImagePrompts: nextCardPrompts,
        ...(activeImageSlotIndex === 0 ? { imagePrompt: value } : {}),
      });
    } else {
      handleUpdateCurrentSlide({ imagePrompt: value });
    }
  };

  const setSlideImageAtSlot = (
    slotIdx: number,
    imgData: Partial<SlideImage> & { url: string }
  ) => {
    const existing =
      currentSlide.layout === "three-cards"
        ? currentSlide.images.find((im) => im.slotIndex === slotIdx) ||
          currentSlide.images[slotIdx]
        : currentSlide.images[0];

    const built: SlideImage = {
      id: imgData.id || existing?.id || `img-${Date.now()}-${slotIdx}`,
      assetId: imgData.assetId,
      url: imgData.url,
      alt: imgData.alt || existing?.alt || currentSlide.title,
      caption: imgData.caption ?? existing?.caption ?? "",
      fit: imgData.fit || existing?.fit || "cover",
      slotIndex: currentSlide.layout === "three-cards" ? slotIdx : 0,
      prompt: imgData.prompt ?? existing?.prompt,
      styleMode: imgData.styleMode ?? existing?.styleMode,
      isDemo: imgData.isDemo ?? false,
      provider: imgData.provider || "gallery",
      generatedAt: imgData.generatedAt || new Date().toISOString(),
    };

    if (currentSlide.layout === "three-cards") {
      const mapBySlot = new Map<number, SlideImage>();
      currentSlide.images.forEach((im, idx) => {
        mapBySlot.set(im.slotIndex ?? idx, {
          ...im,
          slotIndex: im.slotIndex ?? idx,
        });
      });
      mapBySlot.set(slotIdx, built);
      const nextImages = Array.from(mapBySlot.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([, val]) => val);

      handleUpdateCurrentSlide({
        images: nextImages,
        imageStatus: "ready",
        historicalGuardReason: undefined,
      });
    } else {
      handleUpdateCurrentSlide({
        images: [built],
        imageStatus: "ready",
        historicalGuardReason: undefined,
      });
    }

    if (presentation.imageSource === "none") {
      updatePresentation(presentation.id, { imageSource: "ai" });
    }
  };

  const setSlidePrimaryImage = (url: string, caption?: string) => {
    setSlideImageAtSlot(activeImageSlotIndex, {
      url,
      alt: caption || currentSlide.title,
      caption: caption ?? "",
      provider: "gallery",
      isDemo: false,
    });
  };

  const handleLocalPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    asBackground = false
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingPhoto(true);
      setImageGenError(null);
      const compressedDataUrl = await compressImageFile(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");

      // Сохраняем оригинальный файл в серверное хранилище (/api/ai/images/upload + облачной базе StoredImage)
      let storedImg: SlideImage | null = null;
      try {
        const upRes = await slideFetch("/api/ai/images/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            presentationId: presentation.id,
            slideId: currentSlide.id,
            slotIndex: asBackground ? 0 : activeImageSlotIndex,
            dataUrl: compressedDataUrl,
            alt: cleanName || currentSlide.title,
            caption: cleanName || "Оригинальное изображение",
          }),
        });
        if (upRes.ok) {
          const upJson = await upRes.json();
          if (upJson?.image?.url) {
            storedImg = upJson.image as SlideImage;
          }
        }
      } catch {
        // Локальный fallback на Data URL при недоступности сети
      }

      if (asBackground) {
        handleUpdateSlideStyle({
          backgroundImageUrl: storedImg?.url || compressedDataUrl,
        });
      } else if (storedImg) {
        setSlideImageAtSlot(activeImageSlotIndex, storedImg);
      } else {
        setSlideImageAtSlot(activeImageSlotIndex, {
          url: compressedDataUrl,
          alt: cleanName || currentSlide.title,
          caption: cleanName,
          provider: "upload",
          isDemo: false,
        });
      }
      setIsImageModalOpen(false);
    } finally {
      setIsUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const handleRegenerateSlideImage = async (opts?: {
    allThreeCards?: boolean;
    modeOverride?: ImageStyleMode;
    slotIndexOverride?: number;
  }) => {
    if (isGeneratingSlideImage) return;
    const modeToUse = opts?.modeOverride || currentImageStyleMode;
    const targetSlot =
      opts?.slotIndexOverride !== undefined
        ? opts.slotIndexOverride
        : activeImageSlotIndex;

    try {
      setIsGeneratingSlideImage(true);
      setImageGenError(null);
      setImageGenProgressMsg("Анализ слайда и формирование 16:9 AI-промпта...");

      const stepTimer = setTimeout(() => {
        setImageGenProgressMsg(
          isImageProviderDemo
            ? "Генерация студийного демо-визуала 16:9 и сохранение в хранилище..."
            : "Запрос к ALEM Plus Text-to-Image и сохранение в хранилище..."
        );
      }, 380);

      const res = await slideFetch("/api/ai/images/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentationId: presentation.id,
          slideId: currentSlide.id,
          slide: currentSlide,
          topic: presentation.topic || presentation.title,
          language: presentation.language,
          styleId: presentation.styleId,
          imageStyleMode: modeToUse,
          slotIndex: opts?.allThreeCards ? undefined : targetSlot,
          customPrompt: opts?.allThreeCards
            ? undefined
            : activeSlotPrompt.trim() || undefined,
          generateThreeCardImages: true,
        }),
      });

      clearTimeout(stepTimer);
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.error ||
            "Сбой при обращении к сервису генерации изображений"
        );
      }

      if (data?.rateLimit) {
        setImageRateLimitInfo(data.rateLimit);
      }

      if (data?.slide) {
        const updatedSlide = data.slide as Slide;
        const updatedSlides = slides.map((s, idx) =>
          idx === activeSlideIndex ? updatedSlide : s
        );
        updatePresentation(presentation.id, {
          imageStyleMode: modeToUse,
          imageSource:
            presentation.imageSource === "none"
              ? "ai"
              : presentation.imageSource,
          slides: updatedSlides,
        });
      }
    } catch (err) {
      setImageGenError(
        err instanceof Error
          ? err.message
          : "Не удалось сгенерировать изображение. Повторите попытку."
      );
    } finally {
      setIsGeneratingSlideImage(false);
      setImageGenProgressMsg("");
    }
  };

  const handleRegenerateWholeSlide = async () => {
    if (isRegeneratingSlide) return;
    setIsRegeneratingSlide(true);
    setSlideRegenError(null);

    try {
      const res = await slideFetch("/api/ai/slides/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentationId: presentation.id,
          slideIndex: activeSlideIndex,
          totalSlides: slides.length,
          currentSlide,
          topic: presentation.topic || presentation.title,
          audience: presentation.audience || "Профессиональная аудитория",
          language: presentation.language,
          styleId: presentation.styleId,
          imageSource: presentation.imageSource,
          imageStyleMode: currentImageStyleMode,
          preferredLayout: currentSlide.layout,
          regenerateImage: presentation.imageSource === "ai",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error || "Не удалось повторно сгенерировать слайд."
        );
      }

      if (data?.slide) {
        const updatedSlide = data.slide as Slide;
        const updatedSlides = slides.map((s, idx) =>
          idx === activeSlideIndex ? { ...updatedSlide, order: idx + 1 } : s
        );
        await updatePresentation(presentation.id, { slides: updatedSlides });
      }
    } catch (err) {
      setSlideRegenError(
        err instanceof Error
          ? err.message
          : "Ошибка при повторной генерации слайда."
      );
    } finally {
      setIsRegeneratingSlide(false);
    }
  };

  const handleRunExport = async (format: "pptx" | "pdf") => {
    if (exportActiveFormat) return;
    setExportError(null);
    setExportSuccessMsg(null);
    setExportActiveFormat(format);
    setExportProgress(6);
    setExportStageLabel(
      format === "pptx"
        ? "Подготовка редактируемой структуры PowerPoint (.pptx)..."
        : "Подготовка серверного экспорта слайдов в PDF..."
    );

    try {
      const fn =
        format === "pptx" ? exportPresentationToPptx : exportPresentationToPdf;
      const result = await fn(presentation, (upd) => {
        setExportProgress(upd.percent);
        setExportStageLabel(upd.stageLabel);
      });
      setExportSuccessMsg(`Файл «${result.filename}» успешно сформирован и скачан.`);
      setTimeout(() => {
        setExportSuccessMsg((prev) =>
          prev?.includes(result.filename) ? null : prev
        );
      }, 5000);
    } catch (err) {
      setExportError({
        format,
        message:
          err instanceof Error
            ? err.message
            : `Не удалось экспортировать презентацию в ${format.toUpperCase()}.`,
      });
    } finally {
      setExportActiveFormat(null);
    }
  };

  const handleExportJson = () => {
    const filename = exportPresentationToJson(presentation);
    setExportSuccessMsg(`JSON-модель «${filename}» сохранена.`);
    setIsExportModalOpen(false);
  };

  const maxBlocksAllowed =
    currentSlide.layout === "timeline"
      ? 4
      : currentSlide.layout === "title"
      ? 2
      : currentSlide.layout === "hero-photo"
      ? 1
      : 3;

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
      {/* ВЕРХНЯЯ ПАНЕЛЬ СТУДИИ */}
      <div className="border-b border-border/70 bg-card/85 backdrop-blur-xl px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <Link href="/library">
            <Button variant="ghost" size="sm" className="gap-1.5 px-2.5">
              <FolderKanban className="h-4 w-4 text-violet-500" />
              <span className="hidden sm:inline">Библиотека</span>
            </Button>
          </Link>

          <div className="h-5 w-px bg-border hidden sm:block" />

          <div className="flex-1 max-w-md">
            <input
              type="text"
              maxLength={100}
              value={presentation.title}
              onChange={(e) =>
                updatePresentation(presentation.id, { title: e.target.value })
              }
              className="w-full bg-transparent text-sm sm:text-base font-bold rounded-lg px-2 py-1 border border-transparent hover:border-border focus:border-violet-500 focus:outline-none transition-colors truncate"
              placeholder="Название презентации..."
            />
          </div>

          <Badge
            variant="secondary"
            className="hidden xl:inline-flex gap-1 text-[11px]"
          >
            {langInfo.flag} {currentStyle.name} • 16:9
          </Badge>

          {presentation.isDemo && (
            <Badge
              variant="outline"
              className="border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[11px] font-bold"
              title="Презентация создана в демонстрационном режиме (API-ключи ALEM Plus не заданы)"
            >
              Демо
            </Badge>
          )}

          {/* Индикатор сохранения в БД облачной базе */}
          <div className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground">
            <Database className="h-3 w-3 text-violet-500" />
            <span
              className={`h-2 w-2 rounded-full ${
                dbSyncStatus === "saving"
                  ? "bg-amber-400 animate-pulse"
                  : dbSyncStatus === "error"
                  ? "bg-rose-500"
                  : "bg-emerald-500"
              }`}
            />
            <span>
              {dbSyncStatus === "saving"
                ? "Запись в БД..."
                : dbSyncStatus === "error"
                ? "Локальный кэш"
                : "Сохранено в БД"}
            </span>
          </div>
        </div>

        {/* Кнопки управления и прямого экспорта */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => savePresentationNow(presentation)}
            className="gap-1.5"
            title="Сохранить изменения в аккаунте"
          >
            <Save className="h-3.5 w-3.5 text-violet-500" />
            <span className="hidden xl:inline">Сохранить</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAddSlideModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4 text-violet-500" />
            <span className="hidden xl:inline">Слайд</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPreviewOpen(true)}
            className="gap-1.5"
          >
            <Play className="h-4 w-4 text-emerald-500" />
            <span className="hidden md:inline">Предпросмотр</span>
          </Button>

          <Button
            variant="default"
            size="sm"
            disabled={Boolean(exportActiveFormat)}
            onClick={() => handleRunExport("pptx")}
            className="gap-1.5 bg-violet-600 hover:bg-violet-700 text-white shadow-sm"
            title="Экспортировать редактируемую презентацию Microsoft PowerPoint (.pptx)"
          >
            {exportActiveFormat === "pptx" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4" />
            )}
            <span>Скачать PPTX</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={Boolean(exportActiveFormat)}
            onClick={() => handleRunExport("pdf")}
            className="gap-1.5 border-violet-500/40 hover:bg-violet-500/10"
            title="Серверный экспорт всех слайдов 16:9 в документ PDF"
          >
            {exportActiveFormat === "pdf" ? (
              <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
            ) : (
              <FileText className="h-4 w-4 text-violet-500" />
            )}
            <span>Скачать PDF</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExportModalOpen(true)}
            className="gap-1 px-2.5"
            title="Все параметры экспорта (PPTX, PDF, JSON)"
          >
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* ЖИВАЯ ПАНЕЛЬ ПРОГРЕССА ЭКСПОРТА И ОБРАБОТКИ ОШИБОК */}
      {(exportActiveFormat || exportError || exportSuccessMsg) && (
        <div className="border-b border-border/70 bg-card/95 px-4 py-2.5 shrink-0">
          {exportActiveFormat && (
            <div className="space-y-1.5 max-w-4xl mx-auto">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />
                  <span>{exportStageLabel}</span>
                </div>
                <span className="font-bold text-violet-500">
                  {exportProgress}% •{" "}
                  {
                    buildSafePresentationFilename(
                      presentation.title,
                      exportActiveFormat
                    ).fullFilename
                  }
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 via-sky-500 to-emerald-500 transition-all duration-200"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}

          {!exportActiveFormat && exportError && (
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-300">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                <span className="font-medium truncate">
                  {exportError.message}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRunExport(exportError.format)}
                  className="h-7 text-xs gap-1.5 border-rose-500/40 hover:bg-rose-500/15"
                >
                  <RefreshCw className="h-3 w-3" />
                  Повторить попытку
                </Button>
                <button
                  type="button"
                  onClick={() => setExportError(null)}
                  className="p-1 rounded hover:bg-rose-500/20"
                  title="Скрыть уведомление"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {!exportActiveFormat && !exportError && exportSuccessMsg && (
            <div className="max-w-4xl mx-auto flex items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-300">
              <div className="flex items-center gap-2 font-semibold">
                <Check className="h-4 w-4 text-emerald-500" />
                <span>{exportSuccessMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setExportSuccessMsg(null)}
                className="p-1 rounded hover:bg-emerald-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3-КОЛОНОЧНОЕ РАБОЧЕЕ ПРОСТРАНСТВО ДВИЖКА */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 lg:overflow-hidden">
        {/* ЛЕВАЯ КОЛОНКА: МИНИАТЮРЫ ВСЕХ СЛАЙДОВ (3 cols) */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-border/70 bg-card/40 flex flex-col overflow-hidden max-h-56 lg:max-h-none">
          <div className="p-3 border-b border-border/60 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Слайды ({slides.length}) • 16:9
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsAddSlideModalOpen(true)}
              className="h-7 px-2 text-xs text-violet-500 font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              Добавить
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {slides.map((slide, idx) => {
              const isSelected = idx === activeSlideIndex;
              return (
                <div
                  key={slide.id}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropSlide(idx)}
                  onClick={() => setActiveSlideIndex(idx)}
                  className={`group relative rounded-2xl border p-2 transition-all cursor-pointer ${
                    isSelected
                      ? "border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/20 shadow-md"
                      : "border-border/70 bg-background/60 hover:border-violet-500/40"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 px-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                          isSelected
                            ? "bg-violet-600 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[11px] font-semibold truncate">
                        {LAYOUT_LABELS[slide.layout]?.shortLabel || slide.layout}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSlide(idx, "up")}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30"
                        title="Переместить вверх"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === slides.length - 1}
                        onClick={() => handleMoveSlide(idx, "down")}
                        className="p-1 rounded hover:bg-muted disabled:opacity-30"
                        title="Переместить вниз"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSlide(idx)}
                        className="p-1 rounded hover:bg-muted"
                        title="Дублировать слайд"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={slides.length <= 1}
                        onClick={() => handleDeleteSlide(idx)}
                        className="p-1 rounded hover:bg-rose-500/15 text-rose-500 disabled:opacity-30"
                        title="Удалить слайд"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <SlideCanvas
                    slide={slide}
                    stylePreset={currentStyle}
                    fontFamily={presentation.fontFamily}
                    imageSource={presentation.imageSource}
                    mode="thumbnail"
                    slideNumber={idx + 1}
                    totalSlides={slides.length}
                  />
                </div>
              );
            })}
          </div>
        </aside>

        {/* ЦЕНТРАЛЬНАЯ КОЛОНКА: ТЕКУЩИЙ СЛАЙД 16:9 (6 cols) */}
        <section className="lg:col-span-6 flex flex-col lg:overflow-y-auto bg-muted/25 p-3 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="glow">
                Слайд {activeSlideIndex + 1} / {slides.length} •{" "}
                {LAYOUT_LABELS[currentSlide.layout]?.label}
              </Badge>
              <span className="text-xs text-muted-foreground hidden xl:inline">
                Нажмите на заголовок или блок прямо на слайде для правки
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isRegeneratingSlide}
                onClick={handleRegenerateWholeSlide}
                className="h-8 gap-1.5 text-xs border-violet-500/40 hover:bg-violet-500/10"
                title="Повторно сгенерировать содержание и иллюстрацию только для этого слайда"
              >
                {isRegeneratingSlide ? (
                  <Loader2 className="h-3.5 w-3.5 text-violet-500 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5 text-violet-500" />
                )}
                <span>Перегенерировать слайд</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={activeSlideIndex === 0}
                onClick={() =>
                  setActiveSlideIndex((prev) => Math.max(0, prev - 1))
                }
                className="h-8 px-2.5"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={activeSlideIndex === slides.length - 1}
                onClick={() =>
                  setActiveSlideIndex((prev) =>
                    Math.min(slides.length - 1, prev + 1)
                  )
                }
                className="h-8 px-2.5"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {slideRegenError && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                <span className="truncate">{slideRegenError}</span>
              </div>
              <button
                type="button"
                onClick={() => setSlideRegenError(null)}
                className="p-1 rounded hover:bg-rose-500/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Холст 16:9 */}
          <div className="my-auto">
            <SlideCanvas
              slide={currentSlide}
              stylePreset={currentStyle}
              fontFamily={presentation.fontFamily}
              imageSource={presentation.imageSource}
              mode="editor"
              slideNumber={activeSlideIndex + 1}
              totalSlides={slides.length}
              onUpdateSlide={handleUpdateCurrentSlide}
              onRequestImageChange={(slotIdx) => {
                setActiveImageSlotIndex(slotIdx ?? 0);
                setRightTab("media");
                setIsImageModalOpen(true);
              }}
              onRetrySlideImage={(slotIdx) => {
                const idx = slotIdx ?? 0;
                setActiveImageSlotIndex(idx);
                setRightTab("media");
                void handleRegenerateSlideImage({ slotIndexOverride: idx });
              }}
            />
          </div>

          {/* Заметки докладчика */}
          <div className="rounded-2xl border border-border/70 bg-card/80 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-violet-500" />
                Заметки спикера
              </label>
              <span className="text-[11px] text-muted-foreground">
                Шрифт: {appearance.fontConfig.name}
              </span>
            </div>
            <Textarea
              value={currentSlide.speakerNotes || ""}
              onChange={(e) =>
                handleUpdateCurrentSlide({ speakerNotes: e.target.value })
              }
              placeholder="Тезисы для устного выступления по текущему слайду..."
              rows={2}
              className="min-h-[54px] text-xs"
            />
          </div>
        </section>

        {/* ПРАВАЯ КОЛОНКА: ИНСПЕКТОР ДВИЖКА ПРЕЗЕНТАЦИЙ (3 cols) */}
        <aside className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-border/70 bg-card/60 flex flex-col lg:overflow-hidden">
          {/* 4 вкладки редактора */}
          <div className="grid grid-cols-4 border-b border-border/60 p-1.5 gap-1 bg-muted/40 shrink-0">
            <button
              type="button"
              onClick={() => setRightTab("layout")}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                rightTab === "layout"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutTemplate className="h-3.5 w-3.5 text-violet-500" />
              <span>Макеты</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab("style")}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                rightTab === "style"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-violet-500" />
              <span>Стиль</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab("content")}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                rightTab === "content"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Type className="h-3.5 w-3.5 text-violet-500" />
              <span>Данные</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab("media")}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition-all ${
                rightTab === "media"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5 text-violet-500" />
              <span>Фото</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* ВКЛАДКА 1: 8 МАКЕТОВ И 6 ШАБЛОНОВ ТЕМ */}
            {rightTab === "layout" && (
              <>
                <div className="space-y-2.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    8 типов макетов слайда (16:9)
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(Object.keys(LAYOUT_LABELS) as SlideLayoutType[]).map(
                      (layoutKey, idx) => {
                        const info = LAYOUT_LABELS[layoutKey];
                        const isSelected = currentSlide.layout === layoutKey;
                        return (
                          <button
                            key={layoutKey}
                            type="button"
                            onClick={() => handleSwitchLayout(layoutKey)}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                              isSelected
                                ? "border-violet-500 bg-violet-500/10"
                                : "border-border/70 bg-background/50 hover:border-violet-500/40"
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="text-xs font-bold truncate">
                                {idx + 1}. {info.label}
                              </div>
                              <div className="text-[10px] text-muted-foreground truncate">
                                {info.description}
                              </div>
                            </div>
                            {isSelected && (
                              <Check className="h-4 w-4 text-violet-500 shrink-0" />
                            )}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* 6 оригинальных тем */}
                <div className="space-y-2.5 pt-3 border-t border-border/60">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Шаблон оформления (6 тем)
                  </label>
                  <div className="space-y-2">
                    {PRESENTATION_STYLES.map((theme) => {
                      const isSelected = theme.id === currentStyle.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() =>
                            updatePresentation(presentation.id, {
                              styleId: theme.id,
                              fontFamily: theme.defaultFont,
                            })
                          }
                          className={`w-full flex items-center justify-between rounded-xl border p-2.5 text-left transition-all ${
                            isSelected
                              ? "border-violet-500 bg-violet-500/10"
                              : "border-border/70 bg-background/50 hover:border-violet-500/40"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex -space-x-1 shrink-0">
                              {theme.previewColors.map((hex, i) => (
                                <span
                                  key={i}
                                  className="h-4 w-4 rounded-full border border-white/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate">
                                {theme.name}
                              </div>
                              <div className="text-[10px] text-muted-foreground truncate">
                                {theme.tagline}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 text-violet-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* ВКЛАДКА 2: ИЗМЕНЕНИЕ ШРИФТА, ЦВЕТА И ФОНА */}
            {rightTab === "style" && (
              <>
                {/* 1. Шрифт */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Шрифт презентации и слайда
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {FONT_OPTIONS.map((font) => {
                      const activeFont =
                        currentSlide.style?.fontFamily ||
                        presentation.fontFamily ||
                        currentStyle.defaultFont;
                      const isSelected = activeFont === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => {
                            updatePresentation(presentation.id, {
                              fontFamily: font.id as PresentationFontId,
                            });
                            handleUpdateSlideStyle({
                              fontFamily: font.id as PresentationFontId,
                            });
                          }}
                          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                            isSelected
                              ? "border-violet-500 bg-violet-500/10"
                              : "border-border/70 bg-background/50 hover:border-violet-500/40"
                          }`}
                          style={{ fontFamily: font.cssFamily }}
                        >
                          <div>
                            <div className="text-xs font-bold">{font.name}</div>
                            <div className="text-[10px] text-muted-foreground">
                              {font.category}
                            </div>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 text-violet-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Акцентный цвет и цвет текста */}
                <div className="space-y-3 pt-3 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Акцентный цвет
                    </label>
                    <input
                      type="color"
                      value={appearance.accentHex}
                      onChange={(e) =>
                        handleUpdateSlideStyle({ accentColor: e.target.value })
                      }
                      className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent"
                      title="Выбрать произвольный цвет акцента"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          handleUpdateSlideStyle({ accentColor: hex })
                        }
                        className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${
                          appearance.accentHex.toLowerCase() ===
                          hex.toLowerCase()
                            ? "border-foreground scale-110"
                            : "border-transparent"
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  {/* Цвет текста */}
                  <div className="pt-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Цвет текста
                      </label>
                      <input
                        type="color"
                        value={appearance.textHex}
                        onChange={(e) =>
                          handleUpdateSlideStyle({ textColor: e.target.value })
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {TEXT_COLOR_SWATCHES.map((item) => (
                        <button
                          key={item.hex}
                          type="button"
                          onClick={() =>
                            handleUpdateSlideStyle({ textColor: item.hex })
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-border/70 px-2 py-1.5 text-[10px] font-medium hover:border-violet-500/50"
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-slate-400/50 shrink-0"
                            style={{ backgroundColor: item.hex }}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. Изменение фона слайда */}
                <div className="space-y-3 pt-3 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Фон слайда
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-muted-foreground">
                        Свой HEX:
                      </span>
                      <input
                        type="color"
                        value={appearance.bgHex}
                        onChange={(e) =>
                          handleUpdateSlideStyle({
                            backgroundColor: e.target.value,
                            backgroundGradient: undefined,
                            backgroundImageUrl: undefined,
                          })
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {BACKGROUND_PRESETS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() =>
                          handleUpdateSlideStyle({
                            backgroundColor: bg.bgColor,
                            backgroundGradient: bg.gradient,
                            textColor: bg.recommendedText,
                            backgroundImageUrl: undefined,
                          })
                        }
                        className="rounded-xl border border-border/70 p-2 text-left hover:border-violet-500 transition-all"
                      >
                        <div
                          className="h-7 w-full rounded-lg mb-1.5 border border-white/15"
                          style={{ background: bg.gradient }}
                        />
                        <div className="text-[11px] font-bold truncate">
                          {bg.label}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Загрузка фонового фото и затемнение */}
                  <div className="space-y-2 pt-1">
                    <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 px-3 py-2 text-xs font-semibold text-violet-600 dark:text-violet-300 hover:bg-violet-500/10 transition">
                      <Upload className="h-3.5 w-3.5" />
                      Загрузить своё фото на фон
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleLocalPhotoUpload(e, true)}
                        className="hidden"
                      />
                    </label>

                    {(currentSlide.layout === "hero-photo" ||
                      currentSlide.style?.backgroundImageUrl) && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-muted-foreground">
                            Контрастное затемнение фото:
                          </span>
                          <span className="font-bold">
                            {Math.round(appearance.overlayOpacity * 100)}%
                          </span>
                        </div>
                        <Slider
                          value={[Math.round(appearance.overlayOpacity * 100)]}
                          min={35}
                          max={88}
                          step={3}
                          onValueChange={(v) =>
                            handleUpdateSlideStyle({
                              overlayOpacity: v[0] / 100,
                            })
                          }
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleApplyStyleToAllSlides}
                      className="w-full text-xs"
                    >
                      Применить цвета и фон ко всем слайдам
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleResetSlideStyle}
                      className="w-full text-xs text-muted-foreground"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Сбросить к стандарту темы
                    </Button>
                  </div>
                </div>
              </>
            )}

            {/* ВКЛАДКА 3: ТЕКСТОВЫЕ БЛОКИ, ДИАГРАММЫ И ИСТОЧНИКИ */}
            {rightTab === "content" && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold">Заголовок (до 95 симв.)</label>
                  <Textarea
                    maxLength={105}
                    value={currentSlide.title}
                    onChange={(e) =>
                      handleUpdateCurrentSlide({ title: e.target.value })
                    }
                    rows={2}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold">Подзаголовок</label>
                  <Textarea
                    maxLength={165}
                    value={currentSlide.subtitle}
                    onChange={(e) =>
                      handleUpdateCurrentSlide({ subtitle: e.target.value })
                    }
                    rows={2}
                    className="text-xs"
                  />
                </div>

                {/* Редактор диаграммы (если макет chart-stats) */}
                {currentSlide.layout === "chart-stats" && (
                  <div className="space-y-3 pt-3 border-t border-border/60">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-violet-500">
                      <BarChart3 className="h-4 w-4" />
                      Настройки диаграммы и статистики
                    </div>

                    {(() => {
                      const activeChart = currentSlide.charts[0] || {
                        id: "c-1",
                        type: "bar" as SlideChartType,
                        title: "Показатели (%)",
                        unit: "%",
                        data: [
                          { label: "Q1", value: 45 },
                          { label: "Q2", value: 78 },
                        ],
                        stats: [],
                      };

                      const updateChart = (
                        patch: Partial<typeof activeChart>
                      ) => {
                        handleUpdateCurrentSlide({
                          charts: [{ ...activeChart, ...patch }],
                        });
                      };

                      return (
                        <div className="space-y-3">
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                { id: "bar", label: "Столбцы" },
                                { id: "donut", label: "Кольцо" },
                                { id: "progress", label: "Шкалы" },
                              ] as { id: SlideChartType; label: string }[]
                            ).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => updateChart({ type: t.id })}
                                className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                                  activeChart.type === t.id
                                    ? "border-violet-500 bg-violet-600 text-white"
                                    : "border-border bg-background/50"
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>

                          <Input
                            value={activeChart.title}
                            maxLength={65}
                            onChange={(e) =>
                              updateChart({ title: e.target.value })
                            }
                            placeholder="Название диаграммы"
                            className="h-8 text-xs"
                          />

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-semibold">
                              <span>Значения графика (макс. 5):</span>
                              {activeChart.data.length < 5 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateChart({
                                      data: [
                                        ...activeChart.data,
                                        { label: "Нов.", value: 75 },
                                      ],
                                    })
                                  }
                                  className="text-violet-500 hover:underline"
                                >
                                  + Добавить
                                </button>
                              )}
                            </div>

                            {activeChart.data.map((d, dIdx) => (
                              <div
                                key={dIdx}
                                className="flex items-center gap-1.5"
                              >
                                <Input
                                  value={d.label}
                                  maxLength={20}
                                  onChange={(e) => {
                                    const next = activeChart.data.map(
                                      (item, i) =>
                                        i === dIdx
                                          ? { ...item, label: e.target.value }
                                          : item
                                    );
                                    updateChart({ data: next });
                                  }}
                                  className="h-8 text-xs flex-1"
                                />
                                <Input
                                  type="number"
                                  value={d.value}
                                  onChange={(e) => {
                                    const next = activeChart.data.map(
                                      (item, i) =>
                                        i === dIdx
                                          ? {
                                              ...item,
                                              value: Number(e.target.value) || 0,
                                            }
                                          : item
                                    );
                                    updateChart({ data: next });
                                  }}
                                  className="h-8 text-xs w-20"
                                />
                                {activeChart.data.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateChart({
                                        data: activeChart.data.filter(
                                          (_, i) => i !== dIdx
                                        ),
                                      })
                                    }
                                    className="text-rose-500 p-1"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Текстовые блоки (с защитой от переполнения слайда) */}
                <div className="space-y-2.5 pt-3 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold">
                      Текстовые блоки ({currentSlide.textBlocks.length}/
                      {maxBlocksAllowed})
                    </label>
                    {currentSlide.textBlocks.length < maxBlocksAllowed && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleUpdateCurrentSlide({
                            textBlocks: [
                              ...currentSlide.textBlocks,
                              {
                                id: `tb-${Date.now()}`,
                                badge: `0${currentSlide.textBlocks.length + 1}`,
                                heading: "Новый смысловой блок",
                                content:
                                  "Краткое пояснение идеи без перегрузки слайда.",
                              },
                            ],
                          })
                        }
                        className="h-7 px-2 text-xs text-violet-500"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Добавить
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {currentSlide.textBlocks
                      .slice(0, maxBlocksAllowed)
                      .map((tb, bIdx) => (
                        <div
                          key={tb.id}
                          className="rounded-xl border border-border/70 bg-background/50 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <Input
                              value={tb.heading || ""}
                              maxLength={55}
                              placeholder={`Подзаголовок блока ${bIdx + 1}`}
                              onChange={(e) => {
                                const next = currentSlide.textBlocks.map(
                                  (item, i) =>
                                    i === bIdx
                                      ? { ...item, heading: e.target.value }
                                      : item
                                );
                                handleUpdateCurrentSlide({ textBlocks: next });
                              }}
                              className="h-7 text-xs font-bold"
                            />
                            {currentSlide.textBlocks.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateCurrentSlide({
                                    textBlocks: currentSlide.textBlocks.filter(
                                      (_, i) => i !== bIdx
                                    ),
                                  })
                                }
                                className="p-1 text-rose-500 hover:bg-rose-500/10 rounded"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <Textarea
                            value={tb.content}
                            maxLength={175}
                            rows={2}
                            onChange={(e) => {
                              const next = currentSlide.textBlocks.map(
                                (item, i) =>
                                  i === bIdx
                                    ? { ...item, content: e.target.value }
                                    : item
                              );
                              handleUpdateCurrentSlide({ textBlocks: next });
                            }}
                            className="min-h-[52px] text-xs"
                          />
                        </div>
                      ))}
                  </div>
                </div>

                {/* Источники информации */}
                <div className="space-y-2 pt-3 border-t border-border/60">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold flex items-center gap-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-violet-500" />
                      Источники информации
                    </label>
                    {(currentSlide.sources?.length || 0) < 2 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateCurrentSlide({
                            sources: [
                              ...(currentSlide.sources || []),
                              {
                                id: `src-${Date.now()}`,
                                title: "Отраслевое исследование",
                                organization: "Аналитический центр",
                                year: "2026",
                              },
                            ],
                          })
                        }
                        className="text-xs font-semibold text-violet-500 hover:underline"
                      >
                        + Источник
                      </button>
                    )}
                  </div>

                  {(currentSlide.sources || []).map((src, sIdx) => (
                    <div
                      key={src.id}
                      className="rounded-xl border border-border/70 bg-background/50 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <Input
                          value={src.title}
                          maxLength={70}
                          placeholder="Название отчёта или публикации"
                          onChange={(e) => {
                            const next = currentSlide.sources.map((it, i) =>
                              i === sIdx ? { ...it, title: e.target.value } : it
                            );
                            handleUpdateCurrentSlide({ sources: next });
                          }}
                          className="h-7 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateCurrentSlide({
                              sources: currentSlide.sources.filter(
                                (_, i) => i !== sIdx
                              ),
                            })
                          }
                          className="p-1 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <Input
                          value={src.organization || ""}
                          maxLength={35}
                          placeholder="Организация"
                          onChange={(e) => {
                            const next = currentSlide.sources.map((it, i) =>
                              i === sIdx
                                ? { ...it, organization: e.target.value }
                                : it
                            );
                            handleUpdateCurrentSlide({ sources: next });
                          }}
                          className="h-7 text-xs col-span-2"
                        />
                        <Input
                          value={src.year || ""}
                          maxLength={6}
                          placeholder="Год"
                          onChange={(e) => {
                            const next = currentSlide.sources.map((it, i) =>
                              i === sIdx ? { ...it, year: e.target.value } : it
                            );
                            handleUpdateCurrentSlide({ sources: next });
                          }}
                          className="h-7 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ВКЛАДКА 4: ALEM PLUS TEXT-TO-IMAGE, ЗАГРУЗКА СВОИХ ФОТО И ЗАМЕНА */}
            {rightTab === "media" && (
              <div className="space-y-4">
                {/* Статус ImageProvider и контроль запросов */}
                <div className="rounded-2xl border border-violet-500/25 bg-violet-500/5 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                      ImageProvider (16:9)
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        isImageProviderDemo
                          ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold"
                          : "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px] font-bold"
                      }
                    >
                      {isImageProviderDemo
                        ? "Демо • без ключа"
                        : "ALEM Text-to-Image"}
                    </Badge>
                  </div>
                  {imageRateLimitInfo && (
                    <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                      <span>Лимит запросов:</span>
                      <span className="font-semibold text-foreground">
                        {imageRateLimitInfo.usedInLastMinute} /{" "}
                        {imageRateLimitInfo.limitPerMinute} в мин
                      </span>
                    </div>
                  )}
                </div>

                {/* Режим иллюстраций презентации */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Режим иллюстраций презентации
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "ai", label: "AI (T2I)" },
                        { id: "upload", label: "Свои фото" },
                        { id: "none", label: "Без фото" },
                      ] as { id: ImageSourceType; label: string }[]
                    ).map((modeItem) => (
                      <button
                        key={modeItem.id}
                        type="button"
                        onClick={() =>
                          updatePresentation(presentation.id, {
                            imageSource: modeItem.id,
                          })
                        }
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                          presentation.imageSource === modeItem.id
                            ? "border-violet-500 bg-violet-600 text-white"
                            : "border-border/70 bg-background/50 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {modeItem.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Программные диаграммы (не генерируются картинкой) */}
                {currentSlide.layout === "chart-stats" ? (
                  <div className="rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-3.5 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-cyan-600 dark:text-cyan-300">
                      <BarChart3 className="h-4 w-4 shrink-0" />
                      <span>Программная диаграмма</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Для слайдов со статистикой диаграммы строятся программно (векторный рендер и нативный график PowerPoint), а не растровым AI-изображением.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setRightTab("content")}
                      className="w-full text-xs"
                    >
                      Изменить данные диаграммы
                    </Button>
                  </div>
                ) : presentation.imageSource === "none" ? (
                  <div className="rounded-2xl border border-border/70 bg-muted/40 p-4 text-center space-y-2">
                    <EyeOff className="h-6 w-6 text-muted-foreground mx-auto" />
                    <div className="text-xs font-bold">
                      Изображения скрыты
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updatePresentation(presentation.id, {
                          imageSource: "ai",
                        })
                      }
                    >
                      Включить иллюстрации
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* Защита документальной достоверности реальных исторических событий */}
                    {currentSlide.imageStatus === "historical-guard" && (
                      <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-3.5 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-300">
                          <Landmark className="h-4 w-4 shrink-0" />
                          <span>Реальное историческое событие</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {currentSlide.historicalGuardReason ||
                            "SlideAI не генерирует вымышленные фотографии реальных исторических событий как документальные материалы. Загрузите оригинальное архивное фото ниже."}
                        </p>
                      </div>
                    )}

                    {/* Переключатель слотов для слайда «Три карточки» */}
                    {currentSlide.layout === "three-cards" && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Слот иллюстрации (3 карточки)
                          </label>
                          {currentSlide.imageStatus !== "historical-guard" && (
                            <button
                              type="button"
                              disabled={isGeneratingSlideImage}
                              onClick={() =>
                                handleRegenerateSlideImage({
                                  allThreeCards: true,
                                })
                              }
                              className="text-[11px] font-semibold text-violet-500 hover:underline disabled:opacity-50"
                            >
                              Сгенерировать все 3
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[0, 1, 2].map((slotIdx) => {
                            const hasSlotImg = Boolean(
                              currentSlide.images.find(
                                (im) => im.slotIndex === slotIdx
                              ) || currentSlide.images[slotIdx]
                            );
                            return (
                              <button
                                key={slotIdx}
                                type="button"
                                onClick={() => setActiveImageSlotIndex(slotIdx)}
                                className={`rounded-xl border py-1.5 text-[11px] font-semibold transition-all ${
                                  activeImageSlotIndex === slotIdx
                                    ? "border-violet-500 bg-violet-600 text-white"
                                    : "border-border/70 bg-background/50 text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                Карт. #{slotIdx + 1} {hasSlotImg ? "• ✓" : ""}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 6 режимов стиля AI-изображений */}
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                        Визуальный режим (6 стилей)
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {IMAGE_STYLE_MODES.map((m) => {
                          const isSelected = currentImageStyleMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() =>
                                updatePresentation(presentation.id, {
                                  imageStyleMode: m.id,
                                })
                              }
                              className={`rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                                isSelected
                                  ? "border-violet-500 bg-violet-500/15 text-foreground"
                                  : "border-border/70 bg-background/50 text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <div className="text-[11px] font-bold truncate">
                                {m.name}
                              </div>
                              <div className="text-[9.5px] opacity-80 truncate">
                                {m.labelRu}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* AI-промпт и кнопка повторной генерации */}
                    {currentSlide.imageStatus !== "historical-guard" && (
                      <div className="space-y-2 rounded-2xl border border-border/70 bg-background/50 p-3">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            {currentSlide.layout === "three-cards"
                              ? `AI-промпт (Карточка #${activeImageSlotIndex + 1})`
                              : "AI-промпт слайда"}
                          </label>
                          <span className="text-[10px] text-muted-foreground">
                            16:9 • без текста
                          </span>
                        </div>
                        <Textarea
                          value={activeSlotPrompt}
                          maxLength={580}
                          rows={3}
                          placeholder="Опишите тематическую сцену для генерации в пропорции 16:9..."
                          onChange={(e) => handleChangeSlotPrompt(e.target.value)}
                          className="text-xs min-h-[64px]"
                        />

                        {isGeneratingSlideImage && (
                          <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 px-3 py-2 flex items-center gap-2 text-[11px] text-violet-600 dark:text-violet-300">
                            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                            <span className="truncate">
                              {imageGenProgressMsg || "Генерация изображения..."}
                            </span>
                          </div>
                        )}

                        {imageGenError && (
                          <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-2.5 space-y-2">
                            <div className="flex items-start gap-1.5 text-[11px] text-rose-600 dark:text-rose-300">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                              <span>{imageGenError}</span>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isGeneratingSlideImage}
                              onClick={() => handleRegenerateSlideImage()}
                              className="w-full h-7 text-[11px]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Повторить попытку
                            </Button>
                          </div>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          disabled={isGeneratingSlideImage}
                          onClick={() => handleRegenerateSlideImage()}
                          className="w-full gap-1.5 text-xs"
                        >
                          {isGeneratingSlideImage ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          {activeSlotImage
                            ? "Перегенерировать изображение"
                            : "Сгенерировать изображение"}
                        </Button>
                      </div>
                    )}

                    {/* Прямая загрузка собственной / оригинальной архивной фотографии */}
                    <div className="space-y-2">
                      <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 hover:bg-violet-500/20 px-4 py-2.5 text-xs font-semibold text-violet-700 dark:text-violet-200 transition">
                        {isUploadingPhoto ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        {currentSlide.imageStatus === "historical-guard"
                          ? "Загрузить оригинальное архивное фото"
                          : "Загрузить свою фотографию"}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleLocalPhotoUpload(e, false)}
                          className="hidden"
                        />
                      </label>

                      {activeSlotImage && (
                        <div className="space-y-2 pt-1">
                          <div className="relative aspect-video rounded-xl overflow-hidden border border-border bg-black/10">
                            {activeSlotImage.isDemo && (
                              <span className="absolute top-2 left-2 z-10 rounded-full bg-amber-500/90 px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-slate-950">
                                Демо
                              </span>
                            )}
                            <img
                              src={activeSlotImage.url}
                              alt=""
                              className={`w-full h-full ${
                                activeSlotImage.fit === "contain"
                                  ? "object-contain"
                                  : "object-cover"
                              }`}
                            />
                          </div>

                          {/* Переключатель кадрирования 16:9 без искажения */}
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSlideImageAtSlot(activeImageSlotIndex, {
                                  ...activeSlotImage,
                                  fit: "cover",
                                })
                              }
                              className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                                activeSlotImage.fit !== "contain"
                                  ? "border-violet-500 bg-violet-500/15 text-violet-500"
                                  : "border-border text-muted-foreground"
                              }`}
                            >
                              Заполнить (16:9)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSlideImageAtSlot(activeImageSlotIndex, {
                                  ...activeSlotImage,
                                  fit: "contain",
                                })
                              }
                              className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                                activeSlotImage.fit === "contain"
                                  ? "border-violet-500 bg-violet-500/15 text-violet-500"
                                  : "border-border text-muted-foreground"
                              }`}
                            >
                              Вписать целиком
                            </button>
                          </div>

                          <Input
                            value={activeSlotImage.caption || ""}
                            maxLength={65}
                            placeholder="Подпись к иллюстрации..."
                            onChange={(e) =>
                              setSlideImageAtSlot(activeImageSlotIndex, {
                                ...activeSlotImage,
                                caption: e.target.value,
                              })
                            }
                            className="h-8 text-xs"
                          />
                        </div>
                      )}
                    </div>

                    {/* Галерея для быстрой замены */}
                    <div className="space-y-2 pt-2 border-t border-border/60">
                      <label className="text-xs font-bold">
                        Заменить из встроенной HD-коллекции
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {CURATED_AI_IMAGES.map((img) => (
                          <button
                            key={img.id}
                            type="button"
                            onClick={() =>
                              setSlidePrimaryImage(img.url, img.label)
                            }
                            className={`group relative aspect-video rounded-lg overflow-hidden border transition-all ${
                              activeSlotImage?.url === img.url
                                ? "ring-2 ring-violet-500 border-violet-500"
                                : "border-border/70 opacity-85 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={img.url}
                              alt={img.label}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute inset-x-0 bottom-0 bg-black/70 px-1.5 py-0.5 text-[9px] text-white truncate">
                              {img.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* МОДАЛЬНОЕ ОКНО: ДОБАВИТЬ СЛАЙД (ВСЕ 8 ТИПОВ МАКЕТОВ) */}
      <Dialog open={isAddSlideModalOpen} onOpenChange={setIsAddSlideModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Добавить слайд (8 макетов движка 16:9)</DialogTitle>
            <DialogDescription>
              Выберите тип макета — слайд будет создан со сбалансированной
              структурой и добавлен после текущего.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 max-h-[65vh] overflow-y-auto pr-1">
            {(Object.keys(LAYOUT_LABELS) as SlideLayoutType[]).map(
              (key, idx) => {
                const info = LAYOUT_LABELS[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleAddSlide(key)}
                    className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-3.5 text-left hover:border-violet-500 hover:bg-violet-500/5 transition-all"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs sm:text-sm font-bold">
                        {idx + 1}. {info.label}
                      </span>
                      <Plus className="h-4 w-4 text-violet-500 shrink-0" />
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-snug">
                      {info.description}
                    </p>
                  </button>
                );
              }
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* МОДАЛЬНОЕ ОКНО: ГЕНЕРАЦИЯ / ЗАМЕНА / ЗАГРУЗКА ОРИГИНАЛЬНОГО ФОТО */}
      <Dialog open={isImageModalOpen} onOpenChange={setIsImageModalOpen}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span>
                Управление иллюстрацией слайда
                {currentSlide.layout === "three-cards"
                  ? ` (Карточка #${activeImageSlotIndex + 1})`
                  : ""}
              </span>
              <Badge
                variant="outline"
                className={
                  isImageProviderDemo
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px]"
                    : "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10px]"
                }
              >
                {isImageProviderDemo ? "Режим «Демо»" : "ALEM Text-to-Image"}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              Сгенерируйте новый тематический визуал 16:9 без текста и водяных знаков, загрузите оригинальную фотографию или выберите из галереи.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {currentSlide.layout === "three-cards" && (
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((slotIdx) => (
                  <button
                    key={slotIdx}
                    type="button"
                    onClick={() => setActiveImageSlotIndex(slotIdx)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                      activeImageSlotIndex === slotIdx
                        ? "border-violet-500 bg-violet-600 text-white"
                        : "border-border bg-muted/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Карточка #{slotIdx + 1}
                  </button>
                ))}
              </div>
            )}

            {currentSlide.imageStatus === "historical-guard" ? (
              <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-600 dark:text-amber-300">
                  <Landmark className="h-4 w-4 shrink-0" />
                  <span>Документальный исторический материал</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {currentSlide.historicalGuardReason ||
                    "Генерация вымышленных AI-фотографий реальных исторических событий отключена. Пожалуйста, загрузите подлинное архивное изображение с компьютера или по ссылке."}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-violet-500" />
                    Повторная AI-генерация (16:9)
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {IMAGE_STYLE_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          updatePresentation(presentation.id, {
                            imageStyleMode: m.id,
                          })
                        }
                        className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                          currentImageStyleMode === m.id
                            ? "bg-violet-600 text-white"
                            : "bg-background border border-border/70 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {m.name}
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  value={activeSlotPrompt}
                  maxLength={580}
                  rows={2}
                  placeholder="Уточните промпт для генерации изображения..."
                  onChange={(e) => handleChangeSlotPrompt(e.target.value)}
                  className="text-xs"
                />

                {imageGenError && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-rose-600 dark:text-rose-300 flex items-center justify-between gap-2">
                    <span>{imageGenError}</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleRegenerateSlideImage()}
                    >
                      Повторить
                    </Button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground">
                    {isGeneratingSlideImage
                      ? imageGenProgressMsg || "Генерация..."
                      : imageRateLimitInfo
                      ? `Квота запросов: ${imageRateLimitInfo.usedInLastMinute}/${imageRateLimitInfo.limitPerMinute} в минуту`
                      : "Сохраняется в локальное хранилище и БД"}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isGeneratingSlideImage}
                    onClick={async () => {
                      await handleRegenerateSlideImage();
                    }}
                    className="gap-1.5"
                  >
                    {isGeneratingSlideImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Перегенерировать (AI)
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 transition-colors shrink-0">
                {isUploadingPhoto ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {currentSlide.imageStatus === "historical-guard"
                  ? "Загрузить оригинальное фото"
                  : "Загрузить фото с компьютера"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleLocalPhotoUpload(e, false)}
                  className="hidden"
                />
              </label>

              <div className="flex flex-1 gap-2">
                <Input
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="Или вставьте URL оригинального изображения (https://...)"
                  className="h-9 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!customImageUrl.trim()) return;
                    setSlideImageAtSlot(activeImageSlotIndex, {
                      url: customImageUrl.trim(),
                      provider: "upload",
                      isDemo: false,
                    });
                    setCustomImageUrl("");
                    setIsImageModalOpen(false);
                  }}
                >
                  Применить
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
              {CURATED_AI_IMAGES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSlidePrimaryImage(item.url, item.label);
                    setIsImageModalOpen(false);
                  }}
                  className="group relative aspect-video rounded-xl overflow-hidden border border-border hover:border-violet-500 transition-all"
                >
                  <img
                    src={item.url}
                    alt={item.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 text-left">
                    <div className="text-[10px] font-bold text-white truncate">
                      {item.label}
                    </div>
                    <div className="text-[9px] text-violet-300">
                      {item.category}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* МОДАЛЬНОЕ ОКНО: ЭКСПОРТ */}
      <Dialog open={isExportModalOpen} onOpenChange={setIsExportModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Экспорт презентации (16:9)</DialogTitle>
            <DialogDescription>
              Проект «{presentation.title}» ({slides.length} слайдов, тема{" "}
              {currentStyle.name}). Единый координатный движок гарантирует
              точное совпадение вёрстки с веб-предпросмотром.
            </DialogDescription>
          </DialogHeader>

          {exportActiveFormat && (
            <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />
                  {exportStageLabel}
                </span>
                <span className="font-bold text-violet-500">
                  {exportProgress}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-background/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-sky-500 transition-all duration-200"
                  style={{ width: `${exportProgress}%` }}
                />
              </div>
            </div>
          )}

          {!exportActiveFormat && exportError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 space-y-2 text-xs text-rose-600 dark:text-rose-300">
              <div className="flex items-start gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                <span>{exportError.message}</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleRunExport(exportError.format)}
                className="h-7 text-xs gap-1.5 border-rose-500/40"
              >
                <RefreshCw className="h-3 w-3" />
                Повторить попытку
              </Button>
            </div>
          )}

          <div className="space-y-3 pt-1">
            <button
              type="button"
              disabled={Boolean(exportActiveFormat)}
              onClick={() => handleRunExport("pptx")}
              className="w-full flex items-center justify-between rounded-2xl border border-violet-500/40 bg-violet-500/10 p-4 text-left hover:bg-violet-500/15 disabled:opacity-60 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0 pr-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
                  {exportActiveFormat === "pptx" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold">
                    Скачать PPTX (Microsoft PowerPoint)
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Редактируемый текст, отдельные фигуры, HD-фото и диаграммы PptxGenJS
                  </div>
                  <div className="text-[11px] text-violet-500 font-medium truncate mt-0.5">
                    Файл:{" "}
                    {
                      buildSafePresentationFilename(presentation.title, "pptx")
                        .fullFilename
                    }
                  </div>
                </div>
              </div>
              <Badge variant="glow" className="shrink-0">
                PPTX
              </Badge>
            </button>

            <button
              type="button"
              disabled={Boolean(exportActiveFormat)}
              onClick={() => handleRunExport("pdf")}
              className="w-full flex items-center justify-between rounded-2xl border border-sky-500/40 bg-sky-500/10 p-4 text-left hover:bg-sky-500/15 disabled:opacity-60 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0 pr-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
                  {exportActiveFormat === "pdf" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <FileText className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold">
                    Скачать PDF (Серверный экспорт 16:9)
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Точное визуальное сохранение градиентов, шрифтов и векторных графиков
                  </div>
                  <div className="text-[11px] text-sky-500 font-medium truncate mt-0.5">
                    Файл:{" "}
                    {
                      buildSafePresentationFilename(presentation.title, "pdf")
                        .fullFilename
                    }
                  </div>
                </div>
              </div>
              <Badge variant="secondary" className="shrink-0">
                PDF
              </Badge>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="w-full flex items-center justify-between rounded-2xl border border-border/80 bg-card p-4 text-left hover:border-violet-500/40 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0 pr-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
                  <FileJson className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold">
                    Единая JSON-модель (.json)
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Исходная структура слайдов, метаданных, диаграмм и источников
                  </div>
                </div>
              </div>
              <Badge variant="outline" className="shrink-0">
                JSON
              </Badge>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ПОЛНОЭКРАННЫЙ ПРЕДПРОСМОТР 16:9 */}
      <AnimatePresence>
        {isPreviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-8"
          >
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3">
                <Badge variant="glow">Полноэкранный показ 16:9</Badge>
                <span className="text-sm font-bold truncate max-w-md">
                  {presentation.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400 hidden sm:inline">
                  Клавиши ← → или Пробел для переключения
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPreviewOpen(false)}
                  className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                  Закрыть
                </Button>
              </div>
            </div>

            <div className="my-auto mx-auto w-full max-w-6xl">
              <SlideCanvas
                slide={currentSlide}
                stylePreset={currentStyle}
                fontFamily={presentation.fontFamily}
                imageSource={presentation.imageSource}
                mode="preview"
                slideNumber={activeSlideIndex + 1}
                totalSlides={slides.length}
              />
            </div>

            <div className="flex items-center justify-center gap-4 text-white">
              <Button
                variant="outline"
                size="sm"
                disabled={activeSlideIndex === 0}
                onClick={() =>
                  setActiveSlideIndex((prev) => Math.max(0, prev - 1))
                }
                className="border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" />
                Назад
              </Button>
              <span className="text-sm font-bold">
                Слайд {activeSlideIndex + 1} из {slides.length}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={activeSlideIndex === slides.length - 1}
                onClick={() =>
                  setActiveSlideIndex((prev) =>
                    Math.min(slides.length - 1, prev + 1)
                  )
                }
                className="border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                Вперёд
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
