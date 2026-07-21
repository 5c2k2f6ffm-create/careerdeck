import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import { activateInviteCode, type InviteActivationDb } from "@/lib/invite-codes/invite-code-api-store";
import { validateInviteCodeFormat } from "@/lib/invite-codes/invite-code-security";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const activateSchema = z.object({ code: z.string().min(1).max(32) });

export async function POST(request: Request) {
  const parsed = activateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !validateInviteCodeFormat(parsed.data.code.trim().toUpperCase())) {
    return NextResponse.json({ error: "invalid", message: "邀请码无效，请检查后重试。" }, { status: 400 });
  }

  const existingStudentId = readCookie(request.headers.get("cookie"), studentCookieName);
  const anonymousId = existingStudentId && validateAnonymousStudentId(existingStudentId)
    ? existingStudentId
    : createAnonymousStudentId();
  const result = await activateInviteCode({
    db: getDb() as InviteActivationDb | null,
    anonymousId,
    code: parsed.data.code.trim().toUpperCase(),
    hashSecret: process.env.CAREERDECK_INVITE_HASH_SECRET ?? "stage-2-preview-secret",
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error, message: result.message }, { status: result.status });
  }

  const response = NextResponse.json({ invite: result.invite });
  response.headers.set("Set-Cookie", createHttpOnlyCookie(studentCookieName, anonymousId, 60 * 60 * 24 * 365));
  return response;
}
