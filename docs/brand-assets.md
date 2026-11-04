# Логотип AshyqLab

31 октября 2026. Пользователь предоставил знак открытой книги с тремя растущими элементами. Логотип платформы заменён на этот знак; название AshyqLab сохранено.

## Файлы

- `assets/brand/logo-source.png` — присланный оригинал без изменений.
- `assets/brand/logo-master.png` — прозрачная версия, подготовленная встроенным image_gen.
- `assets/logo-book.png` — PNG 512×512 для интерфейса.
- `assets/favicon-book-32.png` — PNG 32×32 для вкладки браузера.
- `assets/apple-touch-book.png` — PNG 180×180 для значка устройства.
- `assets/logo.png` — копия нового логотипа для совместимости со старыми ссылками.
- `assets/brand/previous-logo.png` — сохранённый прежний логотип.

Прозрачность создана встроенным инструментом image_gen; fallback CLI/API не использовался. Производственные размеры получены из готового прозрачного master через sharp с сохранением alpha, без перерисовки знака. Ссылки используют новые имена, чтобы браузер не показывал закешированный прежний знак. Значки Google и других сторонних сервисов не изменялись.

## Промпт обработки

Use case: background-extraction. Edit target: the attached logo. Prepare this exact existing logo for a website header and favicon. Preserve the precise open-book silhouette, all its layered navy/blue and coral/pink gradient pages, their arrangement, and the THREE rising rounded quadrilateral shapes above the book. Preserve the original proportions and colors. REMOVE ONLY the white/gray/dark blurred background and the broad atmospheric glow/haze surrounding the shapes. Background must be truly transparent alpha, including negative space between the book and rising shapes. Keep clean crisp antialiased silhouette edges and subtle gradients INSIDE the shapes. No additional objects, no added text, no redesign, no watermark, no drop shadow outside the mark. Center the full intact mark in a square image, reasonably tight framing with approximately 6 percent transparent padding around its outermost bounds, making it legible as a small brand symbol.
