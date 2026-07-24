import { describe, expect, it, vi } from "vitest";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { createAdminSessionToken } from "@/lib/admin/admin-session";

async function adminCookie(role: "admin" | "owner" = "owner") {
  vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");

  const token = await createAdminSessionToken({
    adminUserId: role,
    role,
    secret: "session-secret",
    expiresAt: new Date("2030-01-01T00:00:00.000Z"),
  });

  return `${adminCookieName}=${token}`;
}

describe("/api/admin/settings/invite-gate", () => {
  it("rejects unauthenticated requests", async () => {
    vi.resetModules();
    const { GET } = await import("@/app/api/admin/settings/invite-gate/route");

    const response = await GET(new Request("http://localhost/api/admin/settings/invite-gate"));

    expect(response.status).toBe(401);
  });

  it("requires owner permission to change the invite gate", async () => {
    vi.resetModules();
    const { PATCH } = await import("@/app/api/admin/settings/invite-gate/route");

    const response = await PATCH(new Request("http://localhost/api/admin/settings/invite-gate", {
      method: "PATCH",
      headers: new Headers({ cookie: await adminCookie("admin") }),
      body: JSON.stringify({ inviteGateRequired: false }),
    }));

    expect(response.status).toBe(403);
    expect((await response.json()).message).toContain("owner");
    vi.unstubAllEnvs();
  });

  it("reports database setup before saving the invite gate", async () => {
    vi.resetModules();
    const { PATCH } = await import("@/app/api/admin/settings/invite-gate/route");

    const response = await PATCH(new Request("http://localhost/api/admin/settings/invite-gate", {
      method: "PATCH",
      headers: new Headers({ cookie: await adminCookie("owner") }),
      body: JSON.stringify({ inviteGateRequired: false }),
    }));

    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe("database_required");
    vi.unstubAllEnvs();
  });

  it("reports a missing system settings migration when saving fails", async () => {
    vi.resetModules();
    const fakeDb = {};
    const updateInviteGateSetting = vi.fn(async () => {
      throw Object.assign(new Error('relation "system_settings" does not exist'), { code: "42P01" });
    });
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.doMock("@/lib/db/connection", () => ({ getDb: () => fakeDb }));
    vi.doMock("@/lib/settings/system-settings", () => ({
      getSystemSettings: vi.fn(),
      updateInviteGateSetting,
    }));

    const { PATCH } = await import("@/app/api/admin/settings/invite-gate/route");
    const response = await PATCH(new Request("http://localhost/api/admin/settings/invite-gate", {
      method: "PATCH",
      headers: new Headers({ cookie: await adminCookie("owner") }),
      body: JSON.stringify({ inviteGateRequired: false }),
    }));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("system_settings_migration_required");
    expect(body.message).toContain("0005_system_settings");
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/settings/system-settings");
    consoleError.mockRestore();
  });

  it("updates the server-side invite gate setting", async () => {
    vi.resetModules();
    const fakeDb = {};
    const updateInviteGateSetting = vi.fn(async () => ({
      inviteGateRequired: false,
      databaseConfigured: true,
      source: "database",
      updatedAt: null,
    }));
    vi.doMock("@/lib/db/connection", () => ({ getDb: () => fakeDb }));
    vi.doMock("@/lib/settings/system-settings", () => ({
      getSystemSettings: vi.fn(),
      updateInviteGateSetting,
    }));

    const { PATCH } = await import("@/app/api/admin/settings/invite-gate/route");
    const response = await PATCH(new Request("http://localhost/api/admin/settings/invite-gate", {
      method: "PATCH",
      headers: new Headers({ cookie: await adminCookie("owner") }),
      body: JSON.stringify({ inviteGateRequired: false }),
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.settings.inviteGateRequired).toBe(false);
    expect(updateInviteGateSetting).toHaveBeenCalledWith(fakeDb, {
      inviteGateRequired: false,
      updatedBy: "owner",
    });
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/settings/system-settings");
  });
});
