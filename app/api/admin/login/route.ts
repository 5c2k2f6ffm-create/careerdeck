import { NextResponse } from "next/server";
import { z } from "zod";

import { adminCookieName, verifyPassword } from "@/lib/admin/admin-auth";
import { createAdminSessionToken, getAdminLoginMode } from "@/lib/admin/admin-session";
import { createHttpOnlyCookie } from "@/lib/http/cookies";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
});

const adminSessionMaxAge = 60 * 60 * 8;

export async function POST(request: Request) {
  const loginMode = getAdminLoginMode();

  if (!loginMode.enabled) {
    return NextResponse.json(
      {
        error: "admin_login_not_configured",
        message: "管理员登录尚未配置服务端凭证。",
      },
      { status: 503 },
    );
  }

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const ownerEmail = process.env.CAREERDECK_OWNER_EMAIL;
  const passwordHash = process.env.CAREERDECK_OWNER_PASSWORD_HASH;
  const sessionSecret = process.env.CAREERDECK_SESSION_SECRET;

  if (!ownerEmail || !passwordHash || !sessionSecret) {
    return NextResponse.json(
      {
        error: "admin_login_not_configured",
        message: "管理员登录尚未配置完整服务端凭证。",
      },
      { status: 503 },
    );
  }

  const emailMatches = parsed.data.email.toLowerCase() === ownerEmail.toLowerCase();
  const passwordMatches = emailMatches
    ? await verifyPassword(parsed.data.password, passwordHash)
    : false;

  if (!emailMatches || !passwordMatches) {
    return NextResponse.json({ error: "invalid_credentials" }, { status: 401 });
  }

  const token = await createAdminSessionToken({
    adminUserId: "owner",
    role: "owner",
    secret: sessionSecret,
    expiresAt: new Date(Date.now() + adminSessionMaxAge * 1000),
  });
  const response = NextResponse.json({
    admin: {
      id: "owner",
      role: "owner",
    },
  });

  response.headers.set(
    "Set-Cookie",
    createHttpOnlyCookie(adminCookieName, token, adminSessionMaxAge),
  );

  return response;
}
