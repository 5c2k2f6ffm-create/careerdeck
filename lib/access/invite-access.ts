import { createHmac, timingSafeEqual } from "node:crypto";
import { readCookie } from "@/lib/http/cookies";

export const inviteAccessCookieName = "careerdeck_invite_access";
const inviteAccessMaxAge = 60 * 60 * 24 * 30;
function secret() { return process.env.CAREERDECK_INVITE_ACCESS_SECRET || process.env.CAREERDECK_SESSION_SECRET || "local-careerdeck-invite-secret"; }
function sign(value: string) { return createHmac("sha256", secret()).update(value).digest("base64url"); }
export function getInviteCode() { return (process.env.CAREERDECK_INVITE_CODE?.trim().replace(/^['"]|['"]$/g, "") || "1111").toUpperCase(); }
export function createInviteAccessToken(now = Date.now()) { const payload = `${now + inviteAccessMaxAge * 1000}`; return `${payload}.${sign(payload)}`; }
export function hasInviteAccess(cookieHeader: string | null, now = Date.now()) {
  const token = readCookie(cookieHeader, inviteAccessCookieName); if (!token) return false;
  const [expiresAt, signature] = token.split("."); if (!expiresAt || !signature || Number(expiresAt) <= now) return false;
  const expected = Buffer.from(sign(expiresAt)); const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
