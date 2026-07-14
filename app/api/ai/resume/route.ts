import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { runAiRequestWithQuota } from "@/lib/ai/ai-quota";
import {
  getAiFeatureConfig,
  resumeAiFeatureValues,
} from "@/lib/ai/ai-feature-registry";
import {
  callCareerDeckAi,
  getAiApiKey,
  getAiSettings,
  validateAiInputLength,
} from "@/lib/ai/ai-provider";
import { type AiUsageDb, createAiUsageRepository } from "@/lib/ai/ai-usage-db";
import { getDb } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const studentCookieMaxAge = 60 * 60 * 24 * 365;

const resumeAiSchema = z.object({
  feature: z.enum(resumeAiFeatureValues),
  input: z.string().min(1),
  resumeId: z.string().max(120).optional(),
  requestId: z.string().max(120).optional(),
});

function resolveStudentId(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);

  return existingId && validateAnonymousStudentId(existingId)
    ? { anonymousId: existingId, shouldSetCookie: false }
    : { anonymousId: createAnonymousStudentId(), shouldSetCookie: true };
}

function withStudentCookie(
  response: NextResponse,
  student: ReturnType<typeof resolveStudentId>,
) {
  if (student.shouldSetCookie) {
    response.headers.set(
      "Set-Cookie",
      createHttpOnlyCookie(studentCookieName, student.anonymousId, studentCookieMaxAge),
    );
  }

  return response;
}

export async function POST(request: Request) {
  const parsed = resumeAiSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const featureConfig = getAiFeatureConfig(parsed.data.feature);

  if (featureConfig.status === "reserved") {
    return NextResponse.json(
      {
        error: "feature_reserved",
        message: "JD 匹配功能已预留，等待接入专用 skill 后开放。",
      },
      { status: 409 },
    );
  }

  const settings = getAiSettings();

  if (!validateAiInputLength(parsed.data.input, settings)) {
    return NextResponse.json(
      {
        error: "input_too_long",
        message: "输入内容过长，请精简后重试。",
      },
      { status: 413 },
    );
  }

  if (!settings.apiKeyConfigured || !settings.baseUrl) {
    return NextResponse.json(
      {
        error: "ai_not_configured",
        message: "AI 服务尚未配置，请联系管理员。",
      },
      { status: 503 },
    );
  }

  const db = getDb() as AiUsageDb | null;

  if (!db) {
    return NextResponse.json(
      {
        error: "database_required",
        message: "AI 次数需要数据库支持，请先配置 DATABASE_URL。",
      },
      { status: 503 },
    );
  }

  const student = resolveStudentId(request);
  const result = await runAiRequestWithQuota({
    repo: createAiUsageRepository(db, student.anonymousId),
    request: {
      userId: student.anonymousId,
      requestId: parsed.data.requestId ?? randomUUID(),
      feature: parsed.data.feature,
      resumeId: parsed.data.resumeId,
      model: settings.model,
      input: parsed.data.input,
    },
    callAi: () =>
      callCareerDeckAi({
        feature: parsed.data.feature,
        input: parsed.data.input,
        model: settings.model,
        maxOutputTokens: settings.maxOutputTokens,
        timeoutMs: settings.timeoutMs,
        baseUrl: settings.baseUrl,
        apiKey: getAiApiKey(),
      }),
  });

  if (!result.ok) {
    const status = result.error === "quota_exhausted" ? 403 : 502;

    return withStudentCookie(
      NextResponse.json(
        {
          error: result.error,
          message: result.message,
        },
        { status },
      ),
      student,
    );
  }

  return withStudentCookie(
    NextResponse.json({
      result: result.text,
      remainingUses: result.remainingUses,
      model: settings.model,
    }),
    student,
  );
}
