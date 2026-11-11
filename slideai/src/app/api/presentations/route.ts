import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DEMO_PRESENTATIONS } from "@/lib/demo-presentations";
import { Presentation } from "@/types/presentation";
import { normalizePresentation } from "@/lib/presentation-engine";

function mapDbToPresentation(row: {
  id: string;
  title: string;
  topic: string;
  instructions: string;
  audience: string;
  language: string;
  slideCount: number;
  styleId: string;
  fontFamily: string;
  aspectRatio: string;
  imageSource: string;
  imageStyleMode: string;
  isDemo: boolean;
  generationMetaJson: string;
  slidesJson: string;
  createdAt: Date;
  updatedAt: Date;
}): Presentation {
  let slides: unknown[] = [];
  let generationMeta: unknown = undefined;
  try {
    slides = JSON.parse(row.slidesJson);
  } catch {
    slides = [];
  }
  try {
    if (row.generationMetaJson && row.generationMetaJson !== "{}") {
      generationMeta = JSON.parse(row.generationMetaJson);
    }
  } catch {
    generationMeta = undefined;
  }

  return normalizePresentation({
    id: row.id,
    title: row.title,
    topic: row.topic,
    instructions: row.instructions,
    audience: row.audience,
    language: row.language,
    slideCount: row.slideCount,
    styleId: row.styleId,
    fontFamily: row.fontFamily,
    aspectRatio: "16:9",
    imageSource: row.imageSource,
    imageStyleMode: row.imageStyleMode,
    slides,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    isDemo: row.isDemo || row.id.startsWith("demo-"),
    generationMeta,
  });
}

export async function GET() {
  try {
    const count = await prisma.presentation.count();
    if (count === 0) {
      for (const demo of DEMO_PRESENTATIONS) {
        await prisma.presentation.upsert({
          where: { id: demo.id },
          update: {},
          create: {
            id: demo.id,
            title: demo.title,
            topic: demo.topic,
            instructions: demo.instructions,
            audience: demo.audience,
            language: demo.language,
            slideCount: demo.slides.length,
            styleId: demo.styleId,
            fontFamily: demo.fontFamily || "inter",
            aspectRatio: "16:9",
            imageSource: demo.imageSource,
            isDemo: true,
            generationMetaJson: JSON.stringify({
              mode: "demo",
              primaryProvider: "mock-demo",
              kazakhReviewedByAlemLlm: false,
              fallbackUsed: false,
            }),
            slidesJson: JSON.stringify(demo.slides),
          },
        });
      }
    }

    const rows = await prisma.presentation.findMany({
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({
      presentations: rows.map(mapDbToPresentation),
    });
  } catch (error) {
    console.error("Failed to fetch presentations from SQLite:", error);
    return NextResponse.json({
      presentations: DEMO_PRESENTATIONS,
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json();
    const body = normalizePresentation(rawBody);

    const created = await prisma.presentation.upsert({
      where: { id: body.id },
      update: {
        title: body.title,
        topic: body.topic,
        instructions: body.instructions || "",
        audience: body.audience || "Широкая аудитория",
        language: body.language || "ru",
        slideCount: body.slides.length,
        styleId: body.styleId || "futuristic",
        fontFamily: body.fontFamily || "inter",
        aspectRatio: "16:9",
        imageSource: body.imageSource || "ai",
        imageStyleMode: body.imageStyleMode || "photorealistic",
        isDemo: Boolean(body.isDemo),
        generationMetaJson: body.generationMeta
          ? JSON.stringify(body.generationMeta)
          : "{}",
        slidesJson: JSON.stringify(body.slides),
      },
      create: {
        id: body.id,
        title: body.title,
        topic: body.topic,
        instructions: body.instructions || "",
        audience: body.audience || "Широкая аудитория",
        language: body.language || "ru",
        slideCount: body.slides.length,
        styleId: body.styleId || "futuristic",
        fontFamily: body.fontFamily || "inter",
        aspectRatio: "16:9",
        imageSource: body.imageSource || "ai",
        imageStyleMode: body.imageStyleMode || "photorealistic",
        isDemo: Boolean(body.isDemo),
        generationMetaJson: body.generationMeta
          ? JSON.stringify(body.generationMeta)
          : "{}",
        slidesJson: JSON.stringify(body.slides),
      },
    });

    return NextResponse.json({
      presentation: mapDbToPresentation(created),
    });
  } catch (error) {
    console.error("Failed to create presentation in SQLite:", error);
    return NextResponse.json(
      { error: "Failed to save presentation" },
      { status: 500 }
    );
  }
}
