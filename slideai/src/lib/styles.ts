import {
  ImageStyleMode,
  PresentationFontId,
  PresentationStyle,
  PresentationThemeId,
} from "@/types/presentation";

/**
 * 6 оригинальных тем оформления SlideAI Presentation Engine
 */
export const PRESENTATION_STYLES: PresentationStyle[] = [
  {
    id: "futuristic",
    name: "Futuristic",
    tagline: "Кибер-индиго и неоновая телеметрия",
    description:
      "Глубокий космический фон, стеклянные панели и электрический циан-фиолетовый акцент для ИИ, IT и инноваций",
    isDark: true,
    defaultFont: "montserrat",
    bgHex: "#070B19",
    bgGradientCss:
      "linear-gradient(135deg, #070B19 0%, #101935 52%, #1D1138 100%)",
    surfaceBgCss: "rgba(255, 255, 255, 0.065)",
    surfaceBorderCss: "rgba(139, 92, 246, 0.28)",
    surfaceHex: "#131C38",
    textHex: "#F8FAFC",
    subTextHex: "#CBD5E1",
    accentHex: "#38BDF8",
    secondaryAccentHex: "#A855F7",
    chartPalette: ["#38BDF8", "#8B5CF6", "#2DD4BF", "#F472B6", "#60A5FA"],
    previewColors: ["#070B19", "#1D1138", "#38BDF8"],
  },
  {
    id: "minimal",
    name: "Minimal",
    tagline: "Швейцарская типографика и чистый воздух",
    description:
      "Кристально светлое пространство, графитовый текст высокой чёткости и лаконичные модульные линии",
    isDark: false,
    defaultFont: "inter",
    bgHex: "#FAFAFA",
    bgGradientCss:
      "linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 60%, #F1F5F9 100%)",
    surfaceBgCss: "rgba(255, 255, 255, 0.92)",
    surfaceBorderCss: "rgba(15, 23, 42, 0.10)",
    surfaceHex: "#FFFFFF",
    textHex: "#0F172A",
    subTextHex: "#475569",
    accentHex: "#2563EB",
    secondaryAccentHex: "#0F172A",
    chartPalette: ["#2563EB", "#0F172A", "#3B82F6", "#64748B", "#93C5FD"],
    previewColors: ["#FFFFFF", "#E2E8F0", "#0F172A"],
  },
  {
    id: "corporate",
    name: "Corporate",
    tagline: "Совет директоров и финансовая точность",
    description:
      "Благородный сапфирово-деловой стиль с выверенной сеткой для отчётов, консалтинга и инвесторов",
    isDark: false,
    defaultFont: "manrope",
    bgHex: "#F4F7FB",
    bgGradientCss:
      "linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 55%, #E0E7FF 100%)",
    surfaceBgCss: "rgba(255, 255, 255, 0.95)",
    surfaceBorderCss: "rgba(29, 78, 216, 0.16)",
    surfaceHex: "#FFFFFF",
    textHex: "#0B1F3A",
    subTextHex: "#334E68",
    accentHex: "#1D4ED8",
    secondaryAccentHex: "#0284C7",
    chartPalette: ["#1D4ED8", "#0284C7", "#0F766E", "#4338CA", "#60A5FA"],
    previewColors: ["#F8FAFC", "#DBEAFE", "#1D4ED8"],
  },
  {
    id: "educational",
    name: "Educational",
    tagline: "Академическая ясность и наглядность знаний",
    description:
      "Тёплый оттенок слоновой кости с глубоким изумрудно-хвойным акцентом для лекций, науки и исследований",
    isDark: false,
    defaultFont: "manrope",
    bgHex: "#FBFBF7",
    bgGradientCss:
      "linear-gradient(135deg, #FCFBF7 0%, #F2F9F5 58%, #E6F4EA 100%)",
    surfaceBgCss: "rgba(255, 255, 255, 0.92)",
    surfaceBorderCss: "rgba(5, 150, 105, 0.20)",
    surfaceHex: "#FFFFFF",
    textHex: "#132A21",
    subTextHex: "#3D5A4E",
    accentHex: "#059669",
    secondaryAccentHex: "#D97706",
    chartPalette: ["#059669", "#D97706", "#0D9488", "#2563EB", "#10B981"],
    previewColors: ["#FCFBF7", "#D1FAE5", "#059669"],
  },
  {
    id: "creative",
    name: "Creative",
    tagline: "Студийная экспрессия и живые акценты",
    description:
      "Авторская палитра тёплого персикового холста, кораллового акцента и выразительной журнальной вёрстки",
    isDark: false,
    defaultFont: "playfair",
    bgHex: "#FFF8F5",
    bgGradientCss:
      "linear-gradient(135deg, #FFFBF7 0%, #FFF1F2 52%, #FEF3C7 100%)",
    surfaceBgCss: "rgba(255, 255, 255, 0.90)",
    surfaceBorderCss: "rgba(244, 63, 94, 0.20)",
    surfaceHex: "#FFFFFF",
    textHex: "#1C1917",
    subTextHex: "#57534E",
    accentHex: "#E11D48",
    secondaryAccentHex: "#EA580C",
    chartPalette: ["#E11D48", "#EA580C", "#9333EA", "#F59E0B", "#EC4899"],
    previewColors: ["#FFFBF7", "#FFE4E6", "#E11D48"],
  },
  {
    id: "dark-premium",
    name: "Dark Premium",
    tagline: "Чёрный обсидиан и шампанское золото",
    description:
      "Премиальный монохромный графит с тёплым золотым свечением для закрытых презентаций и ключевых анонсов",
    isDark: true,
    defaultFont: "manrope",
    bgHex: "#09090B",
    bgGradientCss:
      "linear-gradient(135deg, #09090B 0%, #141418 55%, #1C1917 100%)",
    surfaceBgCss: "rgba(255, 255, 255, 0.055)",
    surfaceBorderCss: "rgba(245, 158, 11, 0.28)",
    surfaceHex: "#18181B",
    textHex: "#FAFAFA",
    subTextHex: "#D4D4D8",
    accentHex: "#F59E0B",
    secondaryAccentHex: "#FBBF24",
    chartPalette: ["#F59E0B", "#EAB308", "#38BDF8", "#10B981", "#A855F7"],
    previewColors: ["#09090B", "#27272A", "#F59E0B"],
  },
];

