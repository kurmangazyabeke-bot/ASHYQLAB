import { slideFetch } from "../../integration/client";
import { Presentation } from "@/types/presentation";
import { buildSafePresentationFilename } from "@/lib/export-filename";

export interface ExportProgressUpdate {
  percent: number;
  stageLabel: string;
}

export class ExportPresentationError extends Error {
  public readonly code: string;
  public readonly statusCode?: number;

  constructor(message: string, code = "EXPORT_ERROR", statusCode?: number) {
    super(message);
    this.name = "ExportPresentationError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5_000);
}

async function runServerExportDownload(params: {
  endpoint: "/api/export/pptx" | "/api/export/pdf";
  format: "pptx" | "pdf";
  presentation: Presentation;
  stages: { at: number; label: string }[];
  onProgress?: (update: ExportProgressUpdate) => void;
}): Promise<{ filename: string; sizeBytes: number }> {
  const { endpoint, format, presentation, stages, onProgress } = params;

  if (!presentation || !Array.isArray(presentation.slides) || presentation.slides.length === 0) {
    throw new ExportPresentationError(
      "В презентации нет слайдов для экспорта.",
      "EXPORT_EMPTY"
    );
  }

  let currentPercent = 8;
  onProgress?.({
    percent: currentPercent,
    stageLabel: stages[0]?.label || "Подготовка данных презентации...",
  });

  const progressTimer = setInterval(() => {
    if (currentPercent >= 88) return;
    currentPercent = Math.min(88, currentPercent + (currentPercent < 50 ? 9 : 4));
    const activeStage =
      [...stages].reverse().find((s) => currentPercent >= s.at) || stages[0];
    onProgress?.({
      percent: currentPercent,
      stageLabel: activeStage.label,
    });
  }, 240);

  try {
    const response = await slideFetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ presentation }),
    });

    if (!response.ok) {
      let errMsg =
        format === "pptx"
          ? `Ошибка экспорта PowerPoint (HTTP ${response.status})`
          : `Ошибка серверного экспорта PDF (HTTP ${response.status})`;
      let errCode = `HTTP_${response.status}`;

      try {
        const errJson = (await response.json()) as {
          error?: string;
          code?: string;
        };
        if (errJson?.error) errMsg = errJson.error;
        if (errJson?.code) errCode = errJson.code;
      } catch {
        // используем сообщение по умолчанию
      }

      throw new ExportPresentationError(errMsg, errCode, response.status);
    }

    onProgress?.({
      percent: 94,
      stageLabel:
        format === "pptx"
          ? "Получение готового файла PowerPoint (.pptx)..."
          : "Получение готового документа PDF...",
    });

    const blob = await response.blob();
    if (blob.size === 0) {
      throw new ExportPresentationError(
        "Сервер вернул пустой файл при экспорте презентации.",
        "EXPORT_EMPTY_FILE"
      );
    }

    const headerFilename = response.headers.get("X-Export-Filename");
    const { fullFilename } = buildSafePresentationFilename(
      presentation.title,
      format
    );
    const resolvedFilename = headerFilename
      ? decodeURIComponent(headerFilename)
      : fullFilename;

    triggerBlobDownload(blob, resolvedFilename);

    onProgress?.({
      percent: 100,
      stageLabel: `Готово! Файл «${resolvedFilename}» сохранён.`,
    });

    return {
      filename: resolvedFilename,
      sizeBytes: blob.size,
    };
  } catch (err) {
    if (err instanceof ExportPresentationError) {
      throw err;
    }
    throw new ExportPresentationError(
      err instanceof Error && err.message
        ? `Сбой соединения при экспорте: ${err.message}`
        : "Не удалось выполнить экспорт презентации. Проверьте подключение и повторите попытку.",
      "EXPORT_NETWORK_ERROR"
    );
  } finally {
    clearInterval(progressTimer);
  }
}

/**
 * Экспорт презентации в редактируемый формат Microsoft PowerPoint (.pptx) через PptxGenJS
 */
export async function exportPresentationToPptx(
  presentation: Presentation,
  onProgress?: (update: ExportProgressUpdate) => void
): Promise<{ filename: string; sizeBytes: number }> {
  return runServerExportDownload({
    endpoint: "/api/export/pptx",
    format: "pptx",
    presentation,
    onProgress,
    stages: [
      {
        at: 0,
        label: `Расчёт координат 16:9 для ${presentation.slides.length} слайдов...`,
      },
      {
        at: 28,
        label: "Обработка HD-изображений и фонов темы...",
      },
      {
        at: 56,
        label:
          "Генерация редактируемых заголовков, фигур и диаграмм (PptxGenJS)...",
      },
      {
        at: 80,
        label: "Упаковка документа Microsoft PowerPoint (.pptx)...",
      },
    ],
  });
}

/**
 * Серверный экспорт презентации в документ PDF формата 16:9 с сохранением визуального оформления
 */
export async function exportPresentationToPdf(
  presentation: Presentation,
  onProgress?: (update: ExportProgressUpdate) => void
): Promise<{ filename: string; sizeBytes: number }> {
  return runServerExportDownload({
    endpoint: "/api/export/pdf",
    format: "pdf",
    presentation,
    onProgress,
    stages: [
      {
        at: 0,
        label: `Отправка ${presentation.slides.length} слайдов на сервер рендеринга...`,
      },
      {
        at: 30,
        label: "Встраивание шрифтов, градиентов темы и иллюстраций 16:9...",
      },
      {
        at: 60,
        label: "Серверный рендеринг многостраничного PDF высокой чёткости...",
      },
      {
        at: 82,
        label: "Финализация PDF-документа...",
      },
    ],
  });
}

/**
 * Экспорт единой JSON-модели презентации с безопасным именем файла
 */
export function exportPresentationToJson(presentation: Presentation): string {
  const { fullFilename } = buildSafePresentationFilename(
    presentation.title,
    "json"
  );
  const blob = new Blob([JSON.stringify(presentation, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  triggerBlobDownload(blob, fullFilename);
  return fullFilename;
}
