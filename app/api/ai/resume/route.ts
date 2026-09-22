import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";

import { getAiFeatureConfig, resumeAiFeatureValues } from "@/lib/ai/ai-feature-registry";
import { callCareerDeckAi, getAiApiKey, getAiSettings, validateAiInputLength } from "@/lib/ai/ai-provider";
import { runAiRequestWithQuota } from "@/lib/ai/ai-quota";
import { createAiUsageRepository, type AiUsageDb } from "@/lib/ai/ai-usage-db";
import { getDb } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import { getSystemSettings } from "@/lib/settings/system-settings";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const resumeAiSchema = z.object({
  feature: z.enum(resumeAiFeatureValues),
  input: z.string().min(1),
  resumeId: z.string().max(120).optional(),
  model: z.string().max(120).optional(),
  requestId: z.string().max(120).optional(),
});

const studentCookieMaxAge = 60 * 60 * 24 * 365;

function resolveStudentId(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);

  return existingId && validateAnonymousStudentId(existingId)
    ? { anonymousId: existingId, shouldSetCookie: false }
    : { anonymousId: createAnonymousStudentId(), shouldSetCookie: true };
}

function isValidAiResult(result: { text: string; inputTokens: number; outputTokens: number }) {
  return Boolean(result.text.trim()) && result.inputTokens >= 0 && result.outputTokens >= 0;
}

export async function POST(request: Request) {
  const parsed = resumeAiSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", message: "请求内容无效。" },
      { status: 400 },
    );
  }

  const settings = getAiSettings();
  const featureConfig = getAiFeatureConfig(parsed.data.feature);
  const maxOutputTokens = featureConfig.maxOutputTokens ?? settings.maxOutputTokens;
  if (!validateAiInputLength(parsed.data.input, settings)) {
    return NextResponse.json(
      { error: "input_too_long", message: "输入内容过长，请精简后重试。" },
      { status: 413 },
    );
  }
  if (!settings.apiKeyConfigured || !settings.baseUrl) {
    return NextResponse.json(
      { error: "ai_not_configured", message: "AI 服务尚未配置，请检查服务端环境变量。" },
      { status: 503 },
    );
  }

  const db = getDb();
  const inviteGate = await getSystemSettings(db);
  if (inviteGate.inviteGateRequired && !db) {
    return NextResponse.json(
      { error: "database_required", message: "AI 功能需要先配置数据库并通过邀请码激活。" },
      { status: 503 },
    );
  }

  const student = resolveStudentId(request);
  const model = parsed.data.model?.trim() || settings.model;

  if (!inviteGate.inviteGateRequired) {
    try {
      const aiResult = await callCareerDeckAi({
        feature: parsed.data.feature,
        input: parsed.data.input,
        model,
        maxOutputTokens,
        timeoutMs: settings.timeoutMs,
        baseUrl: settings.baseUrl,
        apiKey: getAiApiKey(),
        provider: settings.provider,
        responseFormat: featureConfig.responseFormat,
      });

      if (!isValidAiResult(aiResult)) {
        return NextResponse.json(
          { error: "invalid_ai_response", message: "AI 返回结果格式异常，请稍后重试。" },
          { status: 502 },
        );
      }

      const response = NextResponse.json({
        result: aiResult.text,
        model,
        remainingUses: null,
        inviteGateRequired: false,
      });

      if (student.shouldSetCookie) {
        response.headers.set(
          "Set-Cookie",
          createHttpOnlyCookie(studentCookieName, student.anonymousId, studentCookieMaxAge),
        );
      }

      return response;
    } catch {
      return NextResponse.json(
        { error: "ai_request_failed", message: "AI 服务暂时不可用，请稍后重试。" },
        { status: 502 },
      );
    }
  }

  const quotaResult = await runAiRequestWithQuota({
    repo: createAiUsageRepository(db as AiUsageDb, student.anonymousId),
    request: {
      userId: student.anonymousId,
      requestId: parsed.data.requestId?.trim() || randomUUID(),
      feature: parsed.data.feature,
      resumeId: parsed.data.resumeId,
      model,
      input: parsed.data.input,
    },
    callAi: () => callCareerDeckAi({
      feature: parsed.data.feature,
      input: parsed.data.input,
      model,
      maxOutputTokens,
      timeoutMs: settings.timeoutMs,
      baseUrl: settings.baseUrl,
      apiKey: getAiApiKey(),
      provider: settings.provider,
      responseFormat: featureConfig.responseFormat,
    }),
  });

  if (!quotaResult.ok) {
    return NextResponse.json(
      {
        error: quotaResult.error,
        message: quotaResult.message,
      },
      { status: quotaResult.error === "ai_request_failed" ? 502 : 403 },
    );
  }

  const response = NextResponse.json({
    result: quotaResult.text,
    model,
    remainingUses: quotaResult.remainingUses,
  });

  if (student.shouldSetCookie) {
    response.headers.set(
      "Set-Cookie",
      createHttpOnlyCookie(studentCookieName, student.anonymousId, studentCookieMaxAge),
    );
  }

  return response;
}
