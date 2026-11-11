import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { SlideLayoutType } from "@/types/presentation";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("ru-RU", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return dateString;
  }
}

export const LANGUAGE_LABELS: Record<
  string,
  { label: string; flag: string; native: string }
> = {
  ru: { label: "Русский", flag: "🇷🇺", native: "Русский" },
  kk: { label: "Казахский", flag: "🇰🇿", native: "Қазақша" },
  en: { label: "Английский", flag: "🇬🇧", native: "English" },
};

export const IMAGE_SOURCE_LABELS: Record<
  string,
  { label: string; desc: string }
> = {
  ai: {
    label: "AI-иллюстрации",
    desc: "Автоматический подбор широкоэкранных визуалов без искажения пропорций",
  },
  upload: {
    label: "Загруженные пользователем",
    desc: "Использование ваших собственных фотографий с умным кадрированием 16:9",
  },
  none: {
    label: "Без изображений",
    desc: "Чистая модульная типографика, диаграммы и информационные карточки",
  },
};

/**
 * 8 типов макетов презентационного движка SlideAI
 */
export const LAYOUT_LABELS: Record<
  SlideLayoutType,
  { label: string; shortLabel: string; description: string }
> = {
  title: {
    label: "Титульный слайд",
    shortLabel: "Титульный",
    description: "Главный заголовок, подзаголовок, ключевые акценты и обложка",
  },
  "text-image": {
    label: "Текст + изображение",
    shortLabel: "Текст + фото",
    description: "Структурированные текстовые блоки слева и иллюстрация справа",
  },
  "image-text": {
    label: "Изображение + текст",
    shortLabel: "Фото + текст",
    description: "Крупная фотография слева и аналитические тезисы справа",
  },
  "hero-photo": {
    label: "Большая фотография с заголовком",
    shortLabel: "Фото-обложка",
    description: "Полноэкранный снимок с контрастной вуалью и выразительным заголовком",
  },
  "three-cards": {
    label: "Три информационные карточки",
    shortLabel: "3 карточки",
    description: "Три сбалансированные колонки для ключевых направлений или преимуществ",
  },
  timeline: {
    label: "Таймлайн",
    shortLabel: "Таймлайн",
    description: "Последовательная дорожная карта этапов развития и вех проекта",
  },
  "chart-stats": {
    label: "Диаграмма со статистикой",
    shortLabel: "Диаграмма",
    description: "Наглядная визуализация данных (столбчатая/кольцевая/прогресс) и KPI",
  },
  closing: {
    label: "Заключительный слайд",
    shortLabel: "Финал",
    description: "Итоговые выводы, следующие шаги, контакты и список источников",
  },
};

/**
 * Оптимизирует и сжимает загруженное пользователем изображение в Data URL (до 1440px)
 * без искажения пропорций, чтобы база данных SQLite работала мгновенно.
 */
export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Ошибка чтения файла"));
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (!dataUrl) {
        reject(new Error("Пустой файл"));
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const MAX_W = 1440;
        const MAX_H = 900;
        let { width, height } = img;

        if (width > MAX_W || height > MAX_H) {
          const ratio = Math.min(MAX_W / width, MAX_H / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Проверка контрастности HEX цвета для автоматической защиты читаемости текста
 */
export function isHexColorDark(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Формула относительной яркости YIQ
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq < 140;
}
