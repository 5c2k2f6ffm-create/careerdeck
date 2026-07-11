import { describe, expect, it, vi } from "vitest";

import {
  createAdminSessionToken,
  getAdminLoginMode,
  validateAdminSessionToken,
} from "@/lib/admin/admin-session";

describe("admin session helpers", () => {
  it("keeps admin login unavailable until secure credentials are configured", () => {
    vi.stubEnv("CAREERDECK_OWNER_EMAIL", "");
    vi.stubEnv("CAREERDECK_OWNER_PASSWORD_HASH", "");

    expect(getAdminLoginMode()).toEqual({
      enabled: false,
      reason: "Owner credentials are not configured.",
    });

    vi.unstubAllEnvs();
  });

  it("signs and validates tamper-resistant admin session tokens", async () => {
    const token = await createAdminSessionToken({
      adminUserId: "admin_123",
      role: "owner",
      secret: "session-secret",
      expiresAt: new Date("2030-01-01T00:00:00.000Z"),
    });

    await expect(
      validateAdminSessionToken(token, "session-secret", new Date("2029-01-01T00:00:00.000Z")),
    ).resolves.toEqual({
      adminUserId: "admin_123",
      role: "owner",
    });
    await expect(
      validateAdminSessionToken(`${token}x`, "session-secret", new Date("2029-01-01T00:00:00.000Z")),
    ).resolves.toBeNull();
  });
});
