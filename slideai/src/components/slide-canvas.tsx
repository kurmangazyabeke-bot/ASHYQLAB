"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ImageSourceType,
  PresentationFontId,
  PresentationStyle,
  Slide,
  SlideTextBlock,
} from "@/types/presentation";
import { cn } from "@/lib/utils";
import {
  computeSlideLayout,
  LayoutRectPx,
  SLIDE_HEIGHT_PX,
  SLIDE_WIDTH_PX,
} from "@/lib/layout-engine";
import { SlideChartRenderer } from "@/components/slide-chart";
import {
  Sparkles,
  Image as ImageIcon,
  TrendingUp,
  BookOpen,
  CheckCircle2,
  Landmark,
  Upload,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

interface SlideCanvasProps {
  slide: Slide | Record<string, unknown>;
  stylePreset: PresentationStyle;
  fontFamily?: PresentationFontId;
  imageSource?: ImageSourceType;
  mode?: "thumbnail" | "editor" | "preview";
  slideNumber?: number;
  totalSlides?: number;
  onUpdateSlide?: (updates: Partial<Slide>) => void;
  onRequestImageChange?: (slotIndex?: number) => void;
  onRetrySlideImage?: (slotIndex?: number) => void;
}

function boxStyle(rect: LayoutRectPx): React.CSSProperties {
  return {
    position: "absolute",
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.w}px`,
    height: `${rect.h}px`,
    ...(rect.radiusPx !== undefined ? { borderRadius: `${rect.radiusPx}px` } : {}),
  };
}

export function SlideCanvas({
  slide: rawSlide,
  stylePreset,
  fontFamily,
  imageSource = "ai",
  mode = "preview",
  slideNumber = 1,
  totalSlides = 1,
  onUpdateSlide,
  onRequestImageChange,
  onRetrySlideImage,
}: SlideCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(0.5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setScale(w / SLIDE_WIDTH_PX);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isEditable = mode === "editor" && !!onUpdateSlide;
  const isThumb = mode === "thumbnail";

  // Единый координатный движок (общий для веб-редактора, PPTX и серверного PDF)
  const plan = computeSlideLayout({
    slide: rawSlide,
    styleId: stylePreset.id,
    fontFamily: fontFamily || stylePreset.defaultFont,
    imageSource,
    slideNumber,
    totalSlides,
    showImageErrorSlot: isEditable,
  });

  const { slide, tokens, header, footer, zones } = plan;

  const textHexCss = `#${tokens.textHex}`;
  const subTextHexCss = `#${tokens.subTextHex}`;
  const accentHexCss = `#${tokens.accentHex}`;
  const secondaryAccentCss = `#${tokens.secondaryAccentHex}`;

  const updateTextBlock = (idx: number, patch: Partial<SlideTextBlock>) => {
    if (!onUpdateSlide) return;
    const next = slide.textBlocks.map((b, i) =>
      i === idx ? { ...b, ...patch } : b
    );
    onUpdateSlide({ textBlocks: next });
  };

  const heroBgUrl =
    zones.kind === "hero-photo" && zones.heroImageUrl
      ? zones.heroImageUrl
      : tokens.bgImageUrl;

  const renderDemoBadge = (isDemo?: boolean) => {
    if (!isDemo || isThumb) return null;
    return (
      <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-amber-500/90 text-slate-950 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider shadow-lg">
        <span>Демо</span>
      </div>
    );
  };

  const renderHistoricalArchiveNotice = (
    rect: LayoutRectPx,
    slotIdx = 0,
    compact = false
  ) => (
    <div
      style={{
        ...boxStyle(rect),
        background: tokens.surfaceCss,
        borderColor: `${accentHexCss}66`,
      }}
      className={cn(
        "z-10 border border-dashed flex flex-col items-center justify-center text-center overflow-hidden",
        compact ? "p-3 gap-2" : "p-6 gap-3.5"
      )}
    >
      <div
        className={cn(
          "rounded-2xl flex items-center justify-center shrink-0",
          compact ? "w-9 h-9" : "w-14 h-14"
        )}
        style={{
          backgroundColor: `${accentHexCss}20`,
          color: accentHexCss,
        }}
      >
        <Landmark className={compact ? "w-4 h-4" : "w-7 h-7"} />
      </div>
      <div className="space-y-1 max-w-[340px]">
        <div
          className={cn(
            "font-extrabold leading-snug",
            compact ? "text-[13px]" : "text-[16px]"
          )}
          style={{ color: textHexCss }}
        >
          Документальный исторический материал
        </div>
        {!compact && (
          <p
            className="text-[13px] leading-relaxed line-clamp-3"
            style={{ color: subTextHexCss }}
          >
            {slide.historicalGuardReason ||
              "Вымышленные AI-фотографии реальных исторических событий не генерируются. Загрузите подлинный архивный снимок."}
          </p>
        )}
      </div>
      {isEditable && (
        <button
          type="button"
          onClick={() => onRequestImageChange?.(slotIdx)}
          className={cn(
            "inline-flex items-center gap-2 rounded-xl font-bold transition shadow-md",
            compact ? "px-3 py-1.5 text-[11.5px]" : "px-4 py-2.5 text-[13px]"
          )}
          style={{
            backgroundColor: accentHexCss,
            color: "#09090B",
          }}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Загрузить оригинал</span>
        </button>
      )}
    </div>
  );

  const renderVisualFrame = (
    rect: LayoutRectPx,
    img: Slide["images"][number] | undefined,
    isHistGuard: boolean,
    slotIdx = 0,
    compact = false
  ) => {
    if (img && img.url) {
      return (
        <div
          style={{
            ...boxStyle(rect),
            borderColor: tokens.borderCss,
          }}
          className="z-10 overflow-hidden shadow-2xl border group"
        >
          {renderDemoBadge(img.isDemo)}
          <img
            src={img.url}
            alt={img.alt || slide.title}
            className={cn(
              "w-full h-full object-center transition-transform duration-500",
              img.fit === "contain" ? "object-contain bg-black/20" : "object-cover"
            )}
          />
          {img.caption && !compact && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 py-3">
              <p className="text-[12.5px] font-medium text-white/90 truncate">
                {img.caption}
              </p>
            </div>
          )}
          {isEditable && (
            <button
              type="button"
              onClick={() => onRequestImageChange?.(slotIdx)}
              className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 text-white font-semibold text-[14px]"
            >
              <ImageIcon className={compact ? "w-5 h-5" : "w-7 h-7"} />
              <span>
                {compact ? `Слот #${slotIdx + 1}` : "Перегенерировать / Заменить"}
              </span>
            </button>
          )}
        </div>
      );
    }

    if (isHistGuard) {
      return renderHistoricalArchiveNotice(rect, slotIdx, compact);
    }

    if (isEditable && slide.imageStatus === "error") {
      return (
        <div
          style={{
            ...boxStyle(rect),
            background: tokens.surfaceCss,
            borderColor: "rgba(244, 63, 94, 0.45)",
          }}
          className={cn(
            "z-10 border border-dashed flex flex-col items-center justify-center text-center overflow-hidden",
            compact ? "p-3 gap-2" : "p-6 gap-3.5"
          )}
        >
          <div
            className={cn(
              "rounded-2xl flex items-center justify-center shrink-0 bg-rose-500/15 text-rose-500",
              compact ? "w-9 h-9" : "w-14 h-14"
            )}
          >
            <AlertTriangle className={compact ? "w-4 h-4" : "w-7 h-7"} />
          </div>
          <div className="space-y-1 max-w-[320px]">
            <div
              className={cn(
                "font-extrabold leading-snug",
                compact ? "text-[13px]" : "text-[16px]"
              )}
              style={{ color: textHexCss }}
            >
              Не удалось создать изображение
            </div>
            {!compact && (
              <p
                className="text-[13px] leading-relaxed"
                style={{ color: subTextHexCss }}
              >
                Остальные слайды сохранены. Повторите генерацию изображения для этого слайда.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              onRetrySlideImage
                ? onRetrySlideImage(slotIdx)
                : onRequestImageChange?.(slotIdx)
            }
            className={cn(
              "inline-flex items-center gap-2 rounded-xl font-bold transition shadow-md",
              compact ? "px-3 py-1.5 text-[11.5px]" : "px-4 py-2.5 text-[13px]"
            )}
            style={{
              backgroundColor: accentHexCss,
              color: "#09090B",
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Повторить генерацию</span>
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative w-full aspect-video overflow-hidden select-none",
        isThumb ? "rounded-lg border shadow-sm" : "rounded-2xl border shadow-2xl"
      )}
      style={{
        borderColor: tokens.borderCss,
        backgroundColor: `#${tokens.bgHex}`,
      }}
    >
      {/* ФИКСИРОВАННАЯ СЦЕНА 1280×720 НА ЕДИНОЙ КООРДИНАТНОЙ СЕТКЕ С PPTX И PDF */}
      <div
        className={cn(
          "absolute top-0 left-0 origin-top-left overflow-hidden",
          isThumb && "pointer-events-none"
        )}
        style={{
          width: `${SLIDE_WIDTH_PX}px`,
          height: `${SLIDE_HEIGHT_PX}px`,
          transform: `scale(${scale})`,
          fontFamily: tokens.cssFontFamily,
          background: tokens.bgCss,
          color: textHexCss,
        }}
      >
        {/* ФОНОВОЕ ФОТО ДЛЯ HERO-PHOTO ИЛИ ПОЛЬЗОВАТЕЛЬСКОГО ФОНА */}
        {heroBgUrl ? (
          <>
            <img
              src={heroBgUrl}
              alt={slide.title}
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `linear-gradient(180deg, rgba(7,11,25,0.38) 0%, rgba(7,11,25,${tokens.overlayOpacity}) 52%, rgba(7,11,25,0.92) 100%)`,
              }}
            />
          </>
        ) : (
          <>
            <div
              className="pointer-events-none absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full blur-[110px] opacity-20"
              style={{ backgroundColor: accentHexCss }}
            />
            <div
              className="pointer-events-none absolute -bottom-36 -left-28 w-[360px] h-[360px] rounded-full blur-[100px] opacity-15"
              style={{ backgroundColor: secondaryAccentCss }}
            />
          </>
        )}

        {/* 1. ВЕРХНИЙ КОЛОНТИТУЛ (РУБРИКАТОР + СЧЁТЧИК) */}
        <div
          style={{
            ...boxStyle(header.badgePill),
            backgroundColor: `${accentHexCss}22`,
            border: `1px solid ${accentHexCss}55`,
            color: heroBgUrl ? "#FFFFFF" : accentHexCss,
            fontSize: `${header.badgeFontPx}px`,
          }}
          className="z-10 flex items-center gap-2 px-4 font-bold uppercase tracking-wider overflow-hidden"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          {isEditable ? (
            <input
              type="text"
              maxLength={55}
              value={slide.badge || ""}
              onChange={(e) => onUpdateSlide({ badge: e.target.value })}
              className="bg-transparent outline-none border-none w-full truncate font-bold uppercase tracking-wider"
              style={{ color: "inherit" }}
            />
          ) : (
            <span className="truncate">{header.badgeText}</span>
          )}
        </div>

        {/* Дополнительные кнопки hero-photo рядом со счётчиком */}
        {!isThumb && slide.layout === "hero-photo" && (
          <div
            style={{
              position: "absolute",
              right: `${SLIDE_WIDTH_PX - header.counterPill.x + 12}px`,
              top: `${header.counterPill.y}px`,
              height: `${header.counterPill.h}px`,
            }}
            className="z-20 flex items-center gap-2.5"
          >
            {slide.images?.[0]?.isDemo && (
              <span className="inline-flex items-center rounded-full bg-amber-500/90 text-slate-950 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider">
                Демо-фон
              </span>
            )}
            {isEditable && (
              <button
                type="button"
                onClick={() => onRequestImageChange?.(0)}
                className="inline-flex items-center gap-1.5 rounded-full bg-black/65 hover:bg-black/85 text-white border border-white/25 px-3.5 py-1 text-[12px] font-semibold transition"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                {zones.kind === "hero-photo" && zones.isHistoricalGuard
                  ? "Загрузить архивное фото"
                  : "Сменить фото фона"}
              </button>
            )}
          </div>
        )}

        <div
          style={{
            ...boxStyle(header.counterPill),
            color: heroBgUrl ? "#E2E8F0" : subTextHexCss,
            backgroundColor: tokens.effectiveIsDark
              ? "rgba(255,255,255,0.06)"
              : "rgba(15,23,42,0.05)",
            border: `1px solid ${tokens.borderCss}`,
            fontSize: `${header.counterFontPx}px`,
          }}
          className="z-10 flex items-center justify-center font-bold tracking-wide"
        >
          {header.counterText}
        </div>

        {/* 2. ЦЕНТРАЛЬНЫЕ ЗОНЫ ПО ЕДИНЫМ КООРДИНАТАМ МАКЕТОВ */}

        {/* МАКЕТ 1: TITLE */}
        {zones.kind === "title" && (
          <>
            <div
              style={{
                ...boxStyle(zones.accentBar),
                backgroundColor: accentHexCss,
              }}
              className="z-10"
            />

            <div style={boxStyle(zones.titleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <textarea
                  value={slide.title}
                  maxLength={115}
                  rows={3}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full h-full resize-none bg-transparent outline-none rounded-xl p-1 -ml-1 border border-transparent hover:border-white/20 focus:border-sky-400 font-extrabold leading-[1.12]"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                />
              ) : (
                <h1
                  className="font-extrabold leading-[1.12] line-clamp-3"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                >
                  {slide.title}
                </h1>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <textarea
                  value={slide.subtitle}
                  maxLength={170}
                  rows={2}
                  onChange={(e) => onUpdateSlide({ subtitle: e.target.value })}
                  placeholder="Добавьте подзаголовок презентации..."
                  className="w-full h-full resize-none bg-transparent outline-none rounded-xl p-1 -ml-1 border border-transparent hover:border-white/20 focus:border-sky-400 leading-[1.42]"
                  style={{
                    color: subTextHexCss,
                    fontSize: `${zones.subtitleFontPx}px`,
                  }}
                />
              ) : (
                <p
                  className="leading-[1.42] line-clamp-2"
                  style={{
                    color: subTextHexCss,
                    fontSize: `${zones.subtitleFontPx}px`,
                  }}
                >
                  {slide.subtitle}
                </p>
              )}
            </div>

            {zones.accentCards.map((ac) => (
              <React.Fragment key={`title-ac-${ac.blockIndex}`}>
                <div
                  style={{
                    ...boxStyle(ac.card),
                    background: tokens.surfaceCss,
                    border: `1px solid ${tokens.borderCss}`,
                  }}
                  className="z-10"
                />
                <div
                  style={{
                    ...boxStyle(ac.dot),
                    backgroundColor: accentHexCss,
                  }}
                  className="z-10"
                />
                <div style={boxStyle(ac.headingBox)} className="z-10 overflow-hidden flex items-center">
                  {isEditable ? (
                    <input
                      type="text"
                      maxLength={45}
                      value={ac.headingText}
                      onChange={(e) =>
                        updateTextBlock(ac.blockIndex, { heading: e.target.value })
                      }
                      className="bg-transparent outline-none text-[15.5px] font-bold w-full truncate"
                      style={{ color: textHexCss }}
                    />
                  ) : (
                    <span
                      className="text-[15.5px] font-bold truncate"
                      style={{ color: textHexCss }}
                    >
                      {ac.headingText}
                    </span>
                  )}
                </div>
                <div style={boxStyle(ac.bodyBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <textarea
                      rows={4}
                      maxLength={120}
                      value={ac.bodyText}
                      onChange={(e) =>
                        updateTextBlock(ac.blockIndex, { content: e.target.value })
                      }
                      className="w-full h-full resize-none bg-transparent outline-none text-[13.5px] leading-snug"
                      style={{ color: subTextHexCss }}
                    />
                  ) : (
                    <p
                      className="text-[13.5px] leading-snug line-clamp-4"
                      style={{ color: subTextHexCss }}
                    >
                      {ac.bodyText}
                    </p>
                  )}
                </div>
              </React.Fragment>
            ))}

            {zones.visualFrame &&
              renderVisualFrame(
                zones.visualFrame,
                zones.primaryImage,
                zones.isHistoricalGuard,
                0,
                false
              )}
          </>
        )}

        {/* МАКЕТЫ 2 И 3: TEXT-IMAGE / IMAGE-TEXT */}
        {zones.kind === "split" && (
          <>
            <div style={boxStyle(zones.titleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={95}
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full bg-transparent outline-none rounded-lg px-1 -ml-1 border border-transparent hover:border-white/20 focus:border-sky-400 font-extrabold leading-[1.15]"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                />
              ) : (
                <h2
                  className="font-extrabold leading-[1.15] line-clamp-2"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                >
                  {slide.title}
                </h2>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={135}
                  value={slide.subtitle}
                  onChange={(e) => onUpdateSlide({ subtitle: e.target.value })}
                  placeholder="Краткий подзаголовок слайда..."
                  className="w-full bg-transparent outline-none"
                  style={{
                    color: subTextHexCss,
                    fontSize: `${zones.subtitleFontPx}px`,
                  }}
                />
              ) : (
                <p
                  className="leading-snug line-clamp-1"
                  style={{
                    color: subTextHexCss,
                    fontSize: `${zones.subtitleFontPx}px`,
                  }}
                >
                  {slide.subtitle}
                </p>
              )}
            </div>

            {zones.cards.map((c) => (
              <React.Fragment key={`split-card-${c.blockIndex}`}>
                <div
                  style={{
                    ...boxStyle(c.card),
                    background: tokens.surfaceCss,
                    border: `1px solid ${tokens.borderCss}`,
                  }}
                  className="z-10"
                />
                <div
                  style={{
                    ...boxStyle(c.badgeBox),
                    backgroundColor: `${accentHexCss}22`,
                    color: accentHexCss,
                    border: `1px solid ${accentHexCss}44`,
                  }}
                  className="z-10 flex items-center justify-center text-[13.5px] font-extrabold overflow-hidden"
                >
                  {c.badgeText.slice(0, 4)}
                </div>
                <div style={boxStyle(c.headingBox)} className="z-10 overflow-hidden flex items-center">
                  {isEditable ? (
                    <input
                      type="text"
                      maxLength={65}
                      value={c.headingText}
                      onChange={(e) =>
                        updateTextBlock(c.blockIndex, { heading: e.target.value })
                      }
                      className="w-full bg-transparent outline-none text-[17px] font-bold truncate"
                      style={{ color: textHexCss }}
                    />
                  ) : (
                    <h3
                      className="text-[17px] font-bold truncate"
                      style={{ color: textHexCss }}
                    >
                      {c.headingText}
                    </h3>
                  )}
                </div>
                <div style={boxStyle(c.bodyBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <textarea
                      rows={3}
                      maxLength={165}
                      value={c.bodyText}
                      onChange={(e) =>
                        updateTextBlock(c.blockIndex, { content: e.target.value })
                      }
                      className="w-full h-full resize-none bg-transparent outline-none text-[14px] leading-[1.4]"
                      style={{ color: subTextHexCss }}
                    />
                  ) : (
                    <p
                      className="text-[14px] leading-[1.4] line-clamp-3"
                      style={{ color: subTextHexCss }}
                    >
                      {c.bodyText}
                    </p>
                  )}
                </div>
              </React.Fragment>
            ))}

            {zones.visualFrame &&
              renderVisualFrame(
                zones.visualFrame,
                zones.primaryImage,
                zones.isHistoricalGuard,
                0,
                false
              )}
          </>
        )}

        {/* МАКЕТ 4: HERO-PHOTO */}
        {zones.kind === "hero-photo" && (
          <>
            {zones.isHistoricalGuard && !isThumb && (
              <div
                style={{
                  position: "absolute",
                  left: "56px",
                  top: "212px",
                  maxWidth: "820px",
                }}
                className="z-10 inline-flex items-center gap-3 rounded-2xl bg-amber-500/20 border border-amber-400/40 px-4 py-2.5 text-amber-100 text-[13px]"
              >
                <Landmark className="w-4 h-4 shrink-0 text-amber-300" />
                <span className="truncate">
                  Вымышленное историческое фото заблокировано. Нажмите «Загрузить архивное фото» для подлинного снимка.
                </span>
              </div>
            )}

            {isEditable && slide.imageStatus === "error" && !zones.isHistoricalGuard && (
              <div
                style={{
                  position: "absolute",
                  left: "56px",
                  top: "208px",
                  maxWidth: "860px",
                }}
                className="z-10 inline-flex items-center gap-3 rounded-2xl bg-rose-500/25 border border-rose-400/50 px-4 py-2 text-rose-100 text-[13px]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-300" />
                <span className="truncate">
                  Не удалось сгенерировать фоновое изображение для этого слайда.
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onRetrySlideImage
                      ? onRetrySlideImage(0)
                      : onRequestImageChange?.(0)
                  }
                  className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-white text-slate-950 px-3 py-1 font-bold text-[12px] shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Повторить генерацию
                </button>
              </div>
            )}

            <div
              style={boxStyle(zones.titleBox)}
              className="z-10 flex flex-col justify-end overflow-hidden"
            >
              {isEditable ? (
                <textarea
                  rows={2}
                  maxLength={105}
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full resize-none bg-transparent outline-none font-extrabold leading-[1.12] text-white drop-shadow-md"
                  style={{ fontSize: `${zones.titleFontPx}px` }}
                />
              ) : (
                <h2
                  className="font-extrabold leading-[1.12] line-clamp-2 text-white drop-shadow-md"
                  style={{ fontSize: `${zones.titleFontPx}px` }}
                >
                  {slide.title}
                </h2>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <textarea
                  rows={2}
                  maxLength={165}
                  value={slide.subtitle}
                  onChange={(e) => onUpdateSlide({ subtitle: e.target.value })}
                  className="w-full h-full resize-none bg-transparent outline-none leading-[1.42] text-slate-200"
                  style={{ fontSize: `${zones.subtitleFontPx}px` }}
                />
              ) : (
                <p
                  className="leading-[1.42] line-clamp-2 text-slate-200"
                  style={{ fontSize: `${zones.subtitleFontPx}px` }}
                >
                  {slide.subtitle}
                </p>
              )}
            </div>

            {zones.focusCard && (
              <>
                <div
                  style={boxStyle(zones.focusCard.card)}
                  className="z-10 bg-white/12 backdrop-blur-md border border-white/20"
                />
                <div
                  style={{
                    ...boxStyle(zones.focusCard.badgeBox),
                    backgroundColor: accentHexCss,
                    color: "#09090B",
                  }}
                  className="z-10 flex items-center justify-center text-[12px] font-extrabold uppercase tracking-wider px-2 truncate"
                >
                  {zones.focusCard.badgeText}
                </div>
                <div
                  style={boxStyle(zones.focusCard.headingBox)}
                  className="z-10 flex items-center overflow-hidden"
                >
                  <span className="text-[16.5px] font-bold text-white truncate">
                    {zones.focusCard.headingText}
                  </span>
                </div>
                <div
                  style={boxStyle(zones.focusCard.bodyBox)}
                  className="z-10 overflow-hidden"
                >
                  <p className="text-[14px] text-slate-200 line-clamp-2 leading-snug">
                    {zones.focusCard.bodyText}
                  </p>
                </div>
              </>
            )}
          </>
        )}

        {/* МАКЕТ 5: THREE-CARDS */}
        {zones.kind === "three-cards" && (
          <>
            <div style={boxStyle(zones.titleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={95}
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full bg-transparent outline-none font-extrabold leading-[1.15]"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                />
              ) : (
                <h2
                  className="font-extrabold leading-[1.15] line-clamp-2"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                >
                  {slide.title}
                </h2>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              <p
                className="line-clamp-1"
                style={{
                  color: subTextHexCss,
                  fontSize: `${zones.subtitleFontPx}px`,
                }}
              >
                {slide.subtitle}
              </p>
            </div>

            {zones.cards.map((card) => (
              <React.Fragment key={`three-card-${card.slotIndex}`}>
                <div
                  style={{
                    ...boxStyle(card.card),
                    background: tokens.surfaceCss,
                    border: `1px solid ${tokens.borderCss}`,
                  }}
                  className="z-10 overflow-hidden"
                >
                  <div
                    className="w-full h-[6px]"
                    style={{ backgroundColor: `#${card.stripeColorHex}` }}
                  />
                </div>

                {card.imageFrame &&
                  renderVisualFrame(
                    card.imageFrame,
                    card.image,
                    card.isHistoricalSlot,
                    card.slotIndex,
                    true
                  )}

                <div
                  style={{
                    ...boxStyle(card.badgeBox),
                    backgroundColor: `${accentHexCss}1F`,
                    color: accentHexCss,
                  }}
                  className="z-10 flex items-center px-2.5 text-[11.5px] font-extrabold uppercase tracking-wider truncate"
                >
                  {card.badgeText}
                </div>

                <div style={boxStyle(card.headingBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <input
                      type="text"
                      maxLength={52}
                      value={card.headingText}
                      onChange={(e) =>
                        updateTextBlock(card.slotIndex, { heading: e.target.value })
                      }
                      className="w-full bg-transparent outline-none font-extrabold leading-snug"
                      style={{
                        color: textHexCss,
                        fontSize: `${card.headingFontPx}px`,
                      }}
                    />
                  ) : (
                    <h3
                      className="font-extrabold leading-snug line-clamp-2"
                      style={{
                        color: textHexCss,
                        fontSize: `${card.headingFontPx}px`,
                      }}
                    >
                      {card.headingText}
                    </h3>
                  )}
                </div>

                <div style={boxStyle(card.bodyBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <textarea
                      rows={card.imageFrame ? 4 : 6}
                      maxLength={190}
                      value={card.bodyText}
                      onChange={(e) =>
                        updateTextBlock(card.slotIndex, { content: e.target.value })
                      }
                      className="w-full h-full resize-none bg-transparent outline-none leading-[1.44]"
                      style={{
                        color: subTextHexCss,
                        fontSize: `${card.bodyFontPx}px`,
                      }}
                    />
                  ) : (
                    <p
                      className={cn(
                        "leading-[1.44]",
                        card.imageFrame ? "line-clamp-4" : "line-clamp-6"
                      )}
                      style={{
                        color: subTextHexCss,
                        fontSize: `${card.bodyFontPx}px`,
                      }}
                    >
                      {card.bodyText}
                    </p>
                  )}
                </div>

                <div
                  style={{
                    position: "absolute",
                    left: `${card.card.x + 18}px`,
                    top: `${card.footerDividerY}px`,
                    width: `${card.card.w - 36}px`,
                    height: "1px",
                    backgroundColor: tokens.borderCss,
                  }}
                  className="z-10"
                />

                <div
                  style={{
                    ...boxStyle(card.moduleBox),
                    color: accentHexCss,
                  }}
                  className="z-10 flex items-center justify-between text-[12px] font-bold"
                >
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Модуль 0{card.slotIndex + 1}</span>
                  </div>
                  {isEditable && !card.imageFrame && (
                    <button
                      type="button"
                      onClick={() => onRequestImageChange?.(card.slotIndex)}
                      className="text-[11px] opacity-75 hover:opacity-100 underline"
                    >
                      + Иллюстрация
                    </button>
                  )}
                </div>
              </React.Fragment>
            ))}
          </>
        )}

        {/* МАКЕТ 6: TIMELINE */}
        {zones.kind === "timeline" && (
          <>
            <div style={boxStyle(zones.titleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={95}
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full bg-transparent outline-none font-extrabold leading-[1.15]"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                />
              ) : (
                <h2
                  className="font-extrabold leading-[1.15] line-clamp-2"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                >
                  {slide.title}
                </h2>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              <p
                className="line-clamp-1"
                style={{
                  color: subTextHexCss,
                  fontSize: `${zones.subtitleFontPx}px`,
                }}
              >
                {slide.subtitle}
              </p>
            </div>

            <div
              style={{
                ...boxStyle(zones.trackBg),
                backgroundColor: tokens.effectiveIsDark
                  ? "rgba(255,255,255,0.14)"
                  : "rgba(15,23,42,0.12)",
              }}
              className="z-10"
            />
            <div
              style={{
                ...boxStyle(zones.trackActive),
                backgroundColor: accentHexCss,
              }}
              className="z-10"
            />

            {zones.steps.map((step) => (
              <React.Fragment key={`tl-step-${step.stepIndex}`}>
                <div
                  style={{
                    ...boxStyle(step.trackNodeDot),
                    backgroundColor: accentHexCss,
                    border: `2px solid #${tokens.bgHex}`,
                  }}
                  className="z-10"
                />
                <div
                  style={{
                    ...boxStyle(step.card),
                    background: tokens.surfaceCss,
                    border: `1px solid ${tokens.borderCss}`,
                  }}
                  className="z-10"
                />
                <div
                  style={{
                    ...boxStyle(step.badgeBox),
                    backgroundColor: `${accentHexCss}22`,
                    color: accentHexCss,
                  }}
                  className="z-10 flex items-center px-2.5 text-[11.5px] font-extrabold uppercase tracking-wider truncate"
                >
                  {step.badgeText}
                </div>
                <div
                  style={{
                    ...boxStyle(step.circleBox),
                    backgroundColor: accentHexCss,
                    color: "#09090B",
                  }}
                  className="z-10 flex items-center justify-center text-[12px] font-bold"
                >
                  {step.stepNumberText}
                </div>
                <div style={boxStyle(step.headingBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <input
                      type="text"
                      maxLength={48}
                      value={step.headingText}
                      onChange={(e) =>
                        updateTextBlock(step.stepIndex, { heading: e.target.value })
                      }
                      className="w-full bg-transparent outline-none text-[18px] font-extrabold leading-snug"
                      style={{ color: textHexCss }}
                    />
                  ) : (
                    <h3
                      className="text-[18px] font-extrabold leading-snug line-clamp-2"
                      style={{ color: textHexCss }}
                    >
                      {step.headingText}
                    </h3>
                  )}
                </div>
                <div style={boxStyle(step.bodyBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <textarea
                      rows={6}
                      maxLength={160}
                      value={step.bodyText}
                      onChange={(e) =>
                        updateTextBlock(step.stepIndex, { content: e.target.value })
                      }
                      className="w-full h-full resize-none bg-transparent outline-none text-[14px] leading-[1.45]"
                      style={{ color: subTextHexCss }}
                    />
                  ) : (
                    <p
                      className="text-[14px] leading-[1.45] line-clamp-6"
                      style={{ color: subTextHexCss }}
                    >
                      {step.bodyText}
                    </p>
                  )}
                </div>
              </React.Fragment>
            ))}
          </>
        )}

        {/* МАКЕТ 7: CHART-STATS */}
        {zones.kind === "chart-stats" && (
          <>
            <div style={boxStyle(zones.titleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={95}
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full bg-transparent outline-none font-extrabold leading-[1.15]"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                />
              ) : (
                <h2
                  className="font-extrabold leading-[1.15] line-clamp-2"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                >
                  {slide.title}
                </h2>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              <p
                className="line-clamp-1"
                style={{
                  color: subTextHexCss,
                  fontSize: `${zones.subtitleFontPx}px`,
                }}
              >
                {slide.subtitle}
              </p>
            </div>

            <div style={boxStyle(zones.chartCard)} className="z-10">
              <SlideChartRenderer
                chart={zones.chart}
                palette={tokens.chartPaletteHex.map((c) => `#${c}`)}
                textHex={textHexCss}
                subTextHex={subTextHexCss}
                surfaceCss={tokens.surfaceCss}
                borderCss={tokens.borderCss}
                isDark={tokens.effectiveIsDark}
              />
            </div>

            {zones.statCards.map((st, sIdx) => (
              <React.Fragment key={`stat-card-${sIdx}`}>
                <div
                  style={{
                    ...boxStyle(st.card),
                    background: tokens.surfaceCss,
                    border: `1px solid ${tokens.borderCss}`,
                  }}
                  className="z-10"
                />
                <div
                  style={{
                    ...boxStyle(st.labelBox),
                    color: subTextHexCss,
                  }}
                  className="z-10 flex items-center text-[13px] font-semibold truncate"
                >
                  {st.labelText}
                </div>
                <div
                  style={{
                    ...boxStyle(st.valueBox),
                    color: `#${st.valueColorHex}`,
                  }}
                  className="z-10 flex items-center text-[27px] font-extrabold leading-none truncate"
                >
                  {st.valueText}
                </div>
                {st.trendPill && st.trendText && (
                  <div
                    style={{
                      ...boxStyle(st.trendPill),
                      backgroundColor: `${accentHexCss}1A`,
                      color: accentHexCss,
                    }}
                    className="z-10 flex items-center justify-center gap-1 px-2 text-[11.5px] font-bold truncate"
                  >
                    <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{st.trendText}</span>
                  </div>
                )}
              </React.Fragment>
            ))}

            {zones.insightCard && (
              <>
                <div
                  style={{
                    ...boxStyle(zones.insightCard.card),
                    backgroundColor: `${accentHexCss}14`,
                    border: `1px solid ${accentHexCss}40`,
                  }}
                  className="z-10"
                />
                <div
                  style={boxStyle(zones.insightCard.textBox)}
                  className="z-10 flex items-center overflow-hidden"
                >
                  <p
                    className="text-[13.5px] font-medium leading-snug line-clamp-3"
                    style={{ color: textHexCss }}
                  >
                    {zones.insightCard.text}
                  </p>
                </div>
              </>
            )}
          </>
        )}

        {/* МАКЕТ 8: CLOSING */}
        {zones.kind === "closing" && (
          <>
            <div
              style={{
                ...boxStyle(zones.bannerCard),
                background: `linear-gradient(135deg, ${accentHexCss}24 0%, ${tokens.surfaceCss} 100%)`,
                border: `1px solid ${accentHexCss}45`,
              }}
              className="z-10"
            />

            <div style={boxStyle(zones.titleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={95}
                  value={slide.title}
                  onChange={(e) => onUpdateSlide({ title: e.target.value })}
                  className="w-full bg-transparent outline-none font-extrabold leading-tight"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                />
              ) : (
                <h2
                  className="font-extrabold leading-tight line-clamp-2"
                  style={{
                    color: textHexCss,
                    fontSize: `${zones.titleFontPx}px`,
                  }}
                >
                  {slide.title}
                </h2>
              )}
            </div>

            <div style={boxStyle(zones.subtitleBox)} className="z-10 overflow-hidden">
              {isEditable ? (
                <input
                  type="text"
                  maxLength={145}
                  value={slide.subtitle}
                  onChange={(e) => onUpdateSlide({ subtitle: e.target.value })}
                  className="w-full bg-transparent outline-none"
                  style={{
                    color: subTextHexCss,
                    fontSize: `${zones.subtitleFontPx}px`,
                  }}
                />
              ) : (
                <p
                  className="line-clamp-2 leading-snug"
                  style={{
                    color: subTextHexCss,
                    fontSize: `${zones.subtitleFontPx}px`,
                  }}
                >
                  {slide.subtitle}
                </p>
              )}
            </div>

            {zones.visualFrame &&
              renderVisualFrame(
                zones.visualFrame,
                zones.primaryImage,
                zones.isHistoricalGuard,
                0,
                true
              )}

            {zones.stepCards.map((st) => (
              <React.Fragment key={`closing-step-${st.stepIndex}`}>
                <div
                  style={{
                    ...boxStyle(st.card),
                    background: tokens.surfaceCss,
                    border: `1px solid ${tokens.borderCss}`,
                  }}
                  className="z-10"
                />
                <div
                  style={{
                    ...boxStyle(st.badgeBox),
                    backgroundColor: `${accentHexCss}20`,
                    color: accentHexCss,
                  }}
                  className="z-10 flex items-center px-2.5 text-[11px] font-extrabold uppercase tracking-wider truncate"
                >
                  {st.badgeText}
                </div>
                <div style={boxStyle(st.headingBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <input
                      type="text"
                      maxLength={50}
                      value={st.headingText}
                      onChange={(e) =>
                        updateTextBlock(st.stepIndex, { heading: e.target.value })
                      }
                      className="w-full bg-transparent outline-none text-[19.5px] font-extrabold"
                      style={{ color: textHexCss }}
                    />
                  ) : (
                    <h3
                      className="text-[19.5px] font-extrabold line-clamp-2 leading-snug"
                      style={{ color: textHexCss }}
                    >
                      {st.headingText}
                    </h3>
                  )}
                </div>
                <div style={boxStyle(st.bodyBox)} className="z-10 overflow-hidden">
                  {isEditable ? (
                    <textarea
                      rows={4}
                      maxLength={150}
                      value={st.bodyText}
                      onChange={(e) =>
                        updateTextBlock(st.stepIndex, { content: e.target.value })
                      }
                      className="w-full h-full resize-none bg-transparent outline-none text-[14.5px] leading-relaxed"
                      style={{ color: subTextHexCss }}
                    />
                  ) : (
                    <p
                      className="text-[14.5px] leading-relaxed line-clamp-4"
                      style={{ color: subTextHexCss }}
                    >
                      {st.bodyText}
                    </p>
                  )}
                </div>
              </React.Fragment>
            ))}
          </>
        )}

        {/* 3. НИЖНИЙ КОЛОНТИТУЛ (ЕДИНАЯ ЛИНИЯ + ИСТОЧНИКИ + ПАСПОРТ ФОРМАТА) */}
        <div
          style={{
            ...boxStyle(footer.dividerLine),
            backgroundColor: heroBgUrl
              ? "rgba(255,255,255,0.18)"
              : tokens.borderCss,
          }}
          className="z-10"
        />

        <div
          style={{
            ...boxStyle(footer.sourceBox),
            color: heroBgUrl ? "rgba(226,232,240,0.88)" : subTextHexCss,
            fontSize: `${footer.fontPx}px`,
          }}
          className="z-10 flex items-center gap-2 truncate"
        >
          <BookOpen className="w-3.5 h-3.5 shrink-0 opacity-80" />
          <span className="truncate">{footer.sourceText}</span>
        </div>

        <div
          style={{
            ...boxStyle(footer.passportBox),
            color: heroBgUrl ? "rgba(226,232,240,0.88)" : subTextHexCss,
            fontSize: `${footer.fontPx}px`,
          }}
          className="z-10 flex items-center justify-end font-semibold tracking-wide opacity-85"
        >
          {footer.passportText}
        </div>
      </div>
    </div>
  );
}
