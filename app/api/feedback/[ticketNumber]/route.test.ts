import { describe, expect, it, vi } from "vitest";

import { hashFeedbackLookupToken } from "@/lib/feedback/feedback-security";

describe("GET /api/feedback/[ticketNumber]", () => {
  it("requires the lookup token before showing a ticket", async () => {
    vi.resetModules();
    const { GET } = await import("@/app/api/feedback/[ticketNumber]/route");

    const response = await GET(new Request("http://localhost/api/feedback/FB-20260710-0012"), {
      params: Promise.resolve({ ticketNumber: "FB-20260710-0012" }),
    });

    expect(response.status).toBe(400);
  });

  it("returns only public ticket details and replies", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_FEEDBACK_LOOKUP_SECRET", "lookup-secret");
    const lookupToken = "TESTTOKEN123";
    vi.doMock("@/lib/db/connection", () => ({
      getDb: () => ({
        select: vi
          .fn()
          .mockReturnValueOnce({
            from: vi.fn(() => ({
              where: vi.fn(() => ({
                limit: vi.fn(async () => [
                  {
                    id: "feedback-1",
                    ticketNumber: "FB-20260710-0012",
                    type: "bug",
                    title: "Page issue",
                    content: "The button does not respond.",
                    contact: null,
                    relatedPage: "/invite",
                    status: "replied",
                    priority: "normal",
                    internalNote: "private note",
                    lookupTokenHash: hashFeedbackLookupToken(lookupToken, "lookup-secret"),
                    createdAt: new Date("2026-07-10T08:00:00.000Z"),
                    updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                    resolvedAt: null,
                  },
                ]),
              })),
            })),
          })
          .mockReturnValueOnce({
            from: vi.fn(() => ({
              where: vi.fn(async () => [
                {
                  id: "reply-1",
                  feedbackId: "feedback-1",
                  authorType: "admin",
                  authorId: "owner",
                  content: "Public reply",
                  isInternal: 0,
                  createdAt: new Date("2026-07-10T09:00:00.000Z"),
                  updatedAt: new Date("2026-07-10T09:00:00.000Z"),
                },
                {
                  id: "reply-2",
                  feedbackId: "feedback-1",
                  authorType: "admin",
                  authorId: "owner",
                  content: "Internal only",
                  isInternal: 1,
                  createdAt: new Date("2026-07-10T09:00:00.000Z"),
                  updatedAt: new Date("2026-07-10T09:00:00.000Z"),
                },
              ]),
            })),
          }),
      }),
    }));
    const { GET: mockedGet } = await import("@/app/api/feedback/[ticketNumber]/route");

    const response = await mockedGet(
      new Request(`http://localhost/api/feedback/FB-20260710-0012?lookupToken=${lookupToken}`),
      {
        params: Promise.resolve({ ticketNumber: "FB-20260710-0012" }),
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ticket.ticketNumber).toBe("FB-20260710-0012");
    expect(JSON.stringify(body)).toContain("Public reply");
    expect(JSON.stringify(body)).not.toContain("private note");
    expect(JSON.stringify(body)).not.toContain("Internal only");
    expect(JSON.stringify(body)).not.toContain("sha256:");

    vi.resetModules();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
  });
});
