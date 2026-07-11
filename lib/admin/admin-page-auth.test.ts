import { describe, expect, it } from "vitest";

import {
  getAdminPageAccess,
  protectedAdminPaths,
} from "@/lib/admin/admin-page-auth";
import { adminCookieName } from "@/lib/admin/admin-auth";
import { createAdminSessionToken } from "@/lib/admin/admin-session";

describe("admin page access", () => {
  it("lists every protected admin page except the login page", () => {
    expect(protectedAdminPaths).toEqual([
      "/admin",
      "/admin/invite-codes",
      "/admin/ai-usage",
      "/admin/feedback",
      "/admin/settings",
    ]);
  });

  it("redirects missing or invalid admin sessions to admin login", async () => {
    await expect(getAdminPageAccess(null, "session-secret")).resolves.toEqual({
      authorized: false,
      redirectTo: "/admin/login",
    });
    await expect(
      getAdminPageAccess(`${adminCookieName}=invalid`, "session-secret"),
    ).resolves.toEqual({
      authorized: false,
      redirectTo: "/admin/login",
    });
  });

  it("allows valid admin and owner sessions", async () => {
    const token = await createAdminSessionToken({
      adminUserId: "owner",
      role: "owner",
      secret: "session-secret",
      expiresAt: new Date("2030-01-01T00:00:00.000Z"),
    });

    await expect(
      getAdminPageAccess(
        `${adminCookieName}=${encodeURIComponent(token)}`,
        "session-secret",
        new Date("2029-01-01T00:00:00.000Z"),
      ),
    ).resolves.toEqual({
      authorized: true,
      admin: {
        adminUserId: "owner",
        role: "owner",
      },
    });
  });
});
