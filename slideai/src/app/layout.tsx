import type { Metadata } from "next";
import {
  Inter,
  Montserrat,
  Manrope,
  Playfair_Display,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { PresentationProvider } from "@/context/presentation-context";
import { Navbar } from "@/components/navbar";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

const montserrat = Montserrat({
  subsets: ["latin", "cyrillic"],
  variable: "--font-montserrat",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-manrope",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  variable: "--font-playfair",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AshyqLab • AI Слайдтар — Создайте презентацию за 15 секунд",
  description:
    "Интеллектуальная платформа генерации презентаций AshyqLab AI Engine: реальные фотографии из Wikipedia/Web, 3D-генерация, казахский/русский/английский языки и экспорт в PPTX/PDF.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${montserrat.variable} ${manrope.variable} ${playfair.variable} ${jetbrains.variable} ${inter.className} min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          storageKey="ashyqlab_theme_v2"
          enableSystem={false}
          disableTransitionOnChange
        >
          <PresentationProvider ownerId="standalone">
            <div className="relative min-h-screen flex flex-col overflow-x-hidden">
              {/* Soft AshyqLab ambient rose-pink & warm radial glow */}
              <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
                <div
                  className="absolute -top-24 -left-24 h-[680px] w-[780px] rounded-full opacity-90 blur-3xl dark:opacity-25"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(254, 205, 211, 0.55) 0%, rgba(255, 228, 230, 0.32) 45%, transparent 75%)",
                  }}
                />
                <div
                  className="absolute top-1/3 right-0 h-[500px] w-[600px] rounded-full opacity-60 blur-3xl dark:opacity-15"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(241, 245, 249, 0.8) 0%, transparent 70%)",
                  }}
                />
              </div>

              <Navbar />
              <main className="flex-1">{children}</main>
            </div>
          </PresentationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
