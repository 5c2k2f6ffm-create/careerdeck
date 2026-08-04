import { describe, expect, it, vi } from "vitest";

describe("PATCH /api/admin/feedback/[ticketId]", () => {
  it("rejects anonymous updates", async () => {
    vi.resetModules();
    const { PATCH } = await import("@/app/api/admin/feedback/[ticketId]/route");

    const response = await PATCH(
      new Request("http://localhost/api/admin/feedback/feedback-1", {
        method: "PATCH",
        body: JSON.stringify({ status: "replied" }),
      }),
      { params: Promise.resolve({ ticketId: "feedback-1" }) },
    );

    expect(response.status).toBe(401);
  });

  it("lets admins update status and reply", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");
    const inserts: unknown[] = [];
    vi.doMock("@/lib/admin/admin-session", () => ({
      getAdminDeviceFingerprint: vi.fn(() => "test-device"),
      validateAdminSessionToken: vi.fn(async () => ({ adminUserId: "owner", role: "owner" })),
    }));
    vi.doMock("@/lib/db/connection", () => ({
      getDb: () => ({
        update: vi.fn(() => ({
          set: vi.fn(() => ({
            where: vi.fn(() => ({
              returning: vi.fn(async () => [
                {
                  id: "feedback-1",
                  ticketNumber: "FB-20260710-0012",
                  type: "bug",
                  title: "Page issue",
                  content: "Button does not respond.",
                  contact: null,
                  relatedPage: "/invite",
                  status: "replied",
                  priority: "high",
                  internalNote: "Seen on invite page",
                  createdAt: new Date("2026-07-10T08:00:00.000Z"),
                  updatedAt: new Date("2026-07-10T09:00:00.000Z"),
                  resolvedAt: null,
                },
              ]),
            })),
          })),
        })),
        insert: vi.fn(() => ({
          values: vi.fn((payload) => {
            inserts.push(payload);
            return { returning: vi.fn(async () => []) };
          }),
        })),
      }),
    }));
    const { PATCH } = await import("@/app/api/admin/feedback/[ticketId]/route");

    const response = await PATCH(
      new Request("http://localhost/api/admin/feedback/feedback-1", {
        method: "PATCH",
        headers: { cookie: "careerdeck_admin_session=fake" },
        body: JSON.stringify({
          status: "replied",
          priority: "high",
          reply: "We received this.",
          internalNote: "Seen on invite page",
        }),
      }),
      { params: Promise.resolve({ ticketId: "feedback-1" }) },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ticket.status).toBe("replied");
    expect(JSON.stringify(inserts)).toContain("We received this.");

    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/admin/admin-session");
    vi.doUnmock("@/lib/db/connection");
  });
});
