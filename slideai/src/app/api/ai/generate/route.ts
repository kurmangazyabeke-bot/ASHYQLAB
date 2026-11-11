import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import {
  generatePresentationViaAlem,
  RealGenerationStageEvent,
} from "@/lib/ai/orchestrator";
import { logAiEvent, redactSecrets } from "@/lib/ai/logger";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Некорректный JSON в теле запроса" },
      { status: 400 }
    );
  }

  const wantsStream =
    request.headers.get("x-stream-stages") === "1" ||
    (request.headers.get("accept") || "").includes("application/x-ndjson");

  if (wantsStream) {
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const sendLine = (payload: Record<string, unknown>) => {
          try {
            controller.enqueue(
              encoder.encode(`${JSON.stringify(payload)}\n`)
            );
          } catch {
            // Поток уже закрыт клиентом
          }
        };

        try {
          const result = await generatePresentationViaAlem(body, {
            persistToDb: true,
            onStageChange: (stage: RealGenerationStageEvent) => {
              sendLine({
                type: "stage",
                step: stage.step,
                status: stage.status,
                detail: stage.detail,
              });
            },
          });

          sendLine({
            type: "complete",
            presentation: result.presentation,
            meta: result.meta,
          });
        } catch (error) {
          if (error instanceof ZodError) {
            logAiEvent("warn", "api_generate_stream_validation_error", {
              issues: error.issues.map((i) => ({
                path: i.path.join("."),
                message: i.message,
              })),
            });
            sendLine({
              type: "error",
              status: 400,
              error: "Ошибка проверки структуры данных (Zod)",
              details: error.issues.map(
                (i) => `${i.path.join(".")}: ${i.message}`
              ),
            });
          } else {
            const rawMsg =
              error instanceof Error
                ? error.message
                : "Непредвиденная ошибка при генерации презентации";
            logAiEvent("error", "api_generate_stream_failed", { error });
            sendLine({
              type: "error",
              status: 500,
              error: String(redactSecrets(rawMsg)),
            });
          }
        } finally {
          try {
            controller.close();
          } catch {
            // Игнорируем повторное закрытие
          }
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  try {
    const result = await generatePresentationViaAlem(body, {
      persistToDb: true,
    });

    return NextResponse.json({
      presentation: result.presentation,
      meta: result.meta,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      logAiEvent("warn", "api_generate_validation_error", {
        issues: error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      });
      return NextResponse.json(
        {
          error: "Ошибка проверки структуры данных (Zod)",
          details: error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
        },
        { status: 400 }
      );
    }

    const rawMsg =
      error instanceof Error
        ? error.message
        : "Непредвиденная ошибка при генерации презентации";

    logAiEvent("error", "api_generate_failed", { error });

    return NextResponse.json(
      {
        error: String(redactSecrets(rawMsg)),
      },
      { status: 500 }
    );
  }
}
