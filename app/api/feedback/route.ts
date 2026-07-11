import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/lib/db/connection";
import { validateFeedbackAttachment } from "@/lib/feedback/feedback-security";
import { createFeedbackTicket, type FeedbackDb } from "@/lib/feedback/feedback-store";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const studentCookieMaxAge = 60 * 60 * 24 * 365;
const feedbackRateLimitWindowMs = 5 * 60 * 1000;
const feedbackRateLimitMax = 5;
const feedbackRateLimit = new Map<string, { count: number; resetAt: number }>();

const feedbackSchema = z.object({
  type: z.enum(["feature", "usage", "bug", "ai_result", "template", "privacy", "other"]),
  title: z.string().trim().min(1).max(160),
  content: z.string().trim().min(1).max(4000),
  contact: z.string().trim().max(254).optional(),
  relatedPage: z.string().trim().max(1000).optional(),
  resumeId: z.string().trim().max(120).optional(),
  aiUsageRecordId: z.string().trim().max(120).optional(),
  screenshot: z
    .object({
      fileName: z.string().trim().min(1).max(255),
      fileType: z.string().trim().min(1).max(120),
      fileSize: z.number().int().positive(),
    })
    .optional(),
});

function resolveStudentId(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);

  return existingId && validateAnonymousStudentId(existingId)
    ? { anonymousId: existingId, shouldSetCookie: false }
    : { anonymousId: createAnonymousStudentId(), shouldSetCookie: true };
}

function feedbackLookupSecret() {
  return process.env.CAREERDECK_FEEDBACK_LOOKUP_SECRET ?? process.env.CAREERDECK_SESSION_SECRET ?? "";
}

function getFeedbackRateLimitRetryAfter(key: string, now = Date.now()) {
  const current = feedbackRateLimit.get(key);

  if (!current || current.resetAt <= now) {
    feedbackRateLimit.set(key, { count: 1, resetAt: now + feedbackRateLimitWindowMs });
    return null;
  }

  if (current.count >= feedbackRateLimitMax) {
    return Math.ceil((current.resetAt - now) / 1000);
  }

  current.count += 1;
  return null;
}

export async function POST(request: Request) {
  const parsed = feedbackSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "invalid_request",
        message: "标题和内容不能为空。",
      },
      { status: 400 },
    );
  }

  const attachmentValidation = validateFeedbackAttachment(parsed.data.screenshot);

  if (!attachmentValidation.ok) {
    return NextResponse.json(
      {
        error: attachmentValidation.error,
        message:
          attachmentValidation.error === "file_too_large"
            ? "截图不能超过 4MB。"
            : "截图仅支持 PNG、JPG 或 WebP 格式。",
      },
      { status: 400 },
    );
  }

  const student = resolveStudentId(request);
  const retryAfter = getFeedbackRateLimitRetryAfter(student.anonymousId);

  if (retryAfter !== null) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message: "提交过于频繁，请稍后再试。",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
        },
      },
    );
  }

  const result = await createFeedbackTicket({
    db: getDb() as FeedbackDb | null,
    anonymousId: student.anonymousId,
    lookupSecret: feedbackLookupSecret(),
    input: {
      type: parsed.data.type,
      title: parsed.data.title,
      content: parsed.data.content,
      contact: parsed.data.contact,
      relatedPage: parsed.data.relatedPage,
      resumeId: parsed.data.resumeId,
      aiUsageRecordId: parsed.data.aiUsageRecordId,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        message: result.message,
      },
      { status: result.status },
    );
  }

  const response = NextResponse.json(
    {
      ticket: result.ticket,
      lookupToken: result.lookupToken,
    },
    { status: 201 },
  );

  if (student.shouldSetCookie) {
    response.headers.set(
      "Set-Cookie",
      createHttpOnlyCookie(studentCookieName, student.anonymousId, studentCookieMaxAge),
    );
  }

  return response;
}
