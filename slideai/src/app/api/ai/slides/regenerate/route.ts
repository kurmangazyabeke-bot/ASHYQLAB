import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { regenerateSingleSlideViaAlem } from "@/lib/ai/orchestrator";
import { logAiEvent } from "@/lib/ai/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== "object") {
      return NextResponse.json(
        {
          error: "Некорректное тело запроса для повторной генерации слайда.",
          code: "INVALID_REQUEST_BODY",
        },
        { status: 400 }
      );
    }

    const result = await regenerateSingleSlideViaAlem(rawBody);

    return NextResponse.json(
      {
        slide: result.slide,
        mode: result.mode,
        provider: result.provider,
        kazakhReviewed: result.kazakhReviewed,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      const details = error.issues.map(
        (iss) => `${iss.path.join(".") || "field"}: ${iss.message}`
      );
      return NextResponse.json(
        {
          error: "Ошибка проверки параметров слайда (Zod)",
          code: "VALIDATION_ERROR",
          details,
        },
        { status: 400 }
      );
    }

    logAiEvent("error", "api_single_slide_regenerate_failed", { error });

    return NextResponse.json(
      {
        error:
          error instanceof Error && !/api[_-]?key|bearer|secret/i.test(error.message)
            ? error.message
            : "Не удалось перегенерировать слайд через конвейер ИИ.",
        code: "SLIDE_REGENERATION_FAILED",
      },
      { status: 500 }
    );
  }
}
