import { adminCookieName } from "@/lib/admin/admin-auth";
import { getAdminDeviceFingerprint, validateAdminSessionToken } from "@/lib/admin/admin-session";
import { readCookie } from "@/lib/http/cookies";

export const protectedAdminPaths = [
  "/admin",
  "/admin/invite-codes",
  "/admin/ai-usage",
  "/admin/feedback",
  "/admin/settings",
] as const;

export async function getAdminPageAccess(
  cookieHeader: string | null,
  sessionSecret: string,
  now = new Date(),
  requestHeaders?: Headers,
) {
  const token = readCookie(cookieHeader, adminCookieName);
  const admin = await validateAdminSessionToken(token ?? undefined, sessionSecret, now, requestHeaders ? getAdminDeviceFingerprint(requestHeaders) : undefined);

  if (!admin) {
    return {
      authorized: false,
      redirectTo: "/admin/login",
    } as const;
  }

  return {
    authorized: true,
    admin,
  } as const;
}
