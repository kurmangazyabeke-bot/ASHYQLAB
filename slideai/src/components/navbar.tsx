"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Wand2,
  Home,
  BookOpen,
  FileText,
  Gamepad2,
  ArrowLeft,
  Instagram,
  Menu,
  X,
  FolderKanban,
  LayoutTemplate,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { usePresentations } from "@/context/presentation-context";
import { PresentationLanguage } from "@/types/presentation";

export function Navbar() {
  const pathname = usePathname();
  const { presentations, pendingConfig, setPendingConfig } = usePresentations();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeUiLang, setActiveUiLang] = useState<PresentationLanguage>("kk");

  useEffect(() => {
    if (pendingConfig?.language) {
      setActiveUiLang(pendingConfig.language);
    }
  }, [pendingConfig?.language]);

  const handleSelectLanguage = (lang: PresentationLanguage) => {
    setActiveUiLang(lang);
    if (pendingConfig) {
      setPendingConfig({
        ...pendingConfig,
        language: lang,
      });
    }
  };

  const firstPresId =
    presentations[0]?.id || "pres-1794377572346-5ewfv";

  return (
    <header className="sticky top-0 z-40 w-full pt-3.5 pb-2 px-3 sm:px-6 pointer-events-none">
      <div className="mx-auto max-w-6xl flex items-center justify-center gap-2.5 pointer-events-auto">
        {/* Main Floating Pill Bar (1:1 AshyqLab design) */}
        <div className="flex items-center justify-between lg:justify-start gap-1.5 sm:gap-2.5 rounded-full border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3 sm:px-4 py-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.06)] backdrop-blur-xl w-full lg:w-auto">
          {/* Brand Logo + AI Слайдтар Badge */}
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-900 via-purple-700 to-rose-600 text-white shadow-sm transition-transform group-hover:scale-105">
                <Wand2 className="h-3.5 w-3.5" />
              </div>
              <span className="text-[15px] font-black tracking-tight text-slate-900 dark:text-white">
                Ashyq<span className="text-[#E11D48]">Lab</span>
              </span>
            </Link>

            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200/80 dark:border-rose-800/70 px-2.5 py-0.5 text-[11px] font-bold text-[#E11D48] dark:text-rose-300"
            >
              <Wand2 className="h-2.5 w-2.5" />
              <span>AI Слайдтар</span>
            </Link>
          </div>

          {/* Desktop Navigation Items */}
          <nav className="hidden lg:flex items-center gap-1 pl-1">
            <Link
              href="/"
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                pathname === "/ home-overview"
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800"
              )}
            >
              <Home className="h-3.5 w-3.5 text-slate-500" />
              <span>Басты</span>
            </Link>

            <Link
              href="/create"
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                pathname === "/create"
                  ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800"
              )}
            >
              <BookOpen className="h-3.5 w-3.5 text-slate-500" />
              <span>Пәндер</span>
              <span className="rounded-md bg-emerald-500 px-1.5 py-0.2 text-[10px] font-extrabold text-white leading-tight">
                7-11
              </span>
            </Link>

            <Link
              href={`/editor/${firstPresId}`}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                pathname.startsWith("/editor")
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800"
              )}
            >
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              <span>AI Құжаттар</span>
            </Link>

            <Link
              href="/library"
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                pathname === "/library"
                  ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-100/80 dark:hover:bg-slate-800"
              )}
            >
              <Gamepad2 className="h-3.5 w-3.5 text-slate-500" />
              <span>Ойындар</span>
            </Link>

            <Link
              href="/"
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all shadow-sm",
                pathname === "/" || pathname === "/generate"
                  ? "bg-[#0F172A] text-white dark:bg-white dark:text-slate-900"
                  : "bg-[#0F172A]/90 text-white hover:bg-[#0F172A]"
              )}
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Слайдтар</span>
            </Link>
          </nav>

          {/* Right Controls inside Pill: Cabinet + Instagram + Language Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 pl-1">
            <Link
              href="/library"
              className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 pl-1.5 pr-3 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-2xs"
              title={`Библиотека презентаций (${presentations.length})`}
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0F172A] text-[10px] font-black text-white">
                A
              </span>
              <span>Менің кабинетім</span>
            </Link>

            <a
              href={"https://www.instagram.com/ashyqlab?srtk=Y3owb205MGZkemNs&utm_source=qr"}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:flex h-7 w-7 items-center justify-center rounded-full border border-rose-200/80 bg-rose-50/50 text-rose-500 hover:bg-rose-100/70 transition-colors"
              title="Instagram AshyqLab"
              aria-label="Instagram"
            >
              <Instagram className="h-3.5 w-3.5" />
            </a>

            {/* RU | ҚАЗ | EN Switcher */}
            <div className="flex items-center rounded-full bg-slate-100/90 dark:bg-slate-800 p-0.5 border border-slate-200/60 dark:border-slate-700">
              {(
                [
                  { code: "ru", label: "RU" },
                  { code: "kk", label: "ҚАЗ" },
                  { code: "en", label: "EN" },
                ] as const
              ).map((item) => {
                const isSelected = activeUiLang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleSelectLanguage(item.code)}
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-all",
                      isSelected
                        ? "bg-[#0F172A] text-white shadow-2xs"
                        : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex lg:hidden h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700"
              aria-label="Меню"
            >
              {mobileMenuOpen ? (
                <X className="h-3.5 w-3.5" />
              ) : (
                <Menu className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Detached Right Pill: ← Басты бет */}
        <Link
          href="/"
          className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-[0_8px_24px_rgba(15,23,42,0.05)] hover:bg-slate-50 transition-all shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-slate-500" />
          <span>Басты бет</span>
        </Link>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-2 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white/98 p-3 shadow-xl backdrop-blur-xl space-y-1.5 pointer-events-auto">
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <Wand2 className="h-4 w-4 text-rose-500" />
            <span>AI Слайдтар (Главная)</span>
          </Link>
          <Link
            href="/create"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <BookOpen className="h-4 w-4 text-emerald-600" />
            <span>Пәндер (7–11) • Расширенный конструктор</span>
          </Link>
          <Link
            href={`/editor/${firstPresId}`}
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <LayoutTemplate className="h-4 w-4 text-indigo-600" />
            <span>Редактор презентаций</span>
          </Link>
          <Link
            href="/library"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <span className="flex items-center gap-2.5">
              <FolderKanban className="h-4 w-4 text-slate-600" />
              <span>Менің кабинетім (Мои презентации)</span>
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
              {presentations.length}
            </span>
          </Link>
        </div>
      )}
    </header>
  );
}
