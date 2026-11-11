import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { RegenerateSlideImageRequestSchema } from "@/lib/ai/schemas";
import { generateImagesForSlide } from "@/lib/ai/image-orchestrator";
import { normalizeSlide } from "@/lib/presentation-engine";
import { ImageRateLimitError, getImageRateLimitSnapshot } from "@/lib/ai/image-rate-limiter";
import { ImageProviderError } from "@/lib/ai/image-provider";
import { getAlemImageProviderConfig } from "@/lib/ai/image-config";
import { logAiEvent } from "@/lib/ai/logger";
import { prisma } from "@/lib/prisma";
import { Slide } from "@/types/presentation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = RegenerateSlideImageRequestSchema.parse(rawBody);

    const normalizedSlide = normalizeSlide(
      parsed.slide,
      Math.max(0, (Number(parsed.slide.order) || 1) - 1)
    );
    const seedNonce = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const usedWikimediaUrls = new Set<string>();
    let existingDbSlides: Slide[] | null = null;
    if (parsed.presentationId) {
      try {
        const existing = await prisma.presentation.findUnique({
          where: { id: parsed.presentationId },
        });
        if (existing) {
          existingDbSlides = JSON.parse(existing.slidesJson) as Slide[];
        }
      } catch {
        // Ignore lookup error
      }
    }

    const result = await generateImagesForSlide({
      slide: normalizedSlide,
      presentationId: parsed.presentationId,
      presentationTopic: parsed.topic,
      language: parsed.language,
      styleId: parsed.styleId,
      imageStyleMode: parsed.imageStyleMode,
      generateThreeCardImages: parsed.generateThreeCardImages ?? true,
      targetSlotIndex: parsed.slotIndex,
      customPromptOverride: parsed.customPrompt,
      usedWikimediaUrls,
      seedNonce,
    });

    // Сохраняем обновлённый слайд в базе данных SQLite, если презентация уже существует в БД
    if (parsed.presentationId && existingDbSlides) {
      try {
        const nextSlides = existingDbSlides.map((s) =>
          s.id === result.slide.id ? result.slide : s
        );
        await prisma.presentation.update({
          where: { id: parsed.presentationId },
          data: {
            imageStyleMode: parsed.imageStyleMode,
            slidesJson: JSON.stringify(nextSlides),
          },
        });
      } catch (dbErr) {
        logAiEvent("warn", "api_image_generate_db_sync_warning", {
          error: dbErr,
        });
      }
    }

    const cfg = getAlemImageProviderConfig();
    const rateLimit = getImageRateLimitSnapshot(
      cfg.maxRequestsPerMinute,
      cfg.maxConcurrentRequests
    );

    return NextResponse.json({
      slide: result.slide,
      action: result.action,
      generatedCount: result.generatedCount,
      isDemoImages: result.isDemoImages,
      rateLimit,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Некорректные параметры запроса генерации изображения",
          details: error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        },
        { status: 400 }
      );
    }

    if (error instanceof ImageRateLimitError) {
      logAiEvent("warn", "api_image_generate_rate_limited", {
        retryAfterMs: error.retryAfterMs,
        limitPerMinute: error.limitPerMinute,
      });
      return NextResponse.json(
        {
          error: error.message,
          code: "IMAGE_RATE_LIMIT_EXCEEDED",
          retryAfterMs: error.retryAfterMs,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil(error.retryAfterMs / 1000)),
          },
        }
      );
    }

    if (error instanceof ImageProviderError) {
      logAiEvent("error", "api_image_generate_provider_error", {
        code: error.code,
        statusCode: error.statusCode,
        retryable: error.retryable,
        message: error.message,
      });
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
          retryable: error.retryable,
        },
        { status: error.statusCode && error.statusCode >= 400 ? 502 : 500 }
      );
    }

    logAiEvent("error", "api_image_generate_unexpected_error", { error });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Непредвиденная ошибка при генерации изображения",
      },
      { status: 500 }
    );
  }
}
