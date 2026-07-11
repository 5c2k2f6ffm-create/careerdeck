import { describe, expect, it, vi } from "vitest";

import { studentCookieName } from "@/lib/users/student-identity";

describe("POST /api/feedback", () => {
  it("requires title and content before creating feedback", async () => {
    vi.resetModules();
    const { POST } = await import("@/app/api/feedback/route");

    const response = await POST(
      new Request("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({ type: "bug", title: "", content: "" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("invalid_request");
  });

  it("rejects unsupported screenshot metadata before creating feedback", async () => {
    vi.resetModules();
    const { POST } = await import("@/app/api/feedback/route");

    const response = await POST(
      new Request("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          type: "bug",
          title: "Page issue",
          content: "The button does not respond.",
          screenshot: {
            fileName: "issue.pdf",
            fileType: "application/pdf",
            fileSize: 20_000,
          },
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("unsupported_file_type");
  });

  it("returns a student-safe ticket number and lookup token", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_FEEDBACK_LOOKUP_SECRET", "lookup-secret");
    vi.doMock("@/lib/db/connection", () => ({
      getDb: () => ({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({
              limit: vi.fn(async () => [{ id: "student-1", anonymousId: "stu_test" }]),
            })),
          })),
        })),
        insert: vi.fn(() => ({
          values: vi.fn(() => ({
            returning: vi.fn(async () => [
              {
                id: "feedback-1",
                ticketNumber: "FB-20260710-0012",
                type: "bug",
                title: "Page issue",
                content: "The button does not respond.",
                contact: null,
                relatedPage: "/invite",
                status: "pending",
                priority: "normal",
                createdAt: new Date("2026-07-10T08:00:00.000Z"),
                updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                resolvedAt: null,
              },
            ]),
          })),
        })),
      }),
      getDatabaseStatus: () => ({ configured: true, message: "DATABASE_URL is configured." }),
    }));
    const { POST: mockedPost } = await import("@/app/api/feedback/route");

    const response = await mockedPost(
      new Request("http://localhost/api/feedback", {
        method: "POST",
        body: JSON.stringify({
          type: "bug",
          title: "Page issue",
          content: "The button does not respond.",
          relatedPage: "/invite",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.ticket.ticketNumber).toBe("FB-20260710-0012");
    expect(body.lookupToken).toMatch(/^[A-Z0-9]{12}$/);
    expect(response.headers.get("set-cookie")).toContain(studentCookieName);
    expect(JSON.stringify(body)).not.toContain("lookupTokenHash");
    expect(JSON.stringify(body)).not.toContain("internalNote");

    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
  });

  it("rate limits short bursts from the same student identity", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_FEEDBACK_LOOKUP_SECRET", "lookup-secret");
    vi.doMock("@/lib/db/connection", () => ({
      getDb: () => ({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({
              limit: vi.fn(async () => [
                { id: "student-1", anonymousId: "stu_11111111111111111111111111111111" },
              ]),
            })),
          })),
        })),
        insert: vi.fn(() => ({
          values: vi.fn(() => ({
            returning: vi.fn(async () => [
              {
                id: "feedback-1",
                ticketNumber: "FB-20260710-0012",
                type: "bug",
                title: "Page issue",
                content: "The button does not respond.",
                contact: null,
                relatedPage: "/invite",
                status: "pending",
                priority: "normal",
                createdAt: new Date("2026-07-10T08:00:00.000Z"),
                updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                resolvedAt: null,
              },
            ]),
          })),
        })),
      }),
      getDatabaseStatus: () => ({ configured: true, message: "DATABASE_URL is configured." }),
    }));
    const { POST: mockedPost } = await import("@/app/api/feedback/route");

    const requestBody = JSON.stringify({
      type: "bug",
      title: "Page issue",
      content: "The button does not respond.",
      relatedPage: "/invite",
    });
    let response = new Response();

    for (let attempt = 0; attempt < 6; attempt += 1) {
      response = await mockedPost(
        new Request("http://localhost/api/feedback", {
          method: "POST",
          headers: { cookie: "careerdeck_student_id=stu_11111111111111111111111111111111" },
          body: requestBody,
        }),
      );
    }

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBeTruthy();

    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
  });
});
