import { NextResponse } from "next/server";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { clearHttpOnlyCookie } from "@/lib/http/cookies";

export async function POST() {
  const response = NextResponse.json({ ok: true });

  response.headers.set("Set-Cookie", clearHttpOnlyCookie(adminCookieName));

  return response;
}
