import { describe, expect, it, vi } from "vitest";

import { studentCookieName } from "@/lib/users/student-identity";

describe("GET /api/invite/status", () => {
  it("returns a server-owned student identity and no client-forged quota when database is missing", async () => {
    vi.resetModules();
    const { GET } = await import("@/app/api/invite/status/route");
    const response = await GET(new Request("http://localhost/api/invite/status"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.student.anonymousId).toMatch(/^stu_[a-f0-9]{32}$/);
    expect(body.database.configured).toBe(false);
    expect(body.databaseRequired).toBe(true);
    expect(body.inviteGateRequired).toBe(true);
    expect(body.invite).toBeNull();
    expect(response.headers.get("set-cookie")).toContain(studentCookieName);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(JSON.stringify(body)).not.toContain("codeHash");
  });

  it("does not expose exhausted invite quota when invite gate is disabled", async () => {
    vi.resetModules();
    const getStudentInviteState = vi.fn(async () => ({
      databaseRequired: false,
      invite: {
        status: "exhausted",
        totalUses: 3,
        usedUses: 3,
        remainingUses: 0,
        assignedName: null,
        activatedAt: null,
      },
    }));

    vi.doMock("@/lib/db/connection", () => ({
      getDb: () => ({}),
      getDatabaseStatus: () => ({ configured: true }),
    }));
    vi.doMock("@/lib/settings/system-settings", () => ({
      getSystemSettings: vi.fn(async () => ({
        inviteGateRequired: false,
        databaseConfigured: true,
        source: "database",
        updatedAt: null,
      })),
    }));
    vi.doMock("@/lib/invite-codes/invite-code-api-store", () => ({
      getStudentInviteState,
    }));

    const { GET } = await import("@/app/api/invite/status/route");
    const response = await GET(new Request("http://localhost/api/invite/status"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.inviteGateRequired).toBe(false);
    expect(body.databaseRequired).toBe(false);
    expect(body.invite).toBeNull();
    expect(getStudentInviteState).not.toHaveBeenCalled();

    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/settings/system-settings");
    vi.doUnmock("@/lib/invite-codes/invite-code-api-store");
  });
});
