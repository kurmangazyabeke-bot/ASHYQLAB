import { NextResponse } from "next/server";
import { getPublicAlemStatus } from "@/lib/ai/config";
import { getPublicImageProviderStatus } from "@/lib/ai/image-config";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = getPublicAlemStatus();
  const imageProvider = getPublicImageProviderStatus();
  return NextResponse.json({
    ...status,
    imageProvider,
  });
}
