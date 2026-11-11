import fs from "node:fs";
import puppeteer, { Browser } from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { Presentation, SlideChart } from "@/types/presentation";
import { normalizePresentation } from "@/lib/presentation-engine";
import {
  ComputedSlideLayout,
  computeSlideLayout,
  LayoutRectPx,
  SLIDE_HEIGHT_PX,
  SLIDE_WIDTH_PX,
} from "@/lib/layout-engine";
import { resolveImageAsEmbeddedDataUrl } from "@/lib/export-image-resolver";

const CHROMIUM_CANDIDATE_PATHS = [
  process.env.CHROME_EXECUTABLE_PATH,
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
].filter(Boolean) as string[];

export function findChromiumExecutablePath(): string | null {
  for (const candidate of CHROMIUM_CANDIDATE_PATHS) {
    try {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // продолжаем поиск
    }
  }
  return null;
}

let sharedBrowserPromise: Promise<Browser> | null = null;

async function getSharedBrowser(executablePath: string): Promise<Browser> {
  if (sharedBrowserPromise) {
    try {
      const existing = await sharedBrowserPromise;
      if (existing.connected) return existing;
    } catch {
      sharedBrowserPromise = null;
    }
  }

  sharedBrowserPromise = puppeteer.launch({
    executablePath,
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--font-render-hinting=none",
    ],
  });

  return sharedBrowserPromise;
}

function escHtml(raw: string | undefined): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function cssRect(r: LayoutRectPx): string {
  const rad = r.radiusPx !== undefined ? `border-radius:${r.radiusPx}px;` : "";
  return `position:absolute;left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;${rad}`;
}

function resolvePdfFontStack(pptxFontFace: string): string {
  if (pptxFontFace === "Georgia") {
    return "'Georgia', 'Times New Roman', serif";
  }
  if (pptxFontFace === "Consolas") {
    return "'Consolas', 'Courier New', monospace";
  }
  if (pptxFontFace === "Trebuchet MS") {
    return "'Segoe UI', 'Trebuchet MS', 'Calibri', Arial, sans-serif";
  }
  return "'Segoe UI', 'Calibri', 'Helvetica Neue', Arial, sans-serif";
}

