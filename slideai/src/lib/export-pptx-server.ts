import PptxGenJS from "pptxgenjs";
import { Presentation } from "@/types/presentation";
import { normalizePresentation } from "@/lib/presentation-engine";
import {
  blendHexOverBg,
  cleanHex6,
  computeSlideLayout,
  pxToPt,
  rectToIn,
} from "@/lib/layout-engine";
import {
  renderImageSlotForPptx,
  renderThemeBackdropDataUrl,
} from "@/lib/export-image-resolver";

/**
 * Серверный генератор редактируемого документа Microsoft PowerPoint (.pptx) на базе PptxGenJS
 * и единого координатного движка макетов (computeSlideLayout, 1280×720 ↔ 10×5.625 дюймов, строго 16:9).
 *
 * Гарантирует:
 * - Формат всех слайдов строго 16:9 (LAYOUT_16x9)
 * - Полную редактируемость всех заголовков, подзаголовков, карточек, бейджей и колонтитулов
 * - Заголовки, фигуры, изображения и векторные диаграммы экспортируются как отдельные нативные объекты PowerPoint
 * - Высокое разрешение изображений (2x Retina) без искажений пропорций
 * - Полную совместимость с Microsoft PowerPoint (чистый OOXML без предупреждений о восстановлении)
 */
