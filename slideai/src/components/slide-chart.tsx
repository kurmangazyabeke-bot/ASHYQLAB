"use client";

import React from "react";
import { SlideChart } from "@/types/presentation";

interface SlideChartRendererProps {
  chart: SlideChart;
  palette: string[];
  textHex: string;
  subTextHex: string;
  surfaceCss: string;
  borderCss: string;
  isDark: boolean;
}

export function SlideChartRenderer({
  chart,
  palette,
  textHex,
  subTextHex,
  surfaceCss,
  borderCss,
  isDark,
}: SlideChartRendererProps) {
  const items = (chart.data || []).slice(0, 6);
  const maxVal = Math.max(1, ...items.map((d) => Number(d.value) || 0));
  const unit = chart.unit || "";

  // 1. КОЛЬЦЕВАЯ ДИАГРАММА (DONUT)
  if (chart.type === "donut") {
    const total = Math.max(
      1,
      items.reduce((acc, d) => acc + Math.max(0, Number(d.value) || 0), 0)
    );
    const radius = 84;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return (
      <div
        className="h-full w-full rounded-2xl p-6 flex flex-col justify-between overflow-hidden"
        style={{
          background: surfaceCss,
          border: `1px solid ${borderCss}`,
        }}
      >
        <div
          className="text-[16px] font-bold truncate"
          style={{ color: textHex }}
        >
          {chart.title}
        </div>

        <div className="flex items-center justify-around gap-6 my-auto py-2">
          <div className="relative w-[210px] h-[210px] shrink-0 flex items-center justify-center">
            <svg
              width="210"
              height="210"
              viewBox="0 0 210 210"
              className="-rotate-90"
            >
              <circle
                cx="105"
                cy="105"
                r={radius}
                fill="transparent"
                stroke={isDark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"}
                strokeWidth="26"
              />
              {items.map((d, idx) => {
                const val = Math.max(0, Number(d.value) || 0);
                const fraction = val / total;
                const dash = fraction * circumference;
                const offset = -cumulative * circumference;
                cumulative += fraction;
                const color = d.color || palette[idx % palette.length];

                return (
                  <circle
                    key={idx}
                    cx="105"
                    cy="105"
                    r={radius}
                    fill="transparent"
                    stroke={color}
                    strokeWidth="26"
                    strokeDasharray={`${Math.max(0, dash - 3)} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span
                className="text-[28px] font-extrabold leading-none"
                style={{ color: textHex }}
              >
                {items[0] ? `${items[0].value}${unit}` : "100%"}
              </span>
              <span
                className="text-[12px] font-medium mt-1 truncate max-w-[120px]"
                style={{ color: subTextHex }}
              >
                {items[0]?.label || "Лидер"}
              </span>
            </div>
          </div>

          {/* Легенда */}
          <div className="flex-1 space-y-3 min-w-0">
            {items.map((d, idx) => {
              const color = d.color || palette[idx % palette.length];
              const pct = Math.round(((Number(d.value) || 0) / total) * 100);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 text-[14px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span
                      className="font-semibold truncate"
                      style={{ color: textHex }}
                    >
                      {d.label}
                    </span>
                  </div>
                  <span
                    className="font-bold shrink-0"
                    style={{ color: subTextHex }}
                  >
                    {d.value}
                    {unit} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. ГОРИЗОНТАЛЬНЫЙ ПРОГРЕСС-РЕЙТИНГ (PROGRESS)
  if (chart.type === "progress") {
    return (
      <div
        className="h-full w-full rounded-2xl p-6 flex flex-col justify-between overflow-hidden"
        style={{
          background: surfaceCss,
          border: `1px solid ${borderCss}`,
        }}
      >
        <div
          className="text-[16px] font-bold truncate"
          style={{ color: textHex }}
        >
          {chart.title}
        </div>

        <div className="space-y-4 my-auto">
          {items.map((d, idx) => {
            const color = d.color || palette[idx % palette.length];
            const widthPct = Math.min(
              100,
              Math.max(8, ((Number(d.value) || 0) / maxVal) * 100)
            );
            return (
              <div key={idx} className="space-y-1.5">
                <div className="flex items-center justify-between text-[14px]">
                  <span
                    className="font-semibold truncate pr-4"
                    style={{ color: textHex }}
                  >
                    {d.label}
                  </span>
                  <span className="font-extrabold shrink-0" style={{ color }}>
                    {d.value}
                    {unit}
                  </span>
                </div>
                <div
                  className="h-3.5 w-full rounded-full overflow-hidden"
                  style={{
                    backgroundColor: isDark
                      ? "rgba(255,255,255,0.09)"
                      : "rgba(15,23,42,0.08)",
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. СТОЛБЧАТАЯ ДИАГРАММА (BAR - по умолчанию)
  return (
    <div
      className="h-full w-full rounded-2xl p-6 flex flex-col justify-between overflow-hidden"
      style={{
        background: surfaceCss,
        border: `1px solid ${borderCss}`,
      }}
    >
      <div
        className="text-[16px] font-bold truncate"
        style={{ color: textHex }}
      >
        {chart.title}
      </div>

      <div className="flex-1 flex items-end justify-around gap-5 pt-8 pb-2 px-2">
        {items.map((d, idx) => {
          const val = Number(d.value) || 0;
          const heightPct = Math.min(100, Math.max(12, (val / maxVal) * 100));
          const color = d.color || palette[idx % palette.length];

          return (
            <div
              key={idx}
              className="flex-1 h-full flex flex-col items-center justify-end gap-2 min-w-0"
            >
              <span
                className="text-[15px] font-extrabold shrink-0"
                style={{ color: textHex }}
              >
                {val}
                {unit}
              </span>
              <div
                className="w-full max-w-[78px] flex-1 flex items-end rounded-t-xl overflow-hidden"
                style={{
                  backgroundColor: isDark
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(15,23,42,0.05)",
                }}
              >
                <div
                  className="w-full rounded-t-xl transition-all duration-300"
                  style={{
                    height: `${heightPct}%`,
                    background: `linear-gradient(180deg, ${color} 0%, ${color}CC 100%)`,
                  }}
                />
              </div>
              <span
                className="text-[13px] font-semibold truncate w-full text-center"
                style={{ color: subTextHex }}
              >
                {d.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
