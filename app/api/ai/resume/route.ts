import { NextResponse } from "next/server";
import { z } from "zod";
import { resumeAiFeatureValues } from "@/lib/ai/ai-feature-registry";
import { callCareerDeckAi, getAiApiKey, getAiSettings, validateAiInputLength } from "@/lib/ai/ai-provider";

const resumeAiSchema = z.object({
  feature: z.enum(resumeAiFeatureValues),
  input: z.string().min(1),
  resumeId: z.string().max(120).optional(),
  model: z.string().max(120).optional(),
});

export async function POST(request: Request) {
  const parsed = resumeAiSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request", message: "请求内容无效。" }, { status: 400 });

  const settings = getAiSettings();
  if (!validateAiInputLength(parsed.data.input, settings)) {
    return NextResponse.json({ error: "input_too_long", message: "输入内容过长，请精简后重试。" }, { status: 413 });
  }
  if (!settings.apiKeyConfigured || !settings.baseUrl) {
    return NextResponse.json({ error: "ai_not_configured", message: "AI 服务尚未配置，请检查服务端环境变量。" }, { status: 503 });
  }

  try {
    const result = await callCareerDeckAi({
      feature: parsed.data.feature,
      input: parsed.data.input,
      model: parsed.data.model?.trim() || settings.model,
      maxOutputTokens: settings.maxOutputTokens,
      timeoutMs: settings.timeoutMs,
      baseUrl: settings.baseUrl,
      apiKey: getAiApiKey(),
    });

    return NextResponse.json({ result: result.text, model: settings.model });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "未知上游错误";
    console.error("CareerDeck AI request failed:", detail);
    return NextResponse.json({
      error: "ai_request_failed",
      message: process.env.NODE_ENV === "development" ? "AI 调用失败：" + detail : "AI 服务暂时不可用，请检查 API Key、模型和网络配置。",
    }, { status: 502 });
  }
}
