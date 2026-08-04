import { NextResponse } from "next/server";
import { z } from "zod";
import { adminCookieName, verifyPassword } from "@/lib/admin/admin-auth";
import { createAdminSessionToken, getAdminDeviceFingerprint, getAdminLoginMode } from "@/lib/admin/admin-session";
import { createHttpOnlyCookie } from "@/lib/http/cookies";

const loginSchema = z.object({ email: z.string().email().optional(), password: z.string().min(1).max(200).optional(), code: z.string().max(120).optional() });
const adminSessionMaxAge = 60 * 60 * 24 * 30;

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_request", message: "请求内容无效。" }, { status: 400 });
  if (!getAdminLoginMode().enabled) return NextResponse.json({ error: "admin_login_not_configured", message: "请先配置管理员登录凭证。" }, { status: 503 });
  const sessionSecret = process.env.CAREERDECK_SESSION_SECRET;
  const codeMatches = Boolean(parsed.data.code && process.env.CAREERDECK_ADMIN_DEVICE_CODE && parsed.data.code === process.env.CAREERDECK_ADMIN_DEVICE_CODE);
  let authenticated = codeMatches;
  if (!authenticated && parsed.data.email && parsed.data.password && process.env.CAREERDECK_OWNER_EMAIL && process.env.CAREERDECK_OWNER_PASSWORD_HASH) {
    authenticated = parsed.data.email.toLowerCase() === process.env.CAREERDECK_OWNER_EMAIL.toLowerCase() && await verifyPassword(parsed.data.password, process.env.CAREERDECK_OWNER_PASSWORD_HASH);
  }
  if (!authenticated) return NextResponse.json({ error: "invalid_credentials", message: "管理员凭证无效。" }, { status: 401 });
  if (!sessionSecret) return NextResponse.json({ error: "admin_login_not_configured", message: "请先配置 CAREERDECK_SESSION_SECRET。" }, { status: 503 });
  const token = await createAdminSessionToken({ adminUserId: codeMatches ? "device-owner" : "owner", role: "owner", secret: sessionSecret, expiresAt: new Date(Date.now() + adminSessionMaxAge * 1000), ...(codeMatches ? { deviceFingerprint: getAdminDeviceFingerprint(request.headers) } : {}) });
  const response = NextResponse.json({ admin: { id: codeMatches ? "device-owner" : "owner", role: "owner", deviceBound: codeMatches } });
  response.headers.set("Set-Cookie", createHttpOnlyCookie(adminCookieName, token, adminSessionMaxAge));
  return response;
}