function renderChartHtml(params: {
  chartCard: LayoutRectPx;
  chart: SlideChart;
  paletteHex: string[];
  textHex: string;
  subTextHex: string;
  surfaceCss: string;
  borderCss: string;
  isDark: boolean;
}): string {
  const {
    chartCard,
    chart,
    paletteHex,
    textHex,
    subTextHex,
    surfaceCss,
    borderCss,
    isDark,
  } = params;
  const items = (chart.data || []).slice(0, 6);
  const maxVal = Math.max(1, ...items.map((d) => Number(d.value) || 0));
  const unit = escHtml(chart.unit || "");

  if (chart.type === "donut") {
    const total = Math.max(
      1,
      items.reduce((acc, d) => acc + Math.max(0, Number(d.value) || 0), 0)
    );
    const radius = 84;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    const circles = items
      .map((d, idx) => {
        const val = Math.max(0, Number(d.value) || 0);
        const fraction = val / total;
        const dash = fraction * circumference;
        const offset = -cumulative * circumference;
        cumulative += fraction;
        const color = d.color || `#${paletteHex[idx % paletteHex.length]}`;
        return `<circle cx="105" cy="105" r="${radius}" fill="transparent" stroke="${color}" stroke-width="26" stroke-dasharray="${Math.max(
          0,
          dash - 3
        )} ${circumference}" stroke-dashoffset="${offset}" />`;
      })
      .join("");

    const legendRows = items
      .map((d, idx) => {
        const color = d.color || `#${paletteHex[idx % paletteHex.length]}`;
        const pct = Math.round(((Number(d.value) || 0) / total) * 100);
        return `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:14px;margin-bottom:10px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;overflow:hidden;">
            <span style="width:13px;height:13px;border-radius:999px;background:${color};flex-shrink:0;"></span>
            <span style="font-weight:600;color:#${textHex};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
          d.label
        )}</span>
          </div>
          <span style="font-weight:700;color:#${subTextHex};flex-shrink:0;">${escHtml(
          String(d.value)
        )}${unit} (${pct}%)</span>
        </div>`;
      })
      .join("");

    return `<div style="${cssRect(
      chartCard
    )}background:${surfaceCss};border:1px solid ${borderCss};padding:24px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;z-index:10;">
      <div style="font-size:16px;font-weight:700;color:#${textHex};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
      chart.title
    )}</div>
      <div style="display:flex;align-items:center;justify-content:space-around;gap:24px;margin:auto 0;">
        <div style="position:relative;width:210px;height:210px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
          <svg width="210" height="210" viewBox="0 0 210 210" style="transform:rotate(-90deg);">
            <circle cx="105" cy="105" r="${radius}" fill="transparent" stroke="${
      isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"
    }" stroke-width="26" />
            ${circles}
          </svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px;">
            <span style="font-size:26px;font-weight:800;color:#${textHex};line-height:1;">${
      items[0] ? `${escHtml(String(items[0].value))}${unit}` : "100%"
    }</span>
            <span style="font-size:12px;color:#${subTextHex};margin-top:4px;max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
      items[0]?.label || "Лидер"
    )}</span>
          </div>
        </div>
        <div style="flex:1;min-width:0;">${legendRows}</div>
      </div>
    </div>`;
  }

  if (chart.type === "progress") {
    const rows = items
      .map((d, idx) => {
        const color = d.color || `#${paletteHex[idx % paletteHex.length]}`;
        const widthPct = Math.min(
          100,
          Math.max(8, ((Number(d.value) || 0) / maxVal) * 100)
        );
        return `<div style="margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;font-size:14px;margin-bottom:6px;">
            <span style="font-weight:600;color:#${textHex};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:12px;">${escHtml(
          d.label
        )}</span>
            <span style="font-weight:800;color:${color};flex-shrink:0;">${escHtml(
          String(d.value)
        )}${unit}</span>
          </div>
          <div style="height:14px;width:100%;border-radius:999px;overflow:hidden;background:${
            isDark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.08)"
          };">
            <div style="height:100%;width:${widthPct}%;border-radius:999px;background:${color};"></div>
          </div>
        </div>`;
      })
      .join("");

    return `<div style="${cssRect(
      chartCard
    )}background:${surfaceCss};border:1px solid ${borderCss};padding:24px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;z-index:10;">
      <div style="font-size:16px;font-weight:700;color:#${textHex};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
      chart.title
    )}</div>
      <div style="margin:auto 0;">${rows}</div>
    </div>`;
  }

  // Столбчатая диаграмма (bar)
  const cols = items
    .map((d, idx) => {
      const val = Number(d.value) || 0;
      const heightPct = Math.min(100, Math.max(12, (val / maxVal) * 100));
      const color = d.color || `#${paletteHex[idx % paletteHex.length]}`;
      return `<div style="flex:1;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;min-width:0;">
        <span style="font-size:15px;font-weight:800;color:#${textHex};">${escHtml(
        String(val)
      )}${unit}</span>
        <div style="width:100%;max-width:76px;flex:1;display:flex;align-items:flex-end;border-radius:12px 12px 0 0;overflow:hidden;background:${
          isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.05)"
        };">
          <div style="width:100%;height:${heightPct}%;border-radius:12px 12px 0 0;background:linear-gradient(180deg, ${color} 0%, ${color}CC 100%);"></div>
        </div>
        <span style="font-size:13px;font-weight:600;color:#${subTextHex};width:100%;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
        d.label
      )}</span>
      </div>`;
    })
    .join("");

  return `<div style="${cssRect(
    chartCard
  )}background:${surfaceCss};border:1px solid ${borderCss};padding:24px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;z-index:10;">
    <div style="font-size:16px;font-weight:700;color:#${textHex};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
    chart.title
  )}</div>
    <div style="flex:1;display:flex;align-items:flex-end;justify-content:space-around;gap:20px;padding:28px 8px 6px 8px;">${cols}</div>
  </div>`;
}

