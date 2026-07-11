import { describe, expect, it, vi } from "vitest";

import { GET, POST } from "@/app/api/admin/invite-codes/route";
import { adminCookieName } from "@/lib/admin/admin-auth";
import { createAdminSessionToken } from "@/lib/admin/admin-session";

async function ownerCookie() {
  vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");

  const token = await createAdminSessionToken({
    adminUserId: "owner",
    role: "owner",
    secret: "session-secret",
    expiresAt: new Date("2030-01-01T00:00:00.000Z"),
  });

  return `${adminCookieName}=${token}`;
}

describe("/api/admin/invite-codes", () => {
  it("rejects unauthenticated admin requests", async () => {
    const response = await GET(new Request("http://localhost/api/admin/invite-codes"));

    expect(response.status).toBe(401);
  });

  it("reports database setup status for authenticated admins without leaking secrets", async () => {
    const response = await GET(
      new Request("http://localhost/api/admin/invite-codes", {
        headers: new Headers({ cookie: await ownerCookie() }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.database.configured).toBe(false);
    expect(body.summary.total).toBe(0);
    expect(JSON.stringify(body)).not.toContain("session-secret");

    vi.unstubAllEnvs();
  });

  it("can generate preview-only invite codes when the database is not configured", async () => {
    const response = await POST(
      new Request("http://localhost/api/admin/invite-codes", {
        method: "POST",
        headers: new Headers({ cookie: await ownerCookie() }),
        body: JSON.stringify({ count: 2 }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(202);
    expect(body.generated).toHaveLength(2);
    expect(body.generated[0].plainCode).toMatch(/^CD-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(JSON.stringify(body.generated)).not.toContain("codeHash");

    vi.unstubAllEnvs();
  });
});
