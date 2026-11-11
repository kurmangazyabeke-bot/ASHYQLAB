"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderKanban,
  Search,
  Plus,
  Edit3,
  Trash2,
  Copy,
  ArrowRight,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  Calendar,
  Layers,
  Check,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SlideCanvas } from "@/components/slide-canvas";
import { usePresentations } from "@/context/presentation-context";
import { getStyleById } from "@/lib/styles";
import { formatDate, LANGUAGE_LABELS } from "@/lib/utils";
import {
  exportPresentationToPptx,
  exportPresentationToPdf,
} from "@/lib/export-pptx";
import { Presentation } from "@/types/presentation";

export default function LibraryPage() {
  const {
    presentations,
    renamePresentation,
    deletePresentation,
    duplicatePresentation,
    restoreDemos,
  } = usePresentations();

  const [searchQuery, setSearchQuery] = useState("");
  const [langFilter, setLangFilter] = useState<string>("all");

  // Rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");

  // Delete confirmation modal state
  const [projectToDelete, setProjectToDelete] = useState<Presentation | null>(
    null
  );

  // Export progress & status state
  const [exportStatus, setExportStatus] = useState<{
    presId: string;
    title: string;
    format: "pptx" | "pdf";
    percent: number;
    stageLabel: string;
    state: "running" | "success" | "error";
    errorMessage?: string;
  } | null>(null);

  const handleLibraryExport = async (
    pres: Presentation,
    format: "pptx" | "pdf"
  ) => {
    if (exportStatus?.state === "running") return;

    setExportStatus({
      presId: pres.id,
      title: pres.title,
      format,
      percent: 6,
      stageLabel:
        format === "pptx"
          ? "Подготовка экспорта PowerPoint (.pptx)..."
          : "Подготовка серверного экспорта PDF...",
      state: "running",
    });

    try {
      const exporter =
        format === "pptx" ? exportPresentationToPptx : exportPresentationToPdf;
      const res = await exporter(pres, (upd) => {
        setExportStatus((prev) =>
          prev
            ? {
                ...prev,
                percent: upd.percent,
                stageLabel: upd.stageLabel,
              }
            : null
        );
      });

      setExportStatus({
        presId: pres.id,
        title: pres.title,
        format,
        percent: 100,
        stageLabel: `Готово: файл «${res.filename}» скачан.`,
        state: "success",
      });
    } catch (err) {
      setExportStatus({
        presId: pres.id,
        title: pres.title,
        format,
        percent: 0,
        stageLabel: "",
        state: "error",
        errorMessage:
          err instanceof Error
            ? err.message
            : "Не удалось экспортировать презентацию.",
      });
    }
  };

  const filtered = presentations.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.audience.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLang = langFilter === "all" || p.language === langFilter;
    return matchesSearch && matchesLang;
  });

  const handleStartRename = (pres: Presentation) => {
    setEditingId(pres.id);
    setEditingTitle(pres.title);
  };

  const handleSaveRename = async (id: string) => {
    if (editingTitle.trim()) {
      await renamePresentation(id, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle("");
  };

  const handleConfirmDelete = async () => {
    if (!projectToDelete) return;
    await deletePresentation(projectToDelete.id);
    setProjectToDelete(null);
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <Badge variant="glow" className="gap-1.5">
              <FolderKanban className="h-3.5 w-3.5" />
              Презентации в вашем аккаунте
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              Библиотека проектов
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
              Все ваши сгенерированные и демонстрационные презентации.
              Переименовывайте, дублируйте, удаляйте или открывайте проекты в
              студийном редакторе.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={restoreDemos}
              title="Восстановить демонстрационные презентации"
            >
              <RotateCcw className="h-3.5 w-3.5 text-violet-500" />
              Демо-проекты
            </Button>
            <Link href="/create">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Создать презентацию
              </Button>
            </Link>
          </div>
        </div>

        {/* Search & Language Filter Bar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card/70 p-3 backdrop-blur-md">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по названию, теме или целевой аудитории..."
              className="pl-10 h-10 bg-background/60"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {[
              { id: "all", label: "Все языки" },
              { id: "ru", label: "🇷🇺 Русский" },
              { id: "kk", label: "🇰🇿 Қазақша" },
              { id: "en", label: "🇬🇧 English" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLangFilter(tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  langFilter === tab.id
                    ? "bg-violet-600 text-white shadow-sm"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Export Progress / Error / Success Banner */}
        {exportStatus && (
          <div
            className={`rounded-2xl border p-4 transition-all ${
              exportStatus.state === "error"
                ? "border-rose-500/40 bg-rose-500/10"
                : exportStatus.state === "success"
                  ? "border-emerald-500/40 bg-emerald-500/10"
                  : "border-violet-500/40 bg-violet-500/10"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {exportStatus.state === "running" && (
                  <Loader2 className="h-4 w-4 text-violet-500 animate-spin mt-0.5 shrink-0" />
                )}
                {exportStatus.state === "success" && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                )}
                {exportStatus.state === "error" && (
                  <AlertTriangle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                )}
                <div className="space-y-1">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Download className="h-3.5 w-3.5 opacity-80" />
                    Экспорт {exportStatus.format.toUpperCase()} — «
                    {exportStatus.title}»
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {exportStatus.state === "error"
                      ? exportStatus.errorMessage
                      : exportStatus.stageLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {exportStatus.state === "running" && (
                  <span className="text-xs font-extrabold tabular-nums text-violet-500">
                    {exportStatus.percent}%
                  </span>
                )}
                {exportStatus.state !== "running" && (
                  <button
                    type="button"
                    onClick={() => setExportStatus(null)}
                    className="p-1 rounded-lg hover:bg-background/60 text-muted-foreground hover:text-foreground"
                    title="Скрыть уведомление"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {exportStatus.state === "running" && (
              <div className="mt-2.5 h-1.5 w-full rounded-full bg-background/70 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 transition-all duration-200"
                  style={{ width: `${exportStatus.percent}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Projects Grid */}
        {filtered.length === 0 ? (
          <Card className="border-dashed border-border p-12 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-500">
              <Sparkles className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold">Проекты не найдены</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Попробуйте изменить поисковый запрос, восстановить демо-проекты
                или сгенерировать новую презентацию.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" onClick={restoreDemos}>
                <RotateCcw className="h-4 w-4" />
                Восстановить демо
              </Button>
              <Link href="/create">
                <Button>
                  <Plus className="h-4 w-4" />
                  Создать презентацию
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((pres, idx) => {
              const style = getStyleById(pres.styleId);
              const langInfo =
                LANGUAGE_LABELS[pres.language] || LANGUAGE_LABELS.ru;
              const coverSlide = pres.slides[0] || {
                id: "fallback",
                order: 1,
                layout: "title" as const,
                title: pres.title,
                subtitle: pres.topic,
                textBlocks: [],
                images: [],
                charts: [],
                style: {},
                sources: [],
              };
              const isRenaming = editingId === pres.id;

              return (
                <motion.div
                  key={pres.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <Card className="group h-full flex flex-col overflow-hidden border-border/80 hover:border-violet-500/40 hover:shadow-xl transition-all">
                    {/* 16:9 Slide Cover Thumbnail */}
                    <div className="p-3.5 pb-0">
                      <div className="relative rounded-xl overflow-hidden shadow">
                        <SlideCanvas
                          slide={coverSlide}
                          stylePreset={style}
                          imageSource={pres.imageSource}
                          mode="thumbnail"
                          slideNumber={1}
                          totalSlides={pres.slides.length}
                        />

                        {/* Hover Overlay to Reopen */}
                        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <Link href={`/editor/${pres.id}`}>
                            <Button size="sm" className="shadow-lg">
                              Открыть проект
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>

                    <CardContent className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2.5">
                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {pres.isDemo && (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-300 font-bold"
                            >
                              Демо
                            </Badge>
                          )}
                          <Badge variant="secondary" className="text-[10px]">
                            {langInfo.flag} {langInfo.label}
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">
                            <Layers className="h-3 w-3 mr-1 text-violet-500" />
                            {pres.slides.length} сл.
                          </Badge>
                          <Badge variant="glow" className="text-[10px]">
                            {style.name}
                          </Badge>
                        </div>

                        {/* Title or Inline Rename Input */}
                        {isRenaming ? (
                          <div className="flex items-center gap-1.5 pt-1">
                            <Input
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter")
                                  handleSaveRename(pres.id);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              autoFocus
                              className="h-8 text-xs font-bold"
                            />
                            <Button
                              size="icon"
                              variant="default"
                              className="h-8 w-8 shrink-0"
                              onClick={() => handleSaveRename(pres.id)}
                              title="Сохранить название"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="outline"
                              className="h-8 w-8 shrink-0"
                              onClick={() => setEditingId(null)}
                              title="Отмена"
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/editor/${pres.id}`}
                              className="font-bold text-base leading-snug hover:text-violet-500 transition-colors line-clamp-2"
                            >
                              {pres.title}
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleStartRename(pres)}
                              className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
                              title="Переименовать проект"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {pres.topic}
                        </p>
                      </div>

                      {/* Footer Metadata & Action Buttons */}
                      <div className="pt-3 border-t border-border/60 space-y-3">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(pres.updatedAt)}
                          </span>
                          <span className="truncate max-w-[130px]">
                            {pres.audience}
                          </span>
                        </div>

                        {/* Direct Export Buttons: PPTX & PDF */}
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={exportStatus?.state === "running"}
                            onClick={() => handleLibraryExport(pres, "pptx")}
                            className="h-8 text-[11px] font-semibold gap-1.5"
                            title="Скачать редактируемую презентацию PowerPoint (.pptx)"
                          >
                            {exportStatus?.state === "running" &&
                            exportStatus.presId === pres.id &&
                            exportStatus.format === "pptx" ? (
                              <Loader2 className="h-3.5 w-3.5 text-violet-500 animate-spin" />
                            ) : (
                              <FileSpreadsheet className="h-3.5 w-3.5 text-violet-500" />
                            )}
                            Скачать PPTX
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={exportStatus?.state === "running"}
                            onClick={() => handleLibraryExport(pres, "pdf")}
                            className="h-8 text-[11px] font-semibold gap-1.5"
                            title="Скачать документ PDF формата 16:9"
                          >
                            {exportStatus?.state === "running" &&
                            exportStatus.presId === pres.id &&
                            exportStatus.format === "pdf" ? (
                              <Loader2 className="h-3.5 w-3.5 text-cyan-500 animate-spin" />
                            ) : (
                              <FileText className="h-3.5 w-3.5 text-cyan-500" />
                            )}
                            Скачать PDF
                          </Button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/editor/${pres.id}`} className="flex-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full text-xs font-semibold"
                            >
                              Открыть в редакторе
                            </Button>
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleStartRename(pres)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-background hover:border-violet-500/40 text-muted-foreground hover:text-foreground transition-colors"
                            title="Переименовать"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => duplicatePresentation(pres.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-background hover:border-violet-500/40 text-muted-foreground hover:text-foreground transition-colors"
                            title="Дублировать проект"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setProjectToDelete(pres)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/70 bg-background hover:border-rose-500/40 text-muted-foreground hover:text-rose-500 transition-colors"
                            title="Удалить презентацию"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog
        open={!!projectToDelete}
        onOpenChange={(open) => !open && setProjectToDelete(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Удалить презентацию?</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите удалить проект «{projectToDelete?.title}»?
              Это действие удалит презентацию из библиотеки.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              variant="outline"
              onClick={() => setProjectToDelete(null)}
            >
              Отмена
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              <Trash2 className="h-4 w-4" />
              Удалить проект
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
