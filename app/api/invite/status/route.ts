import { NextResponse } from "next/server";

import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import {
  type InviteActivationDb,
  getStudentInviteState,
} from "@/lib/invite-codes/invite-code-api-store";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const studentCookieMaxAge = 60 * 60 * 24 * 365;

function resolveStudentId(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);

  return existingId && validateAnonymousStudentId(existingId)
    ? { anonymousId: existingId, shouldSetCookie: false }
    : { anonymousId: createAnonymousStudentId(), shouldSetCookie: true };
}

export async function GET(request: Request) {
  const student = resolveStudentId(request);
  const state = await getStudentInviteState({
    db: getDb() as InviteActivationDb | null,
    anonymousId: student.anonymousId,
  });
  const response = NextResponse.json({
    student: {
      anonymousId: student.anonymousId,
    },
    database: getDatabaseStatus(),
    invite: state.invite,
    databaseRequired: state.databaseRequired,
  });

  if (student.shouldSetCookie) {
    response.headers.set(
      "Set-Cookie",
      createHttpOnlyCookie(studentCookieName, student.anonymousId, studentCookieMaxAge),
    );
  }

  return response;
}
