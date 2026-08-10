import { NextResponse } from "next/server";
import { runOpenAIDebate } from "@/lib/openai-debate";
import type { DeepDebateRequest } from "@/lib/debate-contract";

export const runtime = "edge";

function isValidRequest(value: unknown): value is DeepDebateRequest {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DeepDebateRequest>;
  if (typeof candidate.topic !== "string") return false;
  const topic = candidate.topic.trim();
  if (!topic || topic.length > 2000) return false;
  if (candidate.previousForecasts === undefined) return true;
  return (
    Array.isArray(candidate.previousForecasts) &&
    candidate.previousForecasts.length <= 20 &&
    candidate.previousForecasts.every(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.claim === "string" &&
        typeof item.window === "string",
    )
  );
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        code: "AI_NOT_CONFIGURED",
        message:
          "AI 深度模式尚未配置 OpenAI API 密钥。当前可继续使用规则推演，或从 ChatGPT Plus 入口召集圆桌。",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: "INVALID_JSON", message: "请求正文不是有效 JSON。" },
      { status: 400 },
    );
  }

  if (!isValidRequest(body)) {
    return NextResponse.json(
      {
        code: "INVALID_REQUEST",
        message: "请输入 1–2000 字的议题；旧预测最多 20 条。",
      },
      { status: 400 },
    );
  }

  try {
    const result = await runOpenAIDebate(
      {
        ...body,
        topic: body.topic.trim(),
      },
      apiKey,
    );
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI 推演失败";
    return NextResponse.json(
      {
        code: "AI_REQUEST_FAILED",
        message: `AI 深度推演未完成：${message}`,
      },
      { status: 502 },
    );
  }
}