const LEGACY_STYLE_MAP: Record<string, PresentationThemeId> = {
  "nebula-dark": "futuristic",
  "nordic-light": "minimal",
  "cyber-steppe": "corporate",
  "emerald-exec": "educational",
  "sunset-aura": "creative",
  "obsidian-pro": "dark-premium",
};

export function getStyleById(styleId?: string): PresentationStyle {
  if (!styleId) return PRESENTATION_STYLES[0];
  const mappedId = LEGACY_STYLE_MAP[styleId] || styleId;
  return (
    PRESENTATION_STYLES.find((s) => s.id === mappedId) || PRESENTATION_STYLES[0]
  );
}

export const FONT_OPTIONS: {
  id: PresentationFontId;
  name: string;
  category: string;
  cssFamily: string;
  pptxFont: string;
}[] = [
  {
    id: "inter",
    name: "Inter",
    category: "Нейтральный гротеск",
    cssFamily: "var(--font-inter), system-ui, sans-serif",
    pptxFont: "Arial",
  },
  {
    id: "montserrat",
    name: "Montserrat",
    category: "Геометрический дисплей",
    cssFamily: "var(--font-montserrat), system-ui, sans-serif",
    pptxFont: "Trebuchet MS",
  },
  {
    id: "manrope",
    name: "Manrope",
    category: "Деловой модернизм",
    cssFamily: "var(--font-manrope), system-ui, sans-serif",
    pptxFont: "Calibri",
  },
  {
    id: "playfair",
    name: "Playfair Display",
    category: "Журнальная антиква",
    cssFamily: "var(--font-playfair), Georgia, serif",
    pptxFont: "Georgia",
  },
  {
    id: "jetbrains",
    name: "JetBrains Mono",
    category: "Инженерный моно",
    cssFamily: "var(--font-jetbrains), monospace",
    pptxFont: "Consolas",
  },
];

export function getFontConfig(fontId?: string) {
  return FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];
}

export const BACKGROUND_PRESETS: {
  id: string;
  label: string;
  isDark: boolean;
  bgColor: string;
  gradient: string;
  recommendedText: string;
}[] = [
  {
    id: "bg-cosmic",
    label: "Глубокий космос",
    isDark: true,
    bgColor: "#070B19",
    gradient: "linear-gradient(135deg, #070B19 0%, #131B3A 55%, #1E1035 100%)",
    recommendedText: "#F8FAFC",
  },
  {
    id: "bg-obsidian",
    label: "Премиум графит",
    isDark: true,
    bgColor: "#09090B",
    gradient: "linear-gradient(135deg, #09090B 0%, #18181B 60%, #27272A 100%)",
    recommendedText: "#FAFAFA",
  },
  {
    id: "bg-emerald-night",
    label: "Изумрудный океан",
    isDark: true,
    bgColor: "#042F2E",
    gradient: "linear-gradient(135deg, #022C22 0%, #064E3B 55%, #0F172A 100%)",
    recommendedText: "#ECFDF5",
  },
  {
    id: "bg-snow",
    label: "Чистый лист",
    isDark: false,
    bgColor: "#FFFFFF",
    gradient: "linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 65%, #F1F5F9 100%)",
    recommendedText: "#0F172A",
  },
  {
    id: "bg-sapphire-ice",
    label: "Деловой лёд",
    isDark: false,
    bgColor: "#F0F6FF",
    gradient: "linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 55%, #DBEAFE 100%)",
    recommendedText: "#0B1F3A",
  },
  {
    id: "bg-warm-ivory",
    label: "Тёплый пергамент",
    isDark: false,
    bgColor: "#FFFBF5",
    gradient: "linear-gradient(135deg, #FFFDF9 0%, #FEF3C7 50%, #FFE4E6 100%)",
    recommendedText: "#1C1917",
  },
];

