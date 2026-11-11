/**
 * Формирование корректных и безопасных имён файлов при экспорте презентаций (.pptx / .pdf / .json)
 * с полной поддержкой русского, казахского и английского языков (RFC 5987 Content-Disposition).
 */

export function buildSafePresentationFilename(
  rawTitle: string | undefined,
  extension: "pptx" | "pdf" | "json"
): {
  fullFilename: string;
  asciiFallbackFilename: string;
  contentDisposition: string;
} {
  const cleaned = (rawTitle || "")
    .replace(/[\r\n\t]+/g, " ")
    // Удаляем запрещённые файловой системой символы Windows / macOS / Linux
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "")
    // Схлопываем пробелы и дефисы
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 72)
    .replace(/[.\s]+$/g, "");

  const baseUnicode = cleaned || "SlideAI-Presentation";
  const fullFilename = `${baseUnicode}.${extension}`;

  // Надёжная транслитерация для ASCII fallback параметра filename="..." в HTTP-заголовке
  const cyrToLat: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "yo",
    ж: "zh", з: "z", и: "i", й: "y", к: "k", қ: "q", л: "l", м: "m",
    н: "n", ң: "ng", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t",
    у: "u", ұ: "u", ү: "u", ф: "f", х: "kh", һ: "h", ц: "ts", ч: "ch",
    ш: "sh", щ: "shch", ъ: "", ы: "y", і: "i", ь: "", э: "e", ю: "yu", я: "ya",
  };

  const transliterated = baseUnicode
    .split("")
    .map((ch) => {
      const lower = ch.toLowerCase();
      if (cyrToLat[lower] !== undefined) {
        const mapped = cyrToLat[lower];
        return ch !== lower && mapped
          ? mapped[0].toUpperCase() + mapped.slice(1)
          : mapped;
      }
      return /[a-zA-Z0-9\-_ ]/.test(ch) ? ch : "";
    })
    .join("")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);

  const asciiBase = transliterated || "SlideAI-Presentation";
  const asciiFallbackFilename = `${asciiBase}.${extension}`;
  const encodedUtf8 = encodeURIComponent(fullFilename).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );

  const contentDisposition = `attachment; filename="${asciiFallbackFilename}"; filename*=UTF-8''${encodedUtf8}`;

  return {
    fullFilename,
    asciiFallbackFilename,
    contentDisposition,
  };
}
