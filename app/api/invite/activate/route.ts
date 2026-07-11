import { NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import {
  type InviteActivationDb,
  activateInviteCode,
} from "@/lib/invite-codes/invite-code-api-store";
import { validateInviteCodeFormat } from "@/lib/invite-codes/invite-code-security";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const studentCookieMaxAge = 60 * 60 * 24 * 365;

const activateSchema = z.object({
  code: z.string().min(1).max(32),
});

function resolveStudentId(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);

  return existingId && validateAnonymousStudentId(existingId)
    ? { anonymousId: existingId, shouldSetCookie: false }
    : { anonymousId: createAnonymousStudentId(), shouldSetCookie: true };
}

export async function POST(request: Request) {
  const parsed = activateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success || !validateInviteCodeFormat(parsed.data.code)) {
    return NextResponse.json(
      {
        error: "invalid",
        message: "邀请码无效，请检查后重试",
      },
      { status: 400 },
    );
  }

  const student = resolveStudentId(request);
  const result = await activateInviteCode({
    db: getDb() as InviteActivationDb | null,
    anonymousId: student.anonymousId,
    code: parsed.data.code,
    hashSecret: process.env.CAREERDECK_INVITE_HASH_SECRET ?? "",
  });
  const response = result.ok
    ? NextResponse.json({ invite: result.invite })
    : NextResponse.json(
        {
          error: result.error,
          message: result.message,
        },
        { status: result.status },
      );

  if (student.shouldSetCookie) {
    response.headers.set(
      "Set-Cookie",
      createHttpOnlyCookie(studentCookieName, student.anonymousId, studentCookieMaxAge),
    );
  }

  return response;
}
