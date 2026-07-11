import { describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/admin/login/route";
import { adminCookieName, createPasswordHash } from "@/lib/admin/admin-auth";

describe("POST /api/admin/login", () => {
  it("does not allow admin login before owner credentials are configured", async () => {
    vi.stubEnv("CAREERDECK_OWNER_EMAIL", "");
    vi.stubEnv("CAREERDECK_OWNER_PASSWORD_HASH", "");

    const response = await POST(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email: "owner@example.com", password: "secret" }),
      }),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get("set-cookie")).toBeNull();

    vi.unstubAllEnvs();
  });

  it("sets an httpOnly admin session cookie for valid owner credentials", async () => {
    vi.stubEnv("CAREERDECK_OWNER_EMAIL", "owner@example.com");
    vi.stubEnv("CAREERDECK_OWNER_PASSWORD_HASH", await createPasswordHash("secret"));
    vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");

    const response = await POST(
      new Request("http://localhost/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email: "owner@example.com", password: "secret" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.admin.role).toBe("owner");
    expect(response.headers.get("set-cookie")).toContain(adminCookieName);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(JSON.stringify(body)).not.toContain("session-secret");

    vi.unstubAllEnvs();
  });
});