async function buildSlideHtmlPage(plan: ComputedSlideLayout): Promise<string> {
  const { slide, tokens, header, footer, zones } = plan;
  const fontStack = resolvePdfFontStack(tokens.pptxFontFace);
  const accentCss = `#${tokens.accentHex}`;
  const secAccentCss = `#${tokens.secondaryAccentHex}`;
  const textCss = `#${tokens.textHex}`;
  const subTextCss = `#${tokens.subTextHex}`;

  const rawHeroUrl =
    zones.kind === "hero-photo" && zones.heroImageUrl
      ? zones.heroImageUrl
      : tokens.bgImageUrl;
  const embeddedHeroBg = rawHeroUrl
    ? await resolveImageAsEmbeddedDataUrl(rawHeroUrl)
    : null;

  const renderVisualBoxHtml = async (
    rect: LayoutRectPx,
    imgUrl?: string,
    fit?: "cover" | "contain",
    caption?: string,
    isHistGuard?: boolean,
    compact?: boolean
  ): Promise<string> => {
    if (imgUrl) {
      const dataUri = await resolveImageAsEmbeddedDataUrl(imgUrl);
      if (dataUri) {
        return `<div style="${cssRect(rect)}border:1px solid ${
          tokens.borderCss
        };overflow:hidden;box-shadow:0 20px 45px rgba(0,0,0,0.28);z-index:10;">
          <img src="${dataUri}" alt="" style="width:100%;height:100%;object-fit:${
          fit === "contain" ? "contain" : "cover"
        };object-position:center;display:block;${
          fit === "contain" ? "background:rgba(0,0,0,0.2);" : ""
        }" />
          ${
            caption && !compact
              ? `<div style="position:absolute;left:0;right:0;bottom:0;padding:12px 16px;background:linear-gradient(0deg,rgba(0,0,0,0.82),transparent);color:#fff;font-size:12.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(
                  caption
                )}</div>`
              : ""
          }
        </div>`;
      }
    }

    if (isHistGuard) {
      return `<div style="${cssRect(rect)}background:${
        tokens.surfaceCss
      };border:1.5px dashed ${accentCss}88;box-sizing:border-box;padding:${
        compact ? "12px" : "24px"
      };display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;z-index:10;">
        <div style="font-size:${
          compact ? "12.5px" : "15.5px"
        };font-weight:800;color:${textCss};margin-bottom:6px;">Документальный исторический материал</div>
        ${
          !compact
            ? `<div style="font-size:12.5px;line-height:1.45;color:${subTextCss};max-width:340px;">${escHtml(
                slide.historicalGuardReason ||
                  "Вымышленные AI-фотографии реальных исторических событий не генерируются."
              )}</div>`
            : ""
        }
      </div>`;
    }

    return "";
  };

  let bodyZonesHtml = "";

  if (zones.kind === "title") {
    const cardsHtml = zones.accentCards
      .map(
        (ac) => `
      <div style="${cssRect(ac.card)}background:${tokens.surfaceCss};border:1px solid ${tokens.borderCss};z-index:10;"></div>
      <div style="${cssRect(ac.dot)}background:${accentCss};z-index:10;"></div>
      <div style="${cssRect(
        ac.headingBox
      )}display:flex;align-items:center;font-size:15.5px;font-weight:700;color:${textCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          ac.headingText
        )}</div>
      <div style="${cssRect(
        ac.bodyBox
      )}font-size:13.5px;line-height:1.4;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
          ac.bodyText
        )}</div>`
      )
      .join("");

    const visualHtml = zones.visualFrame
      ? await renderVisualBoxHtml(
          zones.visualFrame,
          zones.primaryImage?.url,
          zones.primaryImage?.fit,
          zones.primaryImage?.caption,
          zones.isHistoricalGuard,
          false
        )
      : "";

    bodyZonesHtml = `
      <div style="${cssRect(zones.accentBar)}background:${accentCss};z-index:10;"></div>
      <div style="${cssRect(zones.titleBox)}font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.12;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;line-height:1.42;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      ${cardsHtml}
      ${visualHtml}
    `;
  } else if (zones.kind === "split") {
    const cardsHtml = zones.cards
      .map(
        (c) => `
      <div style="${cssRect(c.card)}background:${tokens.surfaceCss};border:1px solid ${tokens.borderCss};z-index:10;"></div>
      <div style="${cssRect(
        c.badgeBox
      )}background:${accentCss}22;border:1px solid ${accentCss}44;color:${accentCss};display:flex;align-items:center;justify-content:center;font-size:13.5px;font-weight:800;z-index:10;">${escHtml(
          c.badgeText.slice(0, 4)
        )}</div>
      <div style="${cssRect(
        c.headingBox
      )}display:flex;align-items:center;font-size:17px;font-weight:700;color:${textCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          c.headingText
        )}</div>
      <div style="${cssRect(
        c.bodyBox
      )}font-size:14px;line-height:1.42;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
          c.bodyText
        )}</div>`
      )
      .join("");

    const visualHtml = zones.visualFrame
      ? await renderVisualBoxHtml(
          zones.visualFrame,
          zones.primaryImage?.url,
          zones.primaryImage?.fit,
          zones.primaryImage?.caption,
          zones.isHistoricalGuard,
          false
        )
      : "";

    bodyZonesHtml = `
      <div style="${cssRect(zones.titleBox)}font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.15;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;line-height:1.35;color:${subTextCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      ${cardsHtml}
      ${visualHtml}
    `;
  } else if (zones.kind === "hero-photo") {
    const focusHtml = zones.focusCard
      ? `
      <div style="${cssRect(
        zones.focusCard.card
      )}background:rgba(15,23,42,0.72);border:1px solid rgba(255,255,255,0.22);z-index:10;"></div>
      <div style="${cssRect(
        zones.focusCard.badgeBox
      )}background:${accentCss};color:#09090B;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;z-index:10;">${escHtml(
          zones.focusCard.badgeText
        )}</div>
      <div style="${cssRect(
        zones.focusCard.headingBox
      )}display:flex;align-items:center;font-size:16.5px;font-weight:700;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          zones.focusCard.headingText
        )}</div>
      <div style="${cssRect(
        zones.focusCard.bodyBox
      )}font-size:14px;line-height:1.38;color:#E2E8F0;overflow:hidden;z-index:10;">${escHtml(
          zones.focusCard.bodyText
        )}</div>`
      : "";

    bodyZonesHtml = `
      <div style="${cssRect(
        zones.titleBox
      )}display:flex;flex-direction:column;justify-content:flex-end;font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.12;color:#FFFFFF;overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;line-height:1.42;color:#E2E8F0;overflow:hidden;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      ${focusHtml}
    `;
  } else if (zones.kind === "three-cards") {
    const cardParts: string[] = [];
    for (const card of zones.cards) {
      const slotVisualHtml = card.imageFrame
        ? await renderVisualBoxHtml(
            card.imageFrame,
            card.image?.url,
            card.image?.fit,
            undefined,
            card.isHistoricalSlot,
            true
          )
        : "";

      cardParts.push(`
        <div style="${cssRect(card.card)}background:${
        tokens.surfaceCss
      };border:1px solid ${tokens.borderCss};overflow:hidden;z-index:10;">
          <div style="width:100%;height:6px;background:#${card.stripeColorHex};"></div>
        </div>
        ${slotVisualHtml}
        <div style="${cssRect(
          card.badgeBox
        )}background:${accentCss}1F;color:${accentCss};display:flex;align-items:center;padding:0 10px;box-sizing:border-box;font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
        card.badgeText
      )}</div>
        <div style="${cssRect(card.headingBox)}font-size:${
        card.headingFontPx
      }px;font-weight:800;line-height:1.25;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
        card.headingText
      )}</div>
        <div style="${cssRect(card.bodyBox)}font-size:${
        card.bodyFontPx
      }px;line-height:1.44;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
        card.bodyText
      )}</div>
        <div style="position:absolute;left:${card.card.x + 18}px;top:${
        card.footerDividerY
      }px;width:${card.card.w - 36}px;height:1px;background:${
        tokens.borderCss
      };z-index:10;"></div>
        <div style="${cssRect(
          card.moduleBox
        )}display:flex;align-items:center;font-size:12px;font-weight:700;color:${accentCss};z-index:10;">${escHtml(
        card.moduleText
      )}</div>
      `);
    }

    bodyZonesHtml = `
      <div style="${cssRect(zones.titleBox)}font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.15;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;color:${subTextCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      ${cardParts.join("")}
    `;
  } else if (zones.kind === "timeline") {
    const stepsHtml = zones.steps
      .map(
        (st) => `
      <div style="${cssRect(
        st.trackNodeDot
      )}background:${accentCss};border:2px solid #${
          tokens.bgHex
        };box-sizing:border-box;z-index:10;"></div>
      <div style="${cssRect(st.card)}background:${
          tokens.surfaceCss
        };border:1px solid ${tokens.borderCss};z-index:10;"></div>
      <div style="${cssRect(
        st.badgeBox
      )}background:${accentCss}22;color:${accentCss};display:flex;align-items:center;padding:0 10px;box-sizing:border-box;font-size:11.5px;font-weight:800;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          st.badgeText
        )}</div>
      <div style="${cssRect(
        st.circleBox
      )}background:${accentCss};color:#09090B;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;z-index:10;">${escHtml(
          st.stepNumberText
        )}</div>
      <div style="${cssRect(
        st.headingBox
      )}font-size:18px;font-weight:800;line-height:1.25;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
          st.headingText
        )}</div>
      <div style="${cssRect(
        st.bodyBox
      )}font-size:14px;line-height:1.45;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
          st.bodyText
        )}</div>`
      )
      .join("");

    bodyZonesHtml = `
      <div style="${cssRect(zones.titleBox)}font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.15;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;color:${subTextCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      <div style="${cssRect(zones.trackBg)}background:${
      tokens.effectiveIsDark ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.12)"
    };z-index:10;"></div>
      <div style="${cssRect(zones.trackActive)}background:${accentCss};z-index:10;"></div>
      ${stepsHtml}
    `;
  } else if (zones.kind === "chart-stats") {
    const chartHtml = renderChartHtml({
      chartCard: zones.chartCard,
      chart: zones.chart,
      paletteHex: tokens.chartPaletteHex,
      textHex: tokens.textHex,
      subTextHex: tokens.subTextHex,
      surfaceCss: tokens.surfaceCss,
      borderCss: tokens.borderCss,
      isDark: tokens.effectiveIsDark,
    });

    const statsHtml = zones.statCards
      .map(
        (st) => `
      <div style="${cssRect(st.card)}background:${
          tokens.surfaceCss
        };border:1px solid ${tokens.borderCss};z-index:10;"></div>
      <div style="${cssRect(
        st.labelBox
      )}display:flex;align-items:center;font-size:13px;font-weight:600;color:${subTextCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          st.labelText
        )}</div>
      <div style="${cssRect(
        st.valueBox
      )}display:flex;align-items:center;font-size:27px;font-weight:800;color:#${
          st.valueColorHex
        };white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          st.valueText
        )}</div>
      ${
        st.trendPill && st.trendText
          ? `<div style="${cssRect(
              st.trendPill
            )}background:${accentCss}1A;color:${accentCss};display:flex;align-items:center;justify-content:center;padding:0 8px;box-sizing:border-box;font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">↗ ${escHtml(
              st.trendText
            )}</div>`
          : ""
      }`
      )
      .join("");

    const insightHtml = zones.insightCard
      ? `
      <div style="${cssRect(
        zones.insightCard.card
      )}background:${accentCss}14;border:1px solid ${accentCss}40;z-index:10;"></div>
      <div style="${cssRect(
        zones.insightCard.textBox
      )}display:flex;align-items:center;font-size:13.5px;font-weight:500;line-height:1.38;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
          zones.insightCard.text
        )}</div>`
      : "";

    bodyZonesHtml = `
      <div style="${cssRect(zones.titleBox)}font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.15;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;color:${subTextCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      ${chartHtml}
      ${statsHtml}
      ${insightHtml}
    `;
  } else if (zones.kind === "closing") {
    const visualHtml = zones.visualFrame
      ? await renderVisualBoxHtml(
          zones.visualFrame,
          zones.primaryImage?.url,
          zones.primaryImage?.fit,
          undefined,
          zones.isHistoricalGuard,
          true
        )
      : "";

    const stepsHtml = zones.stepCards
      .map(
        (st) => `
      <div style="${cssRect(st.card)}background:${
          tokens.surfaceCss
        };border:1px solid ${tokens.borderCss};z-index:10;"></div>
      <div style="${cssRect(
        st.badgeBox
      )}background:${accentCss}20;color:${accentCss};display:flex;align-items:center;padding:0 10px;box-sizing:border-box;font-size:11px;font-weight:800;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">${escHtml(
          st.badgeText
        )}</div>
      <div style="${cssRect(
        st.headingBox
      )}font-size:19.5px;font-weight:800;line-height:1.25;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
          st.headingText
        )}</div>
      <div style="${cssRect(
        st.bodyBox
      )}font-size:14.5px;line-height:1.5;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
          st.bodyText
        )}</div>`
      )
      .join("");

    bodyZonesHtml = `
      <div style="${cssRect(
        zones.bannerCard
      )}background:linear-gradient(135deg, ${accentCss}24 0%, ${
      tokens.surfaceCss
    } 100%);border:1px solid ${accentCss}45;z-index:10;"></div>
      <div style="${cssRect(zones.titleBox)}font-size:${
      zones.titleFontPx
    }px;font-weight:800;line-height:1.18;color:${textCss};overflow:hidden;z-index:10;">${escHtml(
      slide.title
    )}</div>
      <div style="${cssRect(zones.subtitleBox)}font-size:${
      zones.subtitleFontPx
    }px;line-height:1.38;color:${subTextCss};overflow:hidden;z-index:10;">${escHtml(
      slide.subtitle
    )}</div>
      ${visualHtml}
      ${stepsHtml}
    `;
  }

  return `<section class="slide-page" style="position:relative;width:${SLIDE_WIDTH_PX}px;height:${SLIDE_HEIGHT_PX}px;overflow:hidden;background:${
    tokens.bgCss
  };font-family:${fontStack};color:${textCss};">
    ${
      embeddedHeroBg
        ? `<img src="${embeddedHeroBg}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;" />
           <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(7,11,25,0.38) 0%, rgba(7,11,25,${tokens.overlayOpacity}) 52%, rgba(7,11,25,0.92) 100%);"></div>`
        : `<div style="position:absolute;top:-128px;right:-128px;width:420px;height:420px;border-radius:9999px;background:${accentCss};filter:blur(110px);opacity:0.20;"></div>
           <div style="position:absolute;bottom:-144px;left:-112px;width:360px;height:360px;border-radius:9999px;background:${secAccentCss};filter:blur(100px);opacity:0.15;"></div>`
    }

    <!-- Верхний колонтитул -->
    <div style="${cssRect(
      header.badgePill
    )}background:${accentCss}22;border:1px solid ${accentCss}55;color:${
    embeddedHeroBg ? "#FFFFFF" : accentCss
  };display:flex;align-items:center;padding:0 16px;box-sizing:border-box;font-size:${
    header.badgeFontPx
  }px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">
      ✦&nbsp;&nbsp;${escHtml(header.badgeText)}
    </div>

    <div style="${cssRect(header.counterPill)}color:${
    embeddedHeroBg ? "#E2E8F0" : subTextCss
  };background:${
    tokens.effectiveIsDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.05)"
  };border:1px solid ${
    tokens.borderCss
  };display:flex;align-items:center;justify-content:center;font-size:${
    header.counterFontPx
  }px;font-weight:700;z-index:10;">
      ${escHtml(header.counterText)}
    </div>

    ${bodyZonesHtml}

    <!-- Нижний колонтитул -->
    <div style="${cssRect(footer.dividerLine)}background:${
    embeddedHeroBg ? "rgba(255,255,255,0.18)" : tokens.borderCss
  };z-index:10;"></div>
    <div style="${cssRect(footer.sourceBox)}color:${
    embeddedHeroBg ? "rgba(226,232,240,0.88)" : subTextCss
  };font-size:${
    footer.fontPx
  }px;display:flex;align-items:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:10;">
      ${escHtml(footer.sourceText)}
    </div>
    <div style="${cssRect(footer.passportBox)}color:${
    embeddedHeroBg ? "rgba(226,232,240,0.88)" : subTextCss
  };font-size:${
    footer.fontPx
  }px;font-weight:600;display:flex;align-items:center;justify-content:flex-end;z-index:10;">
      ${escHtml(footer.passportText)}
    </div>
  </section>`;
}

/**
 * Резервный серверный PDF-сборщик на базе sharp + pdf-lib (строго 16:9, 960×540 pt),
 * если в окружении контейнера отсутствует бинарник Chromium/Edge.
 */
async function generateFallbackPdfViaPdfLib(
  plans: ComputedSlideLayout[],
  presentationTitle: string
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(presentationTitle);
  pdfDoc.setCreator("SlideAI Server PDF Engine");

  for (const plan of plans) {
    const { slide, tokens, header, footer } = plan;
    const svg = `<svg width="1600" height="900" viewBox="0 0 1280 720" xmlns="http://www.w3.org/2000/svg">
      <rect width="1280" height="720" fill="#${tokens.bgHex}" />
      <rect x="56" y="32" width="${header.badgePill.w}" height="34" rx="17" fill="#${tokens.badgeFillHex}" stroke="#${tokens.badgeBorderHex}" />
      <text x="74" y="54" fill="#${tokens.accentHex}" font-family="Arial, sans-serif" font-size="12" font-weight="bold">${escHtml(
      header.badgeText
    )}</text>
      <text x="1170" y="54" fill="#${tokens.subTextHex}" font-family="Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle">${escHtml(
      header.counterText
    )}</text>
      <text x="56" y="145" fill="#${tokens.textHex}" font-family="Arial, sans-serif" font-size="34" font-weight="bold">${escHtml(
      slide.title.slice(0, 68)
    )}</text>
      <text x="56" y="188" fill="#${tokens.subTextHex}" font-family="Arial, sans-serif" font-size="18">${escHtml(
      slide.subtitle.slice(0, 95)
    )}</text>
      <line x1="56" y1="658" x2="1224" y2="658" stroke="#${tokens.surfaceBorderHex}" />
      <text x="56" y="682" fill="#${tokens.subTextHex}" font-family="Arial, sans-serif" font-size="12">${escHtml(
      footer.sourceText.slice(0, 110)
    )}</text>
      <text x="1224" y="682" fill="#${tokens.subTextHex}" font-family="Arial, sans-serif" font-size="12" text-anchor="end">${escHtml(
      footer.passportText
    )}</text>
    </svg>`;

    const pngBytes = await sharp(Buffer.from(svg)).png().toBuffer();
    const embeddedPng = await pdfDoc.embedPng(pngBytes);
    const page = pdfDoc.addPage([960, 540]); // 16:9
    page.drawImage(embeddedPng, { x: 0, y: 0, width: 960, height: 540 });
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

/**
 * Главный серверный экспортер презентации в многостраничный PDF формата 16:9 (1280×720 px)
 * с полным сохранением градиентов, типографики, карточек, векторных диаграмм и изображений.
 */
export async function generatePdfBuffer(
  rawPresentation: Presentation | Record<string, unknown>
): Promise<Buffer> {
  const presentation = normalizePresentation(
    rawPresentation as Record<string, unknown>
  );

  const totalSlides = presentation.slides.length;
  const plans: ComputedSlideLayout[] = presentation.slides.map((s, idx) =>
    computeSlideLayout({
      slide: s,
      styleId: presentation.styleId,
      fontFamily: presentation.fontFamily,
      imageSource: presentation.imageSource,
      presentationTitle: presentation.title,
      slideNumber: idx + 1,
      totalSlides,
    })
  );

  const chromiumPath = findChromiumExecutablePath();
  if (!chromiumPath) {
    return generateFallbackPdfViaPdfLib(plans, presentation.title);
  }

  const slidePagesHtml: string[] = [];
  for (const p of plans) {
    slidePagesHtml.push(await buildSlideHtmlPage(p));
  }

  const fullDocumentHtml = `<!DOCTYPE html>
