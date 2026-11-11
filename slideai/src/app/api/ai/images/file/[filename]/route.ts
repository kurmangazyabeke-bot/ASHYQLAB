import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

const GENERATED_DIR = path.join(process.cwd(), "public", "generated-images");
const SAFE_FILENAME_REGEX = /^[a-z0-9][a-z0-9._-]{2,140}\.(png|jpg|jpeg|webp|svg)$/i;

function mimeFromExtension(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".svg":
      return "image/svg+xml; charset=utf-8";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: { filename: string } }
) {
  const rawName = context.params?.filename || "";
  const safeName = path.basename(rawName);

  if (!SAFE_FILENAME_REGEX.test(safeName) || safeName !== rawName) {
    return NextResponse.json(
      { error: "Некорректное имя файла изображения" },
      { status: 400 }
    );
  }

  const absolutePath = path.join(GENERATED_DIR, safeName);

  try {
    const fileBuffer = await fs.readFile(absolutePath);
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": mimeFromExtension(safeName),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Изображение не найдено в хранилище" },
      { status: 404 }
    );
  }
}
