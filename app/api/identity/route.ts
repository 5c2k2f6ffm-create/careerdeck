import { NextResponse } from "next/server";

import { getDatabaseStatus } from "@/lib/db/connection";
import { createHttpOnlyCookie, readCookie } from "@/lib/http/cookies";
import {
  createAnonymousStudentId,
  studentCookieName,
  validateAnonymousStudentId,
} from "@/lib/users/student-identity";

const studentCookieMaxAge = 60 * 60 * 24 * 365;

export async function GET(request: Request) {
  const existingId = readCookie(request.headers.get("cookie"), studentCookieName);
  const anonymousId =
    existingId && validateAnonymousStudentId(existingId)
      ? existingId
      : createAnonymousStudentId();
  const response = NextResponse.json({
    student: {
      anonymousId,
      role: "student",
    },
    database: getDatabaseStatus(),
  });

  if (!existingId || !validateAnonymousStudentId(existingId)) {
    response.headers.set(
      "Set-Cookie",
      createHttpOnlyCookie(studentCookieName, anonymousId, studentCookieMaxAge),
    );
  }

  return response;
}