<html lang="${escHtml(presentation.language)}">
<head>
  <meta charset="UTF-8" />
  <title>${escHtml(presentation.title)}</title>
  <style>
    @page {
      size: ${SLIDE_WIDTH_PX}px ${SLIDE_HEIGHT_PX}px;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: ${SLIDE_WIDTH_PX}px;
      background: #070B19;
    }
    .slide-page {
      page-break-after: always;
      break-after: page;
    }
    .slide-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  </style>
</head>
<body>
  ${slidePagesHtml.join("\n")}
</body>
</html>`;

  const browser = await getSharedBrowser(chromiumPath);
  const page = await browser.newPage();
  try {
    await page.setViewport({
      width: SLIDE_WIDTH_PX,
      height: SLIDE_HEIGHT_PX,
      deviceScaleFactor: 2,
    });
    await page.setJavaScriptEnabled(false);
    await page.setRequestInterception(true);
    page.on("request", request => {
      if (/^(data:|about:blank)/.test(request.url())) void request.continue();
      else void request.abort();
    });
    await page.setContent(fullDocumentHtml, {
      waitUntil: "load",
      timeout: 30_000,
    });

    const pdfBytes = await page.pdf({
      width: `${SLIDE_WIDTH_PX}px`,
      height: `${SLIDE_HEIGHT_PX}px`,
      printBackground: true,
      margin: { top: "0px", right: "0px", bottom: "0px", left: "0px" },
      preferCSSPageSize: true,
    });

    return Buffer.from(pdfBytes);
  } finally {
    await page.close().catch(() => {});
  }
}

/**
 * Закрывает общий экземпляр браузера (используется при завершении изолированных автотестов).
 */
export async function closeSharedPdfBrowser(): Promise<void> {
  if (!sharedBrowserPromise) return;
  try {
    const b = await sharedBrowserPromise;
    sharedBrowserPromise = null;
    await b.close();
  } catch {
    sharedBrowserPromise = null;
  }
}
