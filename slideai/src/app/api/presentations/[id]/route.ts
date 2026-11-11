import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Presentation } from "@/types/presentation";
import { normalizePresentation } from "@/lib/presentation-engine";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const row = await prisma.presentation.findUnique({
      where: { id: params.id },
    });
    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({
      presentation: normalizePresentation({
        ...row,
        slides: JSON.parse(row.slidesJson),
        generationMeta:
          row.generationMetaJson && row.generationMetaJson !== "{}"
            ? JSON.parse(row.generationMetaJson)
            : undefined,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }),
    });
  } catch (error) {
    console.error("Failed to fetch presentation:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = (await request.json()) as Partial<Presentation>;
    const updateData: Record<string, unknown> = {};

    if (body.title !== undefined) updateData.title = body.title;
    if (body.topic !== undefined) updateData.topic = body.topic;
    if (body.instructions !== undefined)
      updateData.instructions = body.instructions;
    if (body.audience !== undefined) updateData.audience = body.audience;
    if (body.language !== undefined) updateData.language = body.language;
    if (body.styleId !== undefined) updateData.styleId = body.styleId;
    if (body.fontFamily !== undefined) updateData.fontFamily = body.fontFamily;
    if (body.imageSource !== undefined) updateData.imageSource = body.imageSource;
    if (body.imageStyleMode !== undefined)
      updateData.imageStyleMode = body.imageStyleMode;
    if (body.isDemo !== undefined) updateData.isDemo = body.isDemo;
    if (body.slides !== undefined) {
      updateData.slidesJson = JSON.stringify(body.slides);
      updateData.slideCount = body.slides.length;
    }

    const updated = await prisma.presentation.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json({
      presentation: normalizePresentation({
        ...updated,
        slides: JSON.parse(updated.slidesJson),
        generationMeta:
          updated.generationMetaJson && updated.generationMetaJson !== "{}"
            ? JSON.parse(updated.generationMetaJson)
            : undefined,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      }),
    });
  } catch (error) {
    console.error("Failed to update presentation in SQLite:", error);
    return NextResponse.json(
      { error: "Failed to update presentation" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await prisma.presentation.delete({
      where: { id: params.id },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete presentation:", error);
    return NextResponse.json({ success: true });
  }
}
