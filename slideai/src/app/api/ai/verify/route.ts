import { NextResponse } from "next/server";
import { getAlemSuiteConfig } from "@/lib/ai/config";
import { verifyEndpointConnection } from "@/lib/ai/openai-compatible-client";
import { verifyImageProviderConnection } from "@/lib/ai/image-provider";
import { logAiEvent } from "@/lib/ai/logger";

export const dynamic = "force-dynamic";

/**
 * Серверная проверка подключения к трём моделям ALEM Plus:
 * - Модель №1: Qwen 3.8
 * - Модель №2: Text-to-Image
 * - Модель №3: AlemLLM
 * Никогда не раскрывает API-ключи клиенту.
 */
export async function GET() {
  const suite = getAlemSuiteConfig();

  const [qwenCheck, imageCheck, alemLlmCheck] = await Promise.all([
    verifyEndpointConnection(suite.qwen),
    verifyImageProviderConnection(),
    verifyEndpointConnection(suite.alemLlm),
  ]);

  const allConfigured =
    qwenCheck.configured && imageCheck.configured && alemLlmCheck.configured;
  const allConnected = qwenCheck.ok && imageCheck.ok && alemLlmCheck.ok;

  logAiEvent("info", "api_connection_verified", {
    allConfigured,
    allConnected,
    qwenOk: qwenCheck.ok,
    imageOk: imageCheck.ok,
    alemLlmOk: alemLlmCheck.ok,
  });

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    mode: suite.hasAnyGenerationModel ? "alem-live" : "demo",
    allConfigured,
    allConnected,
    models: {
      qwen: qwenCheck,
      textToImage: imageCheck,
      alemLlm: alemLlmCheck,
    },
  });
}
