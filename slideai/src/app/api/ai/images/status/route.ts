import { NextResponse } from "next/server";
import {
  getAlemImageProviderConfig,
  getPublicImageProviderStatus,
} from "@/lib/ai/image-config";
import { getImageRateLimitSnapshot } from "@/lib/ai/image-rate-limiter";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = getAlemImageProviderConfig();
  const status = getPublicImageProviderStatus();
  const rateLimit = getImageRateLimitSnapshot(
    cfg.maxRequestsPerMinute,
    cfg.maxConcurrentRequests
  );

  return NextResponse.json({
    ...status,
    rateLimit,
  });
}
