import sharp from "sharp";
import { logAiEvent } from "@/lib/ai/logger";

export interface WikimediaPhotoResult {
  bytes: Buffer;
  mimeType: string;
  sourceUrl: string;
  title: string;
  attribution: string;
}

const WIKIMEDIA_USER_AGENT =
  "SlideAI-AshyqLab-Platform/2.0 (https://ashyqlab.kz; educational-ai-slides)";

/**
 * Словарь частых имён, опечаток и транслитераций реальных личностей (Казахстан и мир),
 * обеспечивающий 100% точное сопоставление с международными архивами Wikimedia Commons и Wikipedia.
 */
const KNOWN_PERSON_ALIASES: Array<{
  pattern: RegExp;
  canonicalEn: string;
  canonicalRu: string;
  searchQueries: string[];
}> = [
  {
    pattern: /димаш|дмаш|dimash|құдайберген|кудайберген|kudaibergen/i,
    canonicalEn: "Dimash Kudaibergen",
    canonicalRu: "Димаш Кудайберген",
    searchQueries: [
      "Dimash Kudaibergen",
      "Kudaibergen at New Wave",
      "Dimash in Universal Show",
      "Димаш Кудайберген",
    ],
  },
  {
    pattern: /абай\s+құнанбай|абай\s+кунанба|абай\s+мұрасы|\babai\s+kunanba|\babay\s+qunanba/i,
    canonicalEn: "Abai Qunanbaiuly",
    canonicalRu: "Абай Кунанбаев",
    searchQueries: ["Abai Kunanbaev", "Abai Qunanbaiuly", "Абай Кунанбаев"],
  },
  {
    pattern: /әл-фараби|аль-фараби|al-farabi|alpharabius/i,
    canonicalEn: "Al-Farabi",
    canonicalRu: "Аль-Фараби",
    searchQueries: ["Al-Farabi", "Аль-Фараби"],
  },
  {
    pattern: /қаныш\s+сәтбаев|каныш\s+сатпаев|kanysh\s+satbayev|satpaev/i,
    canonicalEn: "Kanysh Satbayev",
    canonicalRu: "Каныш Сатпаев",
    searchQueries: ["Kanysh Satbayev", "Каныш Сатпаев"],
  },
  {
    pattern: /шоқан\s+уәлихан|чокан\s+валихан|shoqan\s+walikhanov/i,
    canonicalEn: "Shoqan Walikhanov",
    canonicalRu: "Чокан Валиханов",
    searchQueries: ["Shoqan Walikhanov", "Chokan Valikhanov", "Чокан Валиханов"],
  },
  {
    pattern: /ыбырай\s+алтынсарин|ибрай\s+алтынсарин|ibrai\s+altynsarin/i,
    canonicalEn: "Ibrai Altynsarin",
    canonicalRu: "Ибрай Алтынсарин",
    searchQueries: ["Ibrai Altynsarin", "Ибрай Алтынсарин"],
  },
  {
    pattern: /ахмет\s+байтұрсын|ахмет\s+байтурсын|akhmet\s+baitursyn/i,
    canonicalEn: "Akhmet Baitursynuly",
    canonicalRu: "Ахмет Байтурсынов",
    searchQueries: ["Akhmet Baitursynuly", "Ахмет Байтурсынов"],
  },
  {
    pattern: /мұхтар\s+әуезов|мухтар\s+ауэзов|mukhtar\s+auezov/i,
    canonicalEn: "Mukhtar Auezov",
    canonicalRu: "Мухтар Ауэзов",
    searchQueries: ["Mukhtar Auezov", "Мухтар Ауэзов"],
  },
  {
    pattern: /құрманғазы|курмангазы|kurmangazy/i,
    canonicalEn: "Kurmangazy Sagyrbayuly",
    canonicalRu: "Курмангазы Сагырбайулы",
    searchQueries: ["Kurmangazy Sagyrbayuly", "Kurmangazy", "Курмангазы"],
  },
  {
    pattern: /бауыржан\s+момышұлы|бауржан\s+момышулы|baurzhan\s+momyshuly/i,
    canonicalEn: "Baurzhan Momyshuly",
    canonicalRu: "Бауыржан Момышулы",
    searchQueries: ["Baurzhan Momyshuly", "Бауыржан Момышулы"],
  },
  {
    pattern: /тоқаев|токаев|tokayev/i,
    canonicalEn: "Kassym-Jomart Tokayev",
    canonicalRu: "Касым-Жомарт Токаев",
    searchQueries: ["Kassym-Jomart Tokayev", "Касым-Жомарт Токаев"],
  },
  {
    pattern: /головкин|golovkin|\bggg\b/i,
    canonicalEn: "Gennady Golovkin",
    canonicalRu: "Геннадий Головкин",
    searchQueries: ["Gennady Golovkin", "Геннадий Головкин"],
  },
  {
    pattern: /рыбакина|rybakina/i,
    canonicalEn: "Elena Rybakina",
    canonicalRu: "Елена Рыбакина",
    searchQueries: ["Elena Rybakina", "Елена Рыбакина"],
  },
  {
    pattern: /ньютон|isaac\s+newton/i,
    canonicalEn: "Isaac Newton",
    canonicalRu: "Исаак Ньютон",
    searchQueries: ["Sir Isaac Newton Godfrey Kneller", "Isaac Newton portrait"],
  },
  {
    pattern: /эйнштейн|albert\s+einstein/i,
    canonicalEn: "Albert Einstein",
    canonicalRu: "Альберт Эйнштейн",
    searchQueries: ["Albert Einstein portrait", "Albert Einstein 1947"],
  },
  {
    pattern: /илон\s+маск|elon\s+musk/i,
    canonicalEn: "Elon Musk",
    canonicalRu: "Илон Маск",
    searchQueries: ["Elon Musk Royal Society", "Elon Musk portrait"],
  },
  {
    pattern: /стив\s+джобс|steve\s+jobs/i,
    canonicalEn: "Steve Jobs",
    canonicalRu: "Стив Джобс",
    searchQueries: ["Steve Jobs Headshot 2010", "Steve Jobs portrait"],
  },
];