export async function generatePptxBuffer(
  rawPresentation: Presentation | Record<string, unknown>
): Promise<Buffer> {
  const presentation = normalizePresentation(
    rawPresentation as Record<string, unknown>
  );

  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9"; // 10.0 × 5.625 inches (строго 16:9)
  pptx.title = presentation.title.slice(0, 120);
  pptx.subject = (presentation.topic || presentation.title).slice(0, 180);
  pptx.author = "SlideAI Presentation Engine";
  pptx.company = "SlideAI";

  // Кэшируем фоновые градиенты тем, чтобы не рендерить одинаковый фон повторно для каждого слайда
  const backdropCache = new Map<string, string>();
  const totalSlides = presentation.slides.length;

  for (let idx = 0; idx < totalSlides; idx++) {
    const rawSlide = presentation.slides[idx];
    const layoutPlan = computeSlideLayout({
      slide: rawSlide,
      styleId: presentation.styleId,
      fontFamily: presentation.fontFamily,
      imageSource: presentation.imageSource,
      presentationTitle: presentation.title,
      slideNumber: idx + 1,
      totalSlides,
    });

    const { slide, tokens, header, footer, zones } = layoutPlan;
    const s = pptx.addSlide();
    const fontFace = tokens.pptxFontFace;

    // Заметки докладчика (редактируемые в панели заметок PowerPoint)
    if (slide.speakerNotes && slide.speakerNotes.trim()) {
      s.addNotes(slide.speakerNotes.trim());
    }

    // 0. Оформление фона холста 16:9
    if (zones.kind === "hero-photo" && zones.heroImageUrl) {
      s.background = { color: "070B19" };
      const fullBleedImg = await renderImageSlotForPptx({
        url: zones.heroImageUrl,
        widthPx: 1280,
        heightPx: 720,
        radiusPx: 0,
        fit: "cover",
        isDark: true,
        scaleFactor: 1.5, // 1920×1080 Full HD
      });
      if (fullBleedImg) {
        s.addImage({
          data: fullBleedImg,
          x: 0,
          y: 0,
          w: 10,
          h: 5.625,
        });
      }
      // Полупрозрачная кинематографичная вуаль для идеальной читаемости белого текста (отдельный объект-фигура)
      const transparencyPct = Math.round(
        Math.max(15, Math.min(72, (1 - tokens.overlayOpacity) * 100))
      );
      s.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 10,
        h: 5.625,
        fill: { color: "070B19", transparency: transparencyPct },
        line: { color: "070B19", transparency: 100, width: 0 },
      });
    } else if (tokens.bgImageUrl) {
      s.background = { color: tokens.bgHex };
      const customBgData = await renderImageSlotForPptx({
        url: tokens.bgImageUrl,
        widthPx: 1280,
        heightPx: 720,
        radiusPx: 0,
        fit: "cover",
        isDark: tokens.effectiveIsDark,
        scaleFactor: 1.5,
      });
      if (customBgData) {
        s.addImage({
          data: customBgData,
          x: 0,
          y: 0,
          w: 10,
          h: 5.625,
        });
        s.addShape(pptx.ShapeType.rect, {
          x: 0,
          y: 0,
          w: 10,
          h: 5.625,
          fill: { color: "070B19", transparency: 45 },
          line: { color: "070B19", transparency: 100, width: 0 },
        });
      }
    } else {
      const cacheKey = `${tokens.bgCss}|${tokens.bgHex}|${tokens.accentHex}|${tokens.secondaryAccentHex}`;
      let backdropDataUrl = backdropCache.get(cacheKey);
      if (!backdropDataUrl) {
        backdropDataUrl = await renderThemeBackdropDataUrl({
          bgCss: tokens.bgCss,
          bgHex: tokens.bgHex,
          accentHex: tokens.accentHex,
          secondaryAccentHex: tokens.secondaryAccentHex,
          effectiveIsDark: tokens.effectiveIsDark,
        });
        backdropCache.set(cacheKey, backdropDataUrl);
      }
      s.background = { color: tokens.bgHex, data: backdropDataUrl };
    }

    const isHeroOverlay =
      (zones.kind === "hero-photo" && Boolean(zones.heroImageUrl)) ||
      Boolean(tokens.bgImageUrl);

    // 1. ВЕРХНЯЯ СТРОКА: РУБРИКАТОР (отдельная фигура + отдельный редактируемый текст) И СЧЁТЧИК СЛАЙДА
    const badgeIn = rectToIn(header.badgePill);
    s.addShape(pptx.ShapeType.roundRect, {
      x: badgeIn.x,
      y: badgeIn.y,
      w: badgeIn.w,
      h: badgeIn.h,
      rectRadius: badgeIn.rectRadius,
      fill: {
        color: isHeroOverlay ? "0F172A" : tokens.badgeFillHex,
        transparency: isHeroOverlay ? 35 : 0,
      },
      line: {
        color: tokens.badgeBorderHex,
        width: 0.75,
      },
    });
    s.addText(`✦ ${header.badgeText}`, {
      x: badgeIn.x + 0.11,
      y: badgeIn.y,
      w: Math.max(0.5, badgeIn.w - 0.22),
      h: badgeIn.h,
      fontSize: pxToPt(header.badgeFontPx),
      bold: true,
      color: isHeroOverlay ? "FFFFFF" : tokens.accentHex,
      fontFace,
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });

    const counterIn = rectToIn(header.counterPill);
    s.addShape(pptx.ShapeType.roundRect, {
      x: counterIn.x,
      y: counterIn.y,
      w: counterIn.w,
      h: counterIn.h,
      rectRadius: counterIn.rectRadius,
      fill: {
        color: isHeroOverlay ? "0F172A" : tokens.counterFillHex,
        transparency: isHeroOverlay ? 35 : 0,
      },
      line: {
        color: tokens.surfaceBorderHex,
        width: 0.5,
      },
    });
    s.addText(header.counterText, {
      x: counterIn.x,
      y: counterIn.y,
      w: counterIn.w,
      h: counterIn.h,
      fontSize: pxToPt(header.counterFontPx),
      bold: true,
      align: "center",
      valign: "middle",
      color: isHeroOverlay ? "E2E8F0" : tokens.subTextHex,
      fontFace,
      margin: 0,
    });

    // Вспомогательная отрисовка карточки исторической защиты (когда вымышленное фото заблокировано)
    const addHistoricalNoticeObjects = (rectPx: {
      x: number;
      y: number;
      w: number;
      h: number;
      radiusPx?: number;
    }) => {
      const box = rectToIn(rectPx);
      s.addShape(pptx.ShapeType.roundRect, {
        x: box.x,
        y: box.y,
        w: box.w,
        h: box.h,
        rectRadius: box.rectRadius,
        fill: { color: tokens.surfaceFillHex },
        line: { color: tokens.accentHex, width: 1, dashType: "dash" },
      });
      s.addText(
        slide.historicalGuardReason ||
          "Документальный исторический материал: место для подлинного архивного снимка",
        {
          x: box.x + 0.16,
          y: box.y + 0.14,
          w: Math.max(0.4, box.w - 0.32),
          h: Math.max(0.3, box.h - 0.28),
          fontSize: box.h < 1.3 ? 7.5 : 9.5,
          align: "center",
          valign: "middle",
          color: tokens.subTextHex,
          fontFace,
          margin: 0,
        }
      );
    };

    // 2. ЦЕНТРАЛЬНАЯ РАБОЧАЯ ЗОНА В СООТВЕТСТВИИ С ОДНИМ ИЗ 8 МАКЕТОВ
    if (zones.kind === "title") {
      const barIn = rectToIn(zones.accentBar);
      s.addShape(pptx.ShapeType.rect, {
        x: barIn.x,
        y: barIn.y,
        w: barIn.w,
        h: barIn.h,
        fill: { color: tokens.accentHex },
        line: { color: tokens.accentHex, width: 0 },
      });

      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      for (const ac of zones.accentCards) {
        const cardIn = rectToIn(ac.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: cardIn.x,
          y: cardIn.y,
          w: cardIn.w,
          h: cardIn.h,
          rectRadius: cardIn.rectRadius,
          fill: { color: tokens.surfaceFillHex },
          line: { color: tokens.surfaceBorderHex, width: 0.85 },
        });

        const dotIn = rectToIn(ac.dot);
        s.addShape(pptx.ShapeType.ellipse, {
          x: dotIn.x,
          y: dotIn.y,
          w: dotIn.w,
          h: dotIn.h,
          fill: { color: tokens.accentHex },
          line: { color: tokens.accentHex, width: 0 },
        });

        const headIn = rectToIn(ac.headingBox);
        s.addText(ac.headingText, {
          x: headIn.x,
          y: headIn.y,
          w: headIn.w,
          h: headIn.h,
          fontSize: pxToPt(15.5),
          bold: true,
          color: tokens.textHex,
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        const bodyIn = rectToIn(ac.bodyBox);
        s.addText(ac.bodyText, {
          x: bodyIn.x,
          y: bodyIn.y,
          w: bodyIn.w,
          h: bodyIn.h,
          fontSize: pxToPt(13.5),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      if (zones.visualFrame) {
        if (zones.primaryImage) {
          const imgData = await renderImageSlotForPptx({
            url: zones.primaryImage.url,
            widthPx: zones.visualFrame.w,
            heightPx: zones.visualFrame.h,
            radiusPx: zones.visualFrame.radiusPx,
            fit: zones.primaryImage.fit,
            isDark: tokens.effectiveIsDark,
          });
          const vfIn = rectToIn(zones.visualFrame);
          if (imgData) {
            s.addImage({
              data: imgData,
              x: vfIn.x,
              y: vfIn.y,
              w: vfIn.w,
              h: vfIn.h,
            });
            s.addShape(pptx.ShapeType.roundRect, {
              x: vfIn.x,
              y: vfIn.y,
              w: vfIn.w,
              h: vfIn.h,
              rectRadius: vfIn.rectRadius,
              fill: { color: tokens.bgHex, transparency: 100 },
              line: { color: tokens.surfaceBorderHex, width: 1 },
            });
          }
        } else if (zones.isHistoricalGuard) {
          addHistoricalNoticeObjects(zones.visualFrame);
        }
      }
    } else if (zones.kind === "split") {
      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      for (const cardItem of zones.cards) {
        const cardIn = rectToIn(cardItem.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: cardIn.x,
          y: cardIn.y,
          w: cardIn.w,
          h: cardIn.h,
          rectRadius: cardIn.rectRadius,
          fill: { color: tokens.surfaceFillHex },
          line: { color: tokens.surfaceBorderHex, width: 0.85 },
        });

        const bIn = rectToIn(cardItem.badgeBox);
        s.addShape(pptx.ShapeType.roundRect, {
          x: bIn.x,
          y: bIn.y,
          w: bIn.w,
          h: bIn.h,
          rectRadius: bIn.rectRadius,
          fill: { color: tokens.badgeFillHex },
          line: { color: tokens.badgeBorderHex, width: 0.6 },
        });
        s.addText(cardItem.badgeText.slice(0, 4), {
          x: bIn.x,
          y: bIn.y,
          w: bIn.w,
          h: bIn.h,
          fontSize: pxToPt(13.5),
          bold: true,
          align: "center",
          valign: "middle",
          color: tokens.accentHex,
          fontFace,
          margin: 0,
        });

        const hIn = rectToIn(cardItem.headingBox);
        s.addText(cardItem.headingText, {
          x: hIn.x,
          y: hIn.y,
          w: hIn.w,
          h: hIn.h,
          fontSize: pxToPt(17),
          bold: true,
          color: tokens.textHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });

        const bodyIn = rectToIn(cardItem.bodyBox);
        s.addText(cardItem.bodyText, {
          x: bodyIn.x,
          y: bodyIn.y,
          w: bodyIn.w,
          h: bodyIn.h,
          fontSize: pxToPt(14),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      if (zones.visualFrame) {
        if (zones.primaryImage) {
          const imgData = await renderImageSlotForPptx({
            url: zones.primaryImage.url,
            widthPx: zones.visualFrame.w,
            heightPx: zones.visualFrame.h,
            radiusPx: zones.visualFrame.radiusPx,
            fit: zones.primaryImage.fit,
            isDark: tokens.effectiveIsDark,
          });
          const vfIn = rectToIn(zones.visualFrame);
          if (imgData) {
            s.addImage({
              data: imgData,
              x: vfIn.x,
              y: vfIn.y,
              w: vfIn.w,
              h: vfIn.h,
            });
            s.addShape(pptx.ShapeType.roundRect, {
              x: vfIn.x,
              y: vfIn.y,
              w: vfIn.w,
              h: vfIn.h,
              rectRadius: vfIn.rectRadius,
              fill: { color: tokens.bgHex, transparency: 100 },
              line: { color: tokens.surfaceBorderHex, width: 1 },
            });
          }
        } else if (zones.isHistoricalGuard) {
          addHistoricalNoticeObjects(zones.visualFrame);
        }
      }
    } else if (zones.kind === "hero-photo") {
      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: "FFFFFF",
        fontFace,
        valign: "bottom",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: "E2E8F0",
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      if (zones.focusCard) {
        const fcIn = rectToIn(zones.focusCard.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: fcIn.x,
          y: fcIn.y,
          w: fcIn.w,
          h: fcIn.h,
          rectRadius: fcIn.rectRadius,
          fill: { color: "1E293B", transparency: 22 },
          line: { color: "FFFFFF", transparency: 72, width: 0.85 },
        });

        const fbIn = rectToIn(zones.focusCard.badgeBox);
        s.addShape(pptx.ShapeType.roundRect, {
          x: fbIn.x,
          y: fbIn.y,
          w: fbIn.w,
          h: fbIn.h,
          rectRadius: fbIn.rectRadius,
          fill: { color: tokens.accentHex },
          line: { color: tokens.accentHex, width: 0 },
        });
        s.addText(zones.focusCard.badgeText, {
          x: fbIn.x,
          y: fbIn.y,
          w: fbIn.w,
          h: fbIn.h,
          fontSize: pxToPt(12),
          bold: true,
          align: "center",
          valign: "middle",
          color: "09090B",
          fontFace,
          margin: 0,
          fit: "shrink",
        });

        const fhIn = rectToIn(zones.focusCard.headingBox);
        s.addText(zones.focusCard.headingText, {
          x: fhIn.x,
          y: fhIn.y,
          w: fhIn.w,
          h: fhIn.h,
          fontSize: pxToPt(16.5),
          bold: true,
          color: "FFFFFF",
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        const fbodyIn = rectToIn(zones.focusCard.bodyBox);
        s.addText(zones.focusCard.bodyText, {
          x: fbodyIn.x,
          y: fbodyIn.y,
          w: fbodyIn.w,
          h: fbodyIn.h,
          fontSize: pxToPt(14),
          color: "E2E8F0",
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }
    } else if (zones.kind === "three-cards") {
      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      for (const card of zones.cards) {
        const cardIn = rectToIn(card.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: cardIn.x,
          y: cardIn.y,
          w: cardIn.w,
          h: cardIn.h,
          rectRadius: cardIn.rectRadius,
          fill: { color: tokens.surfaceFillHex },
          line: { color: tokens.surfaceBorderHex, width: 0.85 },
        });

        // Верхний цветовой акцент карточки (отдельный объект-полоска)
        const stripeIn = rectToIn({
          x: card.topStripe.x + 12,
          y: card.topStripe.y,
          w: card.topStripe.w - 24,
          h: card.topStripe.h,
        });
        s.addShape(pptx.ShapeType.rect, {
          x: stripeIn.x,
          y: stripeIn.y,
          w: stripeIn.w,
          h: stripeIn.h,
          fill: { color: cleanHex6(card.stripeColorHex, tokens.accentHex) },
          line: { color: cleanHex6(card.stripeColorHex, tokens.accentHex), width: 0 },
        });

        if (card.imageFrame && card.image) {
          const slotData = await renderImageSlotForPptx({
            url: card.image.url,
            widthPx: card.imageFrame.w,
            heightPx: card.imageFrame.h,
            radiusPx: card.imageFrame.radiusPx,
            fit: card.image.fit,
            isDark: tokens.effectiveIsDark,
          });
          if (slotData) {
            const imgIn = rectToIn(card.imageFrame);
            s.addImage({
              data: slotData,
              x: imgIn.x,
              y: imgIn.y,
              w: imgIn.w,
              h: imgIn.h,
            });
          }
        } else if (card.imageFrame && card.isHistoricalSlot) {
          addHistoricalNoticeObjects(card.imageFrame);
        }

        const bIn = rectToIn(card.badgeBox);
        s.addShape(pptx.ShapeType.roundRect, {
          x: bIn.x,
          y: bIn.y,
          w: bIn.w,
          h: bIn.h,
          rectRadius: bIn.rectRadius,
          fill: { color: tokens.badgeFillHex },
          line: { color: tokens.badgeBorderHex, width: 0.5 },
        });
        s.addText(card.badgeText, {
          x: bIn.x + 0.06,
          y: bIn.y,
          w: Math.max(0.4, bIn.w - 0.12),
          h: bIn.h,
          fontSize: pxToPt(11.5),
          bold: true,
          color: tokens.accentHex,
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        const hIn = rectToIn(card.headingBox);
        s.addText(card.headingText, {
          x: hIn.x,
          y: hIn.y,
          w: hIn.w,
          h: hIn.h,
          fontSize: pxToPt(card.headingFontPx),
          bold: true,
          color: tokens.textHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });

        const bodyIn = rectToIn(card.bodyBox);
        s.addText(card.bodyText, {
          x: bodyIn.x,
          y: bodyIn.y,
          w: bodyIn.w,
          h: bodyIn.h,
          fontSize: pxToPt(card.bodyFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });

        const divLine = rectToIn({
          x: card.card.x + 18,
          y: card.footerDividerY,
          w: card.card.w - 36,
          h: 1,
        });
        s.addShape(pptx.ShapeType.rect, {
          x: divLine.x,
          y: divLine.y,
          w: divLine.w,
          h: 0.008,
          fill: { color: tokens.surfaceBorderHex },
          line: { color: tokens.surfaceBorderHex, width: 0 },
        });

        const modIn = rectToIn(card.moduleBox);
        s.addText(card.moduleText, {
          x: modIn.x,
          y: modIn.y,
          w: modIn.w,
          h: modIn.h,
          fontSize: pxToPt(12),
          bold: true,
          color: tokens.accentHex,
          fontFace,
          valign: "middle",
          margin: 0,
        });
      }
    } else if (zones.kind === "timeline") {
      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      // Линия прогресса таймлайна
      const trackBgIn = rectToIn(zones.trackBg);
      s.addShape(pptx.ShapeType.rect, {
        x: trackBgIn.x,
        y: trackBgIn.y,
        w: trackBgIn.w,
        h: trackBgIn.h,
        fill: { color: tokens.surfaceBorderHex },
        line: { color: tokens.surfaceBorderHex, width: 0 },
      });

      const trackActIn = rectToIn(zones.trackActive);
      s.addShape(pptx.ShapeType.rect, {
        x: trackActIn.x,
        y: trackActIn.y,
        w: trackActIn.w,
        h: trackActIn.h,
        fill: { color: tokens.accentHex },
        line: { color: tokens.accentHex, width: 0 },
      });

      for (const step of zones.steps) {
        const dotIn = rectToIn(step.trackNodeDot);
        s.addShape(pptx.ShapeType.ellipse, {
          x: dotIn.x,
          y: dotIn.y,
          w: dotIn.w,
          h: dotIn.h,
          fill: { color: tokens.accentHex },
          line: { color: tokens.bgHex, width: 1.5 },
        });

        const cardIn = rectToIn(step.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: cardIn.x,
          y: cardIn.y,
          w: cardIn.w,
          h: cardIn.h,
          rectRadius: cardIn.rectRadius,
          fill: { color: tokens.surfaceFillHex },
          line: { color: tokens.surfaceBorderHex, width: 0.85 },
        });

        const bIn = rectToIn(step.badgeBox);
        s.addShape(pptx.ShapeType.roundRect, {
          x: bIn.x,
          y: bIn.y,
          w: bIn.w,
          h: bIn.h,
          rectRadius: bIn.rectRadius,
          fill: { color: tokens.badgeFillHex },
          line: { color: tokens.badgeBorderHex, width: 0.5 },
        });
        s.addText(step.badgeText, {
          x: bIn.x + 0.05,
          y: bIn.y,
          w: Math.max(0.35, bIn.w - 0.1),
          h: bIn.h,
          fontSize: pxToPt(11.5),
          bold: true,
          color: tokens.accentHex,
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        const circIn = rectToIn(step.circleBox);
        s.addShape(pptx.ShapeType.ellipse, {
          x: circIn.x,
          y: circIn.y,
          w: circIn.w,
          h: circIn.h,
          fill: { color: tokens.accentHex },
          line: { color: tokens.accentHex, width: 0 },
        });
        s.addText(step.stepNumberText, {
          x: circIn.x,
          y: circIn.y,
          w: circIn.w,
          h: circIn.h,
          fontSize: pxToPt(12),
          bold: true,
          align: "center",
          valign: "middle",
          color: "09090B",
          fontFace,
          margin: 0,
        });

        const hIn = rectToIn(step.headingBox);
        s.addText(step.headingText, {
          x: hIn.x,
          y: hIn.y,
          w: hIn.w,
          h: hIn.h,
          fontSize: pxToPt(18),
          bold: true,
          color: tokens.textHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });

        const bodyIn = rectToIn(step.bodyBox);
        s.addText(step.bodyText, {
          x: bodyIn.x,
          y: bodyIn.y,
          w: bodyIn.w,
          h: bodyIn.h,
          fontSize: pxToPt(14),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }
    } else if (zones.kind === "chart-stats") {
      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      // Карточка-контейнер под нативную диаграмму PowerPoint
      const chartCardIn = rectToIn(zones.chartCard);
      s.addShape(pptx.ShapeType.roundRect, {
        x: chartCardIn.x,
        y: chartCardIn.y,
        w: chartCardIn.w,
        h: chartCardIn.h,
        rectRadius: chartCardIn.rectRadius,
        fill: { color: tokens.surfaceFillHex },
        line: { color: tokens.surfaceBorderHex, width: 0.85 },
      });

      const chartTitleIn = rectToIn(zones.chartTitleBox);
      s.addText(zones.chart.title || "Показатели", {
        x: chartTitleIn.x,
        y: chartTitleIn.y,
        w: chartTitleIn.w,
        h: chartTitleIn.h,
        fontSize: pxToPt(16),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "middle",
        margin: 0,
        fit: "shrink",
      });

      // Нативный редактируемый объект диаграммы PowerPoint (c:chart)
      const plotIn = rectToIn(zones.chartPlotBox);
      const safeItems =
        zones.chart.data && zones.chart.data.length > 0
          ? zones.chart.data.slice(0, 6)
          : [
              { label: "Q1", value: 44 },
              { label: "Q2", value: 65 },
              { label: "Q3", value: 82 },
              { label: "Q4", value: 96 },
            ];

      const seriesPayload = [
        {
          name: (zones.chart.title || "Показатели").slice(0, 60),
          labels: safeItems.map((d, i) => String(d.label || `Пункт ${i + 1}`)),
          values: safeItems.map((d) =>
            Number.isFinite(Number(d.value)) ? Number(d.value) : 0
          ),
        },
      ];

      if (zones.chart.type === "donut") {
        s.addChart(pptx.ChartType.doughnut, seriesPayload, {
          x: plotIn.x,
          y: plotIn.y,
          w: plotIn.w,
          h: plotIn.h,
          holeSize: 58,
          chartColors: tokens.chartPaletteHex,
          showPercent: true,
          showLegend: true,
          legendPos: "r",
          legendColor: tokens.textHex,
          legendFontSize: 9,
          dataLabelColor: tokens.textHex,
          dataLabelFontSize: 9,
        });
      } else {
        s.addChart(pptx.ChartType.bar, seriesPayload, {
          x: plotIn.x,
          y: plotIn.y,
          w: plotIn.w,
          h: plotIn.h,
          barDir: zones.chart.type === "progress" ? "bar" : "col",
          barGapWidthPct: 50,
          chartColors:
            zones.chart.type === "progress"
              ? [tokens.accentHex]
              : tokens.chartPaletteHex,
          showValue: true,
          showLegend: false,
          dataLabelColor: tokens.textHex,
          dataLabelFontSize: 9,
          catAxisLabelColor: tokens.subTextHex,
          catAxisLabelFontSize: 9,
          valAxisLabelColor: tokens.subTextHex,
          valAxisLabelFontSize: 8.5,
          valGridLine: { color: tokens.surfaceBorderHex, size: 0.5 },
          catGridLine: { style: "none" },
        });
      }

      // Правая колонка: карточки статистики и вывод
      for (const st of zones.statCards) {
        const stCardIn = rectToIn(st.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: stCardIn.x,
          y: stCardIn.y,
          w: stCardIn.w,
          h: stCardIn.h,
          rectRadius: stCardIn.rectRadius,
          fill: { color: tokens.surfaceFillHex },
          line: { color: tokens.surfaceBorderHex, width: 0.85 },
        });

        const lblIn = rectToIn(st.labelBox);
        s.addText(st.labelText, {
          x: lblIn.x,
          y: lblIn.y,
          w: lblIn.w,
          h: lblIn.h,
          fontSize: pxToPt(13),
          bold: true,
          color: tokens.subTextHex,
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        const valIn = rectToIn(st.valueBox);
        s.addText(st.valueText, {
          x: valIn.x,
          y: valIn.y,
          w: valIn.w,
          h: valIn.h,
          fontSize: pxToPt(27),
          bold: true,
          color: cleanHex6(st.valueColorHex, tokens.accentHex),
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        if (st.trendPill && st.trendText) {
          const trIn = rectToIn(st.trendPill);
          s.addShape(pptx.ShapeType.roundRect, {
            x: trIn.x,
            y: trIn.y,
            w: trIn.w,
            h: trIn.h,
            rectRadius: trIn.rectRadius,
            fill: { color: tokens.badgeFillHex },
            line: { color: tokens.badgeBorderHex, width: 0.5 },
          });
          s.addText(`↗ ${st.trendText}`, {
            x: trIn.x + 0.04,
            y: trIn.y,
            w: Math.max(0.3, trIn.w - 0.08),
            h: trIn.h,
            fontSize: pxToPt(11.5),
            bold: true,
            align: "center",
            valign: "middle",
            color: tokens.accentHex,
            fontFace,
            margin: 0,
            fit: "shrink",
          });
        }
      }

      if (zones.insightCard) {
        const insIn = rectToIn(zones.insightCard.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: insIn.x,
          y: insIn.y,
          w: insIn.w,
          h: insIn.h,
          rectRadius: insIn.rectRadius,
          fill: { color: tokens.calloutFillHex },
          line: { color: tokens.calloutBorderHex, width: 0.85 },
        });
        const txtIn = rectToIn(zones.insightCard.textBox);
        s.addText(zones.insightCard.text, {
          x: txtIn.x,
          y: txtIn.y,
          w: txtIn.w,
          h: txtIn.h,
          fontSize: pxToPt(13.5),
          color: tokens.textHex,
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });
      }
    } else if (zones.kind === "closing") {
      // Верхний итоговый баннер
      const bannerIn = rectToIn(zones.bannerCard);
      const bannerFill = blendHexOverBg(tokens.accentHex, tokens.surfaceFillHex, 0.14);
      s.addShape(pptx.ShapeType.roundRect, {
        x: bannerIn.x,
        y: bannerIn.y,
        w: bannerIn.w,
        h: bannerIn.h,
        rectRadius: bannerIn.rectRadius,
        fill: { color: bannerFill },
        line: { color: tokens.calloutBorderHex, width: 1 },
      });

      const titleIn = rectToIn(zones.titleBox);
      s.addText(slide.title, {
        x: titleIn.x,
        y: titleIn.y,
        w: titleIn.w,
        h: titleIn.h,
        fontSize: pxToPt(zones.titleFontPx),
        bold: true,
        color: tokens.textHex,
        fontFace,
        valign: "top",
        margin: 0,
        fit: "shrink",
      });

      if (slide.subtitle) {
        const subIn = rectToIn(zones.subtitleBox);
        s.addText(slide.subtitle, {
          x: subIn.x,
          y: subIn.y,
          w: subIn.w,
          h: subIn.h,
          fontSize: pxToPt(zones.subtitleFontPx),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }

      if (zones.visualFrame) {
        if (zones.primaryImage) {
          const imgData = await renderImageSlotForPptx({
            url: zones.primaryImage.url,
            widthPx: zones.visualFrame.w,
            heightPx: zones.visualFrame.h,
            radiusPx: zones.visualFrame.radiusPx,
            fit: zones.primaryImage.fit,
            isDark: tokens.effectiveIsDark,
          });
          if (imgData) {
            const vfIn = rectToIn(zones.visualFrame);
            s.addImage({
              data: imgData,
              x: vfIn.x,
              y: vfIn.y,
              w: vfIn.w,
              h: vfIn.h,
            });
          }
        } else if (zones.isHistoricalGuard) {
          addHistoricalNoticeObjects(zones.visualFrame);
        }
      }

      // Нижние 3 карточки следующих шагов
      for (const step of zones.stepCards) {
        const cardIn = rectToIn(step.card);
        s.addShape(pptx.ShapeType.roundRect, {
          x: cardIn.x,
          y: cardIn.y,
          w: cardIn.w,
          h: cardIn.h,
          rectRadius: cardIn.rectRadius,
          fill: { color: tokens.surfaceFillHex },
          line: { color: tokens.surfaceBorderHex, width: 0.85 },
        });

        const bIn = rectToIn(step.badgeBox);
        s.addShape(pptx.ShapeType.roundRect, {
          x: bIn.x,
          y: bIn.y,
          w: bIn.w,
          h: bIn.h,
          rectRadius: bIn.rectRadius,
          fill: { color: tokens.badgeFillHex },
          line: { color: tokens.badgeBorderHex, width: 0.5 },
        });
        s.addText(step.badgeText, {
          x: bIn.x + 0.05,
          y: bIn.y,
          w: Math.max(0.35, bIn.w - 0.1),
          h: bIn.h,
          fontSize: pxToPt(11),
          bold: true,
          color: tokens.accentHex,
          fontFace,
          valign: "middle",
          margin: 0,
          fit: "shrink",
        });

        const hIn = rectToIn(step.headingBox);
        s.addText(step.headingText, {
          x: hIn.x,
          y: hIn.y,
          w: hIn.w,
          h: hIn.h,
          fontSize: pxToPt(19.5),
          bold: true,
          color: tokens.textHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });

        const bodyIn = rectToIn(step.bodyBox);
        s.addText(step.bodyText, {
          x: bodyIn.x,
          y: bodyIn.y,
          w: bodyIn.w,
          h: bodyIn.h,
          fontSize: pxToPt(14.5),
          color: tokens.subTextHex,
          fontFace,
          valign: "top",
          margin: 0,
          fit: "shrink",
        });
      }
    }

    // 3. НИЖНИЙ КОЛОНТИТУЛ (РАЗДЕЛИТЕЛЬНАЯ ЛИНИЯ + ИСТОЧНИКИ + ПАСПОРТ ФОРМАТА)
    const divIn = rectToIn(footer.dividerLine);
    s.addShape(pptx.ShapeType.rect, {
      x: divIn.x,
      y: divIn.y,
      w: divIn.w,
      h: 0.008,
      fill: {
        color: isHeroOverlay ? "94A3B8" : tokens.surfaceBorderHex,
        transparency: isHeroOverlay ? 55 : 0,
      },
      line: { color: tokens.surfaceBorderHex, transparency: 100, width: 0 },
    });

    const srcIn = rectToIn(footer.sourceBox);
    s.addText(footer.sourceText, {
      x: srcIn.x,
      y: srcIn.y,
      w: srcIn.w,
      h: srcIn.h,
      fontSize: pxToPt(footer.fontPx),
      color: isHeroOverlay ? "CBD5E1" : tokens.subTextHex,
      fontFace,
      valign: "middle",
      margin: 0,
      fit: "shrink",
    });

    const passIn = rectToIn(footer.passportBox);
    s.addText(footer.passportText, {
      x: passIn.x,
      y: passIn.y,
      w: passIn.w,
      h: passIn.h,
      fontSize: pxToPt(footer.fontPx),
      bold: true,
      align: "right",
      valign: "middle",
      color: isHeroOverlay ? "CBD5E1" : tokens.subTextHex,
      fontFace,
      margin: 0,
    });
  }

  const out = await pptx.write({ outputType: "nodebuffer" });
  return Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer);
}
