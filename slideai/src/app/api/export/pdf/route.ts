import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizePresentation } from "@/lib/presentation-engine";
import { generatePdfBuffer } from "@/lib/export-pdf-server";
import { buildSafePresentationFilename } from "@/lib/export-filename";
import { Presentation } from "@/types/presentation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function resolvePresentationPayload(
  rawBody: Record<string, unknown> | null,
  queryId?: string | null
): Promise<Presentation | null> {
  if (rawBody && rawBody.presentation && typeof rawBody.presentation === "object") {
    return normalizePresentation(rawBody.presentation as Record<string, unknown>);
  }

  const targetId =
    (typeof rawBody?.presentationId === "string" ? rawBody.presentationId : "") ||
    (queryId || "");

  if (!targetId.trim()) return null;

  const row = await prisma.presentation.findUnique({
    where: { id: targetId.trim() },
  });
  if (!row) return null;

  return normalizePresentation({
    ...row,
    slides: JSON.parse(row.slidesJson),
    generationMeta:
      row.generationMetaJson && row.generationMetaJson !== "{}"
        ? JSON.parse(row.generationMetaJson)
        : undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    if (!rawBody) {
      return NextResponse.json(
        {
          error: "Не переданы данные презентации для серверного экспорта в PDF.",
          code: "EXPORT_INVALID_BODY",
        },
        { status: 400 }
      );
    }

    if (rawBody.simulateError === true) {
      return NextResponse.json(
        {
          error: "Симуляция ошибки серверного экспорта PDF для проверки обработки сбоев.",
          code: "EXPORT_SIMULATED_ERROR",
        },
        { status: 500 }
      );
    }

    const presentation = await resolvePresentationPayload(rawBody);
    if (!presentation) {
      return NextResponse.json(
        {
          error: "Презентация не найдена или содержит некорректные данные.",
          code: "EXPORT_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    if (!Array.isArray(presentation.slides) || presentation.slides.length === 0) {
      return NextResponse.json(
        {
          error: "Невозможно экспортировать пустую презентацию без слайдов.",
          code: "EXPORT_EMPTY_SLIDES",
        },
        { status: 400 }
      );
    }

    const pdfBuffer = await generatePdfBuffer(presentation);
    const { fullFilename, contentDisposition } = buildSafePresentationFilename(
      presentation.title,
      "pdf"
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition,
        "X-Export-Filename": encodeURIComponent(fullFilename),
        "Content-Length": String(pdfBuffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[SlideAI PDF Export Error]:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Ошибка серверного экспорта PDF: ${error.message}`
            : "Не удалось сформировать PDF-документ презентации.",
        code: "EXPORT_PDF_FAILED",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        {
          error: "Укажите параметр id презентации для скачивания .pdf.",
          code: "EXPORT_MISSING_ID",
        },
        { status: 400 }
      );
    }

    const presentation = await resolvePresentationPayload(null, id);
    if (!presentation || presentation.slides.length === 0) {
      return NextResponse.json(
        {
          error: "Презентация не найдена в базе данных.",
          code: "EXPORT_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    const pdfBuffer = await generatePdfBuffer(presentation);
    const { fullFilename, contentDisposition } = buildSafePresentationFilename(
      presentation.title,
      "pdf"
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition,
        "X-Export-Filename": encodeURIComponent(fullFilename),
        "Content-Length": String(pdfBuffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[SlideAI PDF GET Export Error]:", error);
    return NextResponse.json(
      {
        error: "Не удалось экспортировать презентацию в формат PDF.",
        code: "EXPORT_PDF_FAILED",
      },
      { status: 500 }
    );
  }
}