/**
 * Определяет, относится ли тема или конкретный слайд к реальному человеку,
 * и нужно ли для этого слайда получить реальное фото человека из официальных источников (Wikipedia / Wikimedia Commons).
 */
export function detectRealPersonSlideIntent(params: {
  presentationTopic: string;
  slideOrder: number;
  slideLayout: string;
  slideTitle: string;
  slideSubtitle?: string;
  imagePrompt?: string;
  preferWebPhotos?: boolean;
}): {
  shouldFetchRealPersonPhoto: boolean;
  personQuery: string | null;
  searchQueries: string[];
} {
  const rawPrompt = params.imagePrompt || "";
  const fullCorpus = `${params.presentationTopic} ${params.slideTitle} ${
    params.slideSubtitle || ""
  } ${rawPrompt}`;

  // 1. Проверяем явный маркер [REAL_PERSON: Имя] от Qwen 3.8
  const explicitMatch = rawPrompt.match(/\[\s*REAL_PERSON\s*:\s*([^\]]+)\]/i);
  const explicitName = explicitMatch ? explicitMatch[1].trim() : "";

  // 2. Проверяем словарь известных личностей (включая опечатки вроде "Дмаш Кудайберген")
  const knownAlias = KNOWN_PERSON_ALIASES.find((item) =>
    item.pattern.test(fullCorpus)
  );

  const detectedPersonName =
    explicitName || (knownAlias ? knownAlias.canonicalEn : "");

  // Проверяем, описывает ли промпт или заголовок слайда именно человека / лицо / портрет / выступление
  const promptDescribesHumanFaceOrPerson =
    Boolean(explicitName) ||
    /\b(portrait|face|profile|headshot|singer|vocalist|performer|artist|musician|man|woman|person|boy|girl|scientist|physicist|poet|writer|author|philosopher|president|leader|actor|composer|athlete|champion|standing on.*stage|singing|holding a microphone)\b/i.test(
      rawPrompt
    ) ||
    /(өмірбаян|биография|портрет|тұлға|әнші|ғалым|ақын|жазушы|балалық\s+шағы|марапат|халық\s+әртісі|триумф|жеңіс)/i.test(
      `${params.slideTitle} ${params.slideSubtitle || ""}`
    );

  // Проверяем, описывает ли промпт чисто предметную сцену БЕЗ лица человека (например, муз. инструмент крупным планом, пустая студия, пейзаж, схема)
  const isPureObjectScene =
    !explicitName &&
    params.slideOrder > 1 &&
    /\b(no people|without people|instrument resting|mixing console|empty studio|musical instrument|dombra instrument|architecture|landscape|sunset ocean|abstract|diagram|laboratory equipment|books on a table|close-up of a traditional)\b/i.test(
      rawPrompt
    ) &&
    !/\b(face|portrait|headshot|profile of a)\b/i.test(rawPrompt);

  if (knownAlias) {
    const shouldUseRealPhoto =
      params.slideOrder === 1 ||
      params.slideLayout === "title" ||
      params.slideLayout === "hero-photo" ||
      Boolean(explicitName) ||
      (promptDescribesHumanFaceOrPerson && !isPureObjectScene);

    return {
      shouldFetchRealPersonPhoto: shouldUseRealPhoto,
      personQuery: knownAlias.canonicalEn,
      searchQueries: knownAlias.searchQueries,
    };
  }

  if (detectedPersonName) {
    return {
      shouldFetchRealPersonPhoto: true,
      personQuery: detectedPersonName,
      searchQueries: [detectedPersonName, params.presentationTopic],
    };
  }

  // Если включён режим "Реальные фото (Wikipedia / Web)", пробуем найти энциклопедическое фото по теме
  if (params.preferWebPhotos) {
    const cleanTopic = params.presentationTopic
      .replace(/[«»"']/g, "")
      .split(/[:—–-]/)[0]
      .trim();
    if (cleanTopic.length >= 3) {
      return {
        shouldFetchRealPersonPhoto: true,
        personQuery: cleanTopic,
        searchQueries: [cleanTopic, `${cleanTopic} ${params.slideTitle}`],
      };
    }
  }

  return {
    shouldFetchRealPersonPhoto: false,
    personQuery: null,
    searchQueries: [],
  };
}

interface CandidateImageMeta {
  url: string;
  title: string;
  width: number;
  height: number;
  score: number;
}

function isUndesirableNonPhotoFile(titleOrUrl: string): boolean {
  return /\b(flag|coat_of_arms|logo|icon|symbol|signature|autograph|map|locator|diagram|chart|graph|stamp_of|postage|coin|medal_ribbon|wikisource|commons-logo|disambig|question_book|svg|range|tessitura|estensione|vocale|keyboard|scale|table|scheme)\b/i.test(
    titleOrUrl
  );
}

/**
 * Ищет верифицированные фотографии реального человека или объекта через Wikipedia API (kk, ru, en)
 * и Wikimedia Commons API.
 */
async function searchWikimediaCandidates(
  queries: string[],
  fetchImpl: typeof fetch = fetch
): Promise<CandidateImageMeta[]> {
  const candidates: CandidateImageMeta[] = [];
  const seenUrls = new Set<string>();

  const addCandidate = (c: CandidateImageMeta) => {
    const cleanKey = c.url.split("?")[0];
    if (seenUrls.has(cleanKey)) return;
    if (/\.svg$/i.test(cleanKey)) return;
    seenUrls.add(cleanKey);
    candidates.push(c);
  };

  // 1. Разрешаем тему через Wikipedia (ru, kk, en), чтобы получить официальный главный портрет статьи и точное английское имя
  const extraCommonsQueries: string[] = [];
  const primaryQuery = queries[0] || "";

  if (primaryQuery) {
    for (const lang of ["ru", "kk", "en"]) {
      try {
        const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          primaryQuery
        )}&srlimit=2&format=json`;
        const sRes = await fetchImpl(searchUrl, {
          headers: { "User-Agent": WIKIMEDIA_USER_AGENT },
        });
        if (!sRes.ok) continue;
        const sData = (await sRes.json()) as {
          query?: { search?: Array<{ title?: string }> };
        };
        const topTitle = sData.query?.search?.[0]?.title;
        if (!topTitle) continue;

        const detailUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          topTitle
        )}&prop=pageimages|langlinks&piprop=original|thumbnail&pithumbsize=1280&lllang=en&redirects=1&format=json`;
        const dRes = await fetchImpl(detailUrl, {
          headers: { "User-Agent": WIKIMEDIA_USER_AGENT },
        });
        if (!dRes.ok) continue;
        const dData = (await dRes.json()) as {
          query?: {
            pages?: Record<
              string,
              {
                title?: string;
                original?: { source?: string; width?: number; height?: number };
                thumbnail?: { source?: string; width?: number; height?: number };
                langlinks?: Array<{ "*"?: string }>;
              }
            >;
          };
        };
        const pageObj = Object.values(dData.query?.pages || {})[0];
        if (!pageObj) continue;

        const enTitle = pageObj.langlinks?.[0]?.["*"];
        if (enTitle && !queries.includes(enTitle) && !extraCommonsQueries.includes(enTitle)) {
          extraCommonsQueries.push(enTitle);
        }

        const imgSource =
          pageObj.thumbnail?.source || pageObj.original?.source;
        const w = pageObj.thumbnail?.width || pageObj.original?.width || 800;
        const h = pageObj.thumbnail?.height || pageObj.original?.height || 800;
        if (imgSource && w >= 300 && h >= 300 && !isUndesirableNonPhotoFile(imgSource)) {
          addCandidate({
            url: imgSource,
            title: pageObj.title || topTitle,
            width: w,
            height: h,
            score: 120,
          });
        }
      } catch {
        // Продолжаем поиск в других языковых разделах
      }
    }
  }

  // 2. Ищем коллекцию реальных фотографий в Wikimedia Commons
  const allCommonsQueries = [...extraCommonsQueries, ...queries].slice(0, 4);
  for (const q of allCommonsQueries) {
    try {
      const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        `filetype:bitmap ${q}`
      )}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|dimensions|mime&iiurlwidth=1280&format=json`;

      const res = await fetchImpl(commonsUrl, {
        headers: { "User-Agent": WIKIMEDIA_USER_AGENT },
      });
      if (!res.ok) continue;

      const data = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              title?: string;
              imageinfo?: Array<{
                url?: string;
                thumburl?: string;
                width?: number;
                height?: number;
                mime?: string;
              }>;
            }
          >;
        };
      };

      const pages = Object.values(data.query?.pages || {});
      for (const p of pages) {
        const info = p.imageinfo?.[0];
        if (!info) continue;
        const mime = info.mime || "";
        if (!/^image\/(jpeg|jpg|png|webp)$/i.test(mime)) continue;
        const width = info.width || 0;
        const height = info.height || 0;
        if (width < 420 || height < 360) continue;

        const fileTitle = (p.title || "").replace(/^File:/i, "");
        const targetUrl = info.thumburl || info.url || "";
        if (!targetUrl) continue;

        const isStampOrStatue =
          /\b(stamp|statue|monument|bust|mellszobra|coin|plaque|grave)\b/i.test(
            fileTitle
          );
        if (isUndesirableNonPhotoFile(fileTitle) && !isStampOrStatue) {
          continue;
        }

        let score = 80;
        if (!isStampOrStatue) score += 30;
        if (width >= 800 && height >= 600) score += 15;
        if (/\b(cropped|portrait|show|concert|concierto|wave|live)\b/i.test(fileTitle)) {
          score += 15;
        }

        addCandidate({
          url: targetUrl,
          title: fileTitle,
          width,
          height,
          score,
        });
      }
    } catch {
      // Переходим к следующему запросу
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Форматирует скачанную реальную фотографию в широкоэкранный кадр 1280x720 (16:9).
 * Если исходное фото вертикальное/квадратное (портрет человека), создаёт студийную подложку 16:9
 * с мягким размытием фона и размещает полный портрет по центру БЕЗ обрезки головы и лица!
 */
async function formatAuthenticPhotoTo16x9(rawBytes: Buffer): Promise<Buffer> {
  const metadata = await sharp(rawBytes).metadata();
  const w = metadata.width || 1280;
  const h = metadata.height || 720;
  const ratio = w / h;

  // Если фотография уже широкоэкранная (горизонтальная >= 1.35:1), аккуратно кадрируем с фокусом на лицо/внимание
  if (ratio >= 1.35) {
    return sharp(rawBytes)
      .resize(1280, 720, {
        fit: "cover",
        position: sharp.strategy.attention,
      })
      .png()
      .toBuffer();
  }

  // Для вертикальных и квадратных портретов сохраняем 100% лица и фигуры без обрезки головы
  const blurredBackdrop = await sharp(rawBytes)
    .resize(1280, 720, { fit: "cover", position: "north" })
    .blur(26)
    .modulate({ brightness: 0.48, saturation: 0.9 })
    .toBuffer();

  const containedPortrait = await sharp(rawBytes)
    .resize(1280, 720, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();

  return sharp(blurredBackdrop)
    .composite([{ input: containedPortrait, gravity: "center" }])
    .png()
    .toBuffer();
}

/**
 * Скачивает реальную фотографию личности или объекта из Wikipedia / Wikimedia Commons,
 * избегая повторов фотографий в рамках одной презентации (usedUrls).
 */
export async function fetchOfficialWikimediaPhotoForSlide(params: {
  searchQueries: string[];
  usedUrls?: Set<string>;
  slideOrder?: number;
  fetchImpl?: typeof fetch;
}): Promise<WikimediaPhotoResult | null> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const candidates = await searchWikimediaCandidates(
    params.searchQueries,
    fetchImpl
  );

  if (candidates.length === 0) {
    return null;
  }

  // Выбираем лучшего кандидата, который ещё не использовался на предыдущих слайдах,
  // и дополнительно смещаем индекс по номеру слайда, чтобы разные слайды получали разные ракурсы/фотографии человека!
  const unusedCandidates = params.usedUrls
    ? candidates.filter((c) => !params.usedUrls!.has(c.url.split("?")[0]))
    : candidates;

  const basePool =
    unusedCandidates.length > 0 ? unusedCandidates : candidates;

  const offset =
    params.slideOrder && params.slideOrder > 1 && basePool.length > 1
      ? (params.slideOrder - 1) % Math.min(basePool.length, 5)
      : 0;

  const orderedPool = [
    ...basePool.slice(offset),
    ...basePool.slice(0, offset),
  ];

  for (const candidate of orderedPool.slice(0, 4)) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15_000);
      const res = await fetchImpl(candidate.url, {
        headers: {
          "User-Agent": WIKIMEDIA_USER_AGENT,
          Accept: "image/*,*/*;q=0.8",
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) continue;
      const arrayBuf = await res.arrayBuffer();
      const rawBuffer = Buffer.from(arrayBuf);
      if (rawBuffer.length < 4096) continue;

      const formattedBytes = await formatAuthenticPhotoTo16x9(rawBuffer);
      const cleanUrlKey = candidate.url.split("?")[0];
      params.usedUrls?.add(cleanUrlKey);

      logAiEvent("info", "wikimedia_official_photo_fetched", {
        title: candidate.title,
        bytesLength: formattedBytes.length,
        slideOrder: params.slideOrder,
      });

      return {
        bytes: formattedBytes,
        mimeType: "image/png",
        sourceUrl: candidate.url,
        title: candidate.title,
        attribution: "Wikipedia / Wikimedia Commons",
      };
    } catch (err) {
      logAiEvent("warn", "wikimedia_photo_download_retry", {
        title: candidate.title,
        error: err,
      });
    }
  }

  return null;
}