export const CURATED_AI_IMAGES: {
  id: string;
  label: string;
  category: string;
  url: string;
}[] = [
  {
    id: "ai-tech-1",
    label: "Нейросети и потоки данных",
    category: "Технологии",
    url: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "ai-tech-2",
    label: "Квантовые вычисления и ИИ",
    category: "Технологии",
    url: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "biz-1",
    label: "Стратегическая сессия команды",
    category: "Бизнес",
    url: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "biz-2",
    label: "Аналитическая панель и финансы",
    category: "Бизнес",
    url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "arch-1",
    label: "Современный деловой квартал",
    category: "Урбанистика",
    url: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "med-1",
    label: "Цифровая медицина и биотех",
    category: "Наука",
    url: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "eco-1",
    label: "Возобновляемая энергетика",
    category: "Экология",
    url: "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "edu-1",
    label: "Университетский кампус и обучение",
    category: "Образование",
    url: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "design-1",
    label: "3D-абстракция и форма",
    category: "Креатив",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "design-2",
    label: "Световая волна и градиент",
    category: "Креатив",
    url: "https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "kaz-1",
    label: "Панорама современного мегаполиса",
    category: "Инфраструктура",
    url: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1400&q=85",
  },
  {
    id: "lab-1",
    label: "Инженерная робототехника",
    category: "Инновации",
    url: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1400&q=85",
  },
];

/**
 * 6 режимов генерации изображений ALEM Plus Text-to-Image
 */
export const IMAGE_STYLE_MODES: {
  id: ImageStyleMode;
  name: string;
  labelRu: string;
  description: string;
  promptDirective: string;
}[] = [
  {
    id: "photorealistic",
    name: "Photorealistic",
    labelRu: "Фотореализм",
    description: "Естественная оптика, реалистичные текстуры и студийный свет",
    promptDirective:
      "editorial photorealistic photography, natural optical lens depth of field, ultra-detailed realistic textures, balanced daylight or studio lighting, sharp focus",
  },
  {
    id: "cinematic",
    name: "Cinematic",
    labelRu: "Кинематографичный",
    description: "Широкоэкранная глубина кадра, объёмный свет и драматургия цвета",
    promptDirective:
      "anamorphic 16:9 widescreen cinematic still, volumetric atmospheric lighting, rich filmic color grading, dramatic depth and architectural framing",
  },
  {
    id: "futuristic",
    name: "Futuristic",
    labelRu: "Технологичный",
    description: "Высокие технологии, чистая геометрия стекла и неоновый контур",
    promptDirective:
      "sleek futuristic architectural and technological visualization, translucent glassmorphism surfaces, subtle cyan and violet rim lighting, ultra-clean precision",
  },
  {
    id: "3d",
    name: "3D Visualization",
    labelRu: "3D-визуализация",
    description: "Объёмная студийная 3D-графика, физически точные материалы и свет",
    promptDirective:
      "high-end 3D octane studio visualization, tactile isometric or architectural 3D objects, physically accurate subsurface scattering, soft global illumination, clean background",
  },
  {
    id: "minimal",
    name: "Minimal",
    labelRu: "Минимализм",
    description: "Чистое пространство, лаконичная композиция и спокойные тона",
    promptDirective:
      "Swiss minimalist studio composition, generous negative space, single refined focal object, soft diffused natural light, calm harmonious palette",
  },
  {
    id: "illustration",
    name: "Illustration",
    labelRu: "Иллюстрация",
    description: "Авторская цифровая и векторно-журнальная иллюстрация",
    promptDirective:
      "modern editorial digital illustration, crisp geometric forms, refined color harmony, tactile matte shading, expressive conceptual art direction",
  },
  {
    id: "educational",
    name: "Educational",
    labelRu: "Образовательный",
    description: "Наглядная академическая визуализация процессов и понятий",
    promptDirective:
      "clear educational scientific conceptual visualization, structured visual clarity, bright clean studio illumination, distraction-free subject presentation",
  },
];

export function getImageStyleConfig(mode?: string) {
  return (
    IMAGE_STYLE_MODES.find((m) => m.id === mode) || IMAGE_STYLE_MODES[0]
  );
}

export function getDefaultImageStyleForTheme(
  styleId?: string
): ImageStyleMode {
  const theme = getStyleById(styleId);
  switch (theme.id) {
    case "futuristic":
      return "futuristic";
    case "minimal":
      return "minimal";
    case "corporate":
      return "photorealistic";
    case "educational":
      return "educational";
    case "creative":
      return "illustration";
    case "dark-premium":
      return "cinematic";
    default:
      return "photorealistic";
  }
}
