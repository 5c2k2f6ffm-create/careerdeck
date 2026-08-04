import { describe, expect, it, vi } from "vitest";

describe("GET /api/admin/feedback", () => {
  it("rejects anonymous requests", async () => {
    vi.resetModules();
    const { GET } = await import("@/app/api/admin/feedback/route");

    const response = await GET(new Request("http://localhost/api/admin/feedback"));

    expect(response.status).toBe(401);
  });

  it("returns admin-visible feedback rows for authenticated admins", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");
    vi.doMock("@/lib/admin/admin-session", () => ({
      getAdminDeviceFingerprint: vi.fn(() => "test-device"),
      validateAdminSessionToken: vi.fn(async () => ({ adminUserId: "owner", role: "owner" })),
    }));
    vi.doMock("@/lib/db/connection", () => ({
      getDatabaseStatus: () => ({ configured: true, message: "DATABASE_URL is configured." }),
      getDb: () => ({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            orderBy: vi.fn(async () => [
              {
                id: "feedback-1",
                ticketNumber: "FB-20260710-0012",
                type: "bug",
                title: "Page issue",
                content: "Button does not respond.",
                contact: null,
                relatedPage: "/invite",
                status: "pending",
                priority: "normal",
                internalNote: "Seen on invite page",
                createdAt: new Date("2026-07-10T08:00:00.000Z"),
                updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                resolvedAt: null,
              },
            ]),
          })),
        })),
      }),
    }));
    const { GET } = await import("@/app/api/admin/feedback/route");

    const response = await GET(
      new Request("http://localhost/api/admin/feedback", {
        headers: { cookie: "careerdeck_admin_session=fake" },
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.tickets[0].ticketNumber).toBe("FB-20260710-0012");
    expect(body.tickets[0].internalNote).toBe("Seen on invite page");

    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/admin/admin-session");
    vi.doUnmock("@/lib/db/connection");
  });

  it("filters admin feedback rows and exports CSV", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");
    vi.doMock("@/lib/admin/admin-session", () => ({
      getAdminDeviceFingerprint: vi.fn(() => "test-device"),
      validateAdminSessionToken: vi.fn(async () => ({ adminUserId: "owner", role: "owner" })),
    }));
    vi.doMock("@/lib/db/connection", () => ({
      getDatabaseStatus: () => ({ configured: true, message: "DATABASE_URL is configured." }),
      getDb: () => ({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            orderBy: vi.fn(async () => [
              {
                id: "feedback-1",
                ticketNumber: "FB-20260710-0012",
                type: "bug",
                title: "Page issue",
                content: "Button does not respond.",
                contact: null,
                relatedPage: "/invite",
                status: "pending",
                priority: "normal",
                internalNote: "Seen on invite page",
                createdAt: new Date("2026-07-10T08:00:00.000Z"),
                updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                resolvedAt: null,
              },
              {
                id: "feedback-2",
                ticketNumber: "FB-20260710-0013",
                type: "template",
                title: "Template suggestion",
                content: "Please add a research resume template.",
                contact: "student@example.com",
                relatedPage: "/templates",
                status: "resolved",
                priority: "low",
                internalNote: null,
                createdAt: new Date("2026-07-10T09:00:00.000Z"),
                updatedAt: new Date("2026-07-10T09:00:00.000Z"),
                resolvedAt: new Date("2026-07-10T10:00:00.000Z"),
              },
            ]),
          })),
        })),
      }),
    }));
    const { GET } = await import("@/app/api/admin/feedback/route");

    const jsonResponse = await GET(
      new Request("http://localhost/api/admin/feedback?status=resolved&q=research", {
        headers: { cookie: "careerdeck_admin_session=fake" },
      }),
    );
    const jsonBody = await jsonResponse.json();
    expect(jsonBody.tickets).toHaveLength(1);
    expect(jsonBody.tickets[0].ticketNumber).toBe("FB-20260710-0013");

    const csvResponse = await GET(
      new Request("http://localhost/api/admin/feedback?format=csv&type=template", {
        headers: { cookie: "careerdeck_admin_session=fake" },
      }),
    );
    const csvText = await csvResponse.text();
    expect(csvResponse.headers.get("content-type")).toContain("text/csv");
    expect(csvText).toContain("ticketNumber,type,status,priority,title,contact,relatedPage,createdAt");
    expect(csvText).toContain("FB-20260710-0013");
    expect(csvText).not.toContain("lookupTokenHash");

    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/admin/admin-session");
    vi.doUnmock("@/lib/db/connection");
  });
});
