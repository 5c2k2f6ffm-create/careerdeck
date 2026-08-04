import { randomUUID } from "node:crypto";
import { Buffer } from "node:buffer";
import { NextResponse } from "next/server";
import { z } from "zod";

import { runAiRequestWithQuota } from "@/lib/ai/ai-quota";
import { createAiUsageRepository, type AiUsageDb } from "@/lib/ai/ai-usage-db";
import {
  callCareerDeckDocumentOcr,
  callCareerDeckVisionExtract,
  getVisionApiKey,
  getVisionSettings,
} from "@/lib/ai/vision-provider";
import { getDb } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import { getSystemSettings } from "@/lib/settings/system-settings";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

export const runtime = "nodejs";

const documentKindSchema = z.enum(["jd", "resume"]);
const maxDocumentBytes = 8 * 1024 * 1024;
const studentCookieMaxAge = 60 * 60 * 24 * 365;

function resolveStudentId(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);

  return existingId && validateAnonymousStudentId(existingId)
    ? { anonymousId: existingId, shouldSetCookie: false }
    : { anonymousId: createAnonymousStudentId(), shouldSetCookie: true };
}

function isSupportedDocument(file: File) {
  return file.type.startsWith("image/") || file.type === "application/pdf";
}

function isValidAiResult(result: { text: string; inputTokens: number; outputTokens: number }) {
  return Boolean(result.text.trim()) && result.inputTokens >= 0 && result.outputTokens >= 0;
}

export async function POST(request: Request) {
  const formData = await request.formData().catch(() => null);
  const kind = documentKindSchema.safeParse(formData?.get("kind"));
  const fileEntry = formData?.get("file");

  if (!formData || !kind.success || !(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "invalid_request", message: "请上传有效的 JD 或简历文件。" },
      { status: 400 },
    );
  }

  if (!isSupportedDocument(fileEntry) || fileEntry.size <= 0 || fileEntry.size > maxDocumentBytes) {
    return NextResponse.json(
      { error: "invalid_file", message: "请上传 8MB 以内的图片或 PDF 文件。" },
      { status: 400 },
    );
  }

  const settings = getVisionSettings();
  if (!settings.apiKeyConfigured || !settings.baseUrl) {
    return NextResponse.json(
      { error: "vision_not_configured", message: "图片/PDF 识别服务尚未配置，请先粘贴文本使用。" },
      { status: 503 },
    );
  }

  const db = getDb();
  const inviteGate = await getSystemSettings(db);
  if (inviteGate.inviteGateRequired && !db) {
    return NextResponse.json(
      { error: "database_required", message: "AI 文件识别需要先配置数据库并通过邀请码激活。" },
      { status: 503 },
    );
  }

  const student = resolveStudentId(request);
  const arrayBuffer = await fileEntry.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const feature = kind.data === "jd" ? "jd_extract" : "resume_extract";
  const isPdf = fileEntry.type === "application/pdf";
  const model = isPdf ? settings.ocrModel : settings.model;
  const requestId = formData.get("requestId");
  const resumeId = formData.get("resumeId");
  const callAi = () => {
    if (isPdf) {
      return callCareerDeckDocumentOcr({
        fileName: fileEntry.name,
        mimeType: fileEntry.type,
        base64,
        apiKey: getVisionApiKey(),
        baseUrl: settings.baseUrl,
        model,
        timeoutMs: settings.timeoutMs,
      });
    }

    return callCareerDeckVisionExtract({
      kind: kind.data,
      fileName: fileEntry.name,
      mimeType: fileEntry.type,
      base64,
      apiKey: getVisionApiKey(),
      baseUrl: settings.baseUrl,
      model,
      maxOutputTokens: settings.maxOutputTokens,
      timeoutMs: settings.timeoutMs,
    });
  };

  if (!inviteGate.inviteGateRequired) {
    try {
      const aiResult = await callAi();
      if (!isValidAiResult(aiResult)) {
        return NextResponse.json(
          { error: "invalid_ai_response", message: "文件识别结果为空，请改用文本粘贴。" },
          { status: 502 },
        );
      }

      const response = NextResponse.json({
        result: aiResult.text,
        model,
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
        { error: "vision_request_failed", message: "文件识别暂时不可用，请改用文本粘贴。" },
        { status: 502 },
      );
    }
  }

  const quotaResult = await runAiRequestWithQuota({
    repo: createAiUsageRepository(db as AiUsageDb, student.anonymousId),
    request: {
      userId: student.anonymousId,
      requestId: typeof requestId === "string" && requestId.trim() ? requestId.trim() : randomUUID(),
      feature,
      resumeId: typeof resumeId === "string" && resumeId.trim() ? resumeId.trim() : undefined,
      model,
      input: `${kind.data}:${fileEntry.name}:${fileEntry.type}:${fileEntry.size}`,
    },
    callAi,
  });

  if (!quotaResult.ok) {
    return NextResponse.json(
      { error: quotaResult.error, message: quotaResult.message },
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
