import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { UploadSlideImageRequestSchema } from "@/lib/ai/schemas";
import {
  parseDataUrlToBuffer,
  saveImageAssetToStorage,
} from "@/lib/ai/image-storage";
import { logAiEvent } from "@/lib/ai/logger";

export const dynamic = "force-dynamic";

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 МБ

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const parsed = UploadSlideImageRequestSchema.parse(rawBody);

    const { bytes, mimeType } = parseDataUrlToBuffer(parsed.dataUrl);
    if (!mimeType.startsWith("image/")) {
      return NextResponse.json(
        { error: "Разрешена загрузка только файлов изображений (PNG, JPEG, WebP, SVG)" },
        { status: 400 }
      );
    }
    if (bytes.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Размер файла превышает допустимый лимит (12 МБ)" },
        { status: 413 }
      );
    }

    const storedImage = await saveImageAssetToStorage({
      bytes,
      mimeType,
      presentationId: parsed.presentationId,
      slideId: parsed.slideId,
      slotIndex: parsed.slotIndex,
      alt: parsed.alt,
      caption: parsed.caption || "Оригинальное изображение пользователя",
      prompt: "",
      styleMode: "photorealistic",
      provider: "upload",
      isDemo: false,
    });

    logAiEvent("info", "user_image_uploaded_to_storage", {
      presentationId: parsed.presentationId,
      slideId: parsed.slideId,
      slotIndex: parsed.slotIndex,
      mimeType,
      sizeBytes: bytes.byteLength,
    });

    return NextResponse.json({
      image: storedImage,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Некорректные данные загружаемого изображения",
          details: error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        },
        { status: 400 }
      );
    }

    logAiEvent("error", "api_image_upload_failed", { error });
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось сохранить загруженное изображение",
      },
      { status: 500 }
    );
  }
}
