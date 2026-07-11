import { describe, expect, it, vi } from "vitest";

import { createTicketNumber, hashFeedbackLookupToken } from "@/lib/feedback/feedback-security";
import {
  createFeedbackTicket,
  getStudentFeedbackTicket,
  listAdminFeedbackTickets,
  updateAdminFeedbackTicket,
  type FeedbackDb,
} from "@/lib/feedback/feedback-store";

describe("feedback database store", () => {
  it("creates a ticket with sanitized fields and returns only student-safe data", async () => {
    const payloads: unknown[] = [];
    const db: FeedbackDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({
            limit: vi.fn(async () => [{ id: "student-1", anonymousId: "stu_abc" }]),
          })),
        })),
      })),
      insert: vi.fn(() => ({
        values: vi.fn((payload) => {
          payloads.push(payload);
          return {
            onConflictDoNothing: vi.fn(() => ({
              returning: vi.fn(async () => [{ id: "student-1", anonymousId: "stu_abc" }]),
            })),
            returning: vi.fn(async () => [
              {
                id: "feedback-1",
                ticketNumber: "FB-20260710-0012",
                type: "bug",
                title: "Page issue",
                content: "Button does not respond.",
                contact: "student@example.com",
                relatedPage: "/invite",
                status: "pending",
                priority: "normal",
                createdAt: new Date("2026-07-10T08:00:00.000Z"),
                updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                resolvedAt: null,
              },
            ]),
          };
        }),
      })),
      update: vi.fn(() => ({
        set: vi.fn(() => ({
          where: vi.fn(() => ({
            returning: vi.fn(async () => []),
          })),
        })),
      })),
    };

    const result = await createFeedbackTicket({
      db,
      anonymousId: "stu_abc",
      lookupSecret: "secret",
      input: {
        type: "bug",
        title: " Page issue ",
        content: " Button does not respond. ",
        contact: "student@example.com",
        relatedPage: "/invite",
      },
      now: new Date("2026-07-10T08:00:00.000Z"),
      sequence: 12,
    });

    expect(result.ok).toBe(true);
    expect(JSON.stringify(result)).toContain("FB-20260710-0012");
    expect(JSON.stringify(result)).toContain("lookupToken");
    expect(JSON.stringify(result)).not.toContain("lookupTokenHash");
    expect(JSON.stringify(payloads)).toContain("sha256:");
    expect(JSON.stringify(payloads)).not.toContain('"lookupToken":');
    expect(JSON.stringify(payloads)).not.toContain(result.lookupToken);
  });

  it("uses a database-backed daily counter for generated ticket numbers", async () => {
    const payloads: unknown[] = [];
    const db: FeedbackDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({
            limit: vi.fn(async () => [{ id: "student-1", anonymousId: "stu_abc" }]),
          })),
        })),
      })),
      insert: vi
        .fn()
        .mockReturnValueOnce({
          values: vi.fn(() => ({
            onConflictDoUpdate: vi.fn(() => ({
              returning: vi.fn(async () => [{ ticketDate: "20260710", lastSequence: 13 }]),
            })),
          })),
        })
        .mockReturnValueOnce({
          values: vi.fn((payload) => {
            payloads.push(payload);
            const ticketNumber =
              typeof payload === "object" && payload && "ticketNumber" in payload
                ? String(payload.ticketNumber)
                : createTicketNumber(new Date("2026-07-10T08:00:00.000Z"), 13);

            return {
              returning: vi.fn(async () => [
                {
                  id: "feedback-1",
                  ticketNumber,
                  type: "bug",
                  title: "Page issue",
                  content: "Button does not respond.",
                  contact: null,
                  relatedPage: "/invite",
                  status: "pending",
                  priority: "normal",
                  createdAt: new Date("2026-07-10T08:00:00.000Z"),
                  updatedAt: new Date("2026-07-10T08:00:00.000Z"),
                  resolvedAt: null,
                },
              ]),
            };
          }),
        }),
      update: vi.fn(() => ({
        set: vi.fn(() => ({
          where: vi.fn(() => ({
            returning: vi.fn(async () => []),
          })),
        })),
      })),
    };

    const result = await createFeedbackTicket({
      db,
      anonymousId: "stu_abc",
      lookupSecret: "secret",
      input: {
        type: "bug",
        title: "Page issue",
        content: "Button does not respond.",
      },
      now: new Date("2026-07-10T08:00:00.000Z"),
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error(result.error);
    }
    expect(result.ticket.ticketNumber).toBe("FB-20260710-0013");
    expect(JSON.stringify(payloads)).toContain("FB-20260710-0013");
  });

  it("does not expose internal notes or internal replies to students", async () => {
    const db: FeedbackDb = {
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
                  content: "Button does not respond.",
                  contact: null,
                  relatedPage: "/invite",
                  status: "replied",
                  priority: "normal",
                  internalNote: "owner-only",
                  lookupTokenHash: hashFeedbackLookupToken("lookup-token", "secret"),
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
                id: "reply-public",
                feedbackId: "feedback-1",
                authorType: "admin",
                authorId: "owner",
                content: "Public reply",
                isInternal: 0,
                createdAt: new Date("2026-07-10T09:00:00.000Z"),
                updatedAt: new Date("2026-07-10T09:00:00.000Z"),
              },
              {
                id: "reply-internal",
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
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          returning: vi.fn(async () => []),
        })),
      })),
      update: vi.fn(() => ({
        set: vi.fn(() => ({
          where: vi.fn(() => ({
            returning: vi.fn(async () => []),
          })),
        })),
      })),
    };

    const result = await getStudentFeedbackTicket({
      db,
      ticketNumber: "FB-20260710-0012",
      lookupToken: "lookup-token",
      lookupSecret: "secret",
    });

    expect(JSON.stringify(result)).toContain("Public reply");
    expect(JSON.stringify(result)).not.toContain("owner-only");
    expect(JSON.stringify(result)).not.toContain("Internal only");
    expect(JSON.stringify(result)).not.toContain("sha256:");
  });

  it("lets admins list, update, and reply without changing original content", async () => {
    const updates: unknown[] = [];
    const inserts: unknown[] = [];
    const db: FeedbackDb = {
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
              internalNote: null,
              createdAt: new Date("2026-07-10T08:00:00.000Z"),
              updatedAt: new Date("2026-07-10T08:00:00.000Z"),
              resolvedAt: null,
            },
          ]),
        })),
      })),
      update: vi.fn(() => ({
        set: vi.fn((payload) => {
          updates.push(payload);
          return {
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
          };
        }),
      })),
      insert: vi.fn(() => ({
        values: vi.fn((payload) => {
          inserts.push(payload);
          return {
            returning: vi.fn(async () => []),
          };
        }),
      })),
    };

    const tickets = await listAdminFeedbackTickets(db);
    const updated = await updateAdminFeedbackTicket({
      db,
      ticketId: "feedback-1",
      adminUserId: "owner",
      input: {
        status: "replied",
        priority: "high",
        reply: "We received this and will handle it soon.",
        internalNote: "Seen on invite page",
      },
    });

    expect(tickets[0].ticketNumber).toBe("FB-20260710-0012");
    expect(updated?.status).toBe("replied");
    expect(JSON.stringify(updates)).toContain("replied");
    expect(JSON.stringify(updates)).toContain("high");
    expect(JSON.stringify(updates)).toContain("Seen on invite page");
    expect(JSON.stringify(updates)).not.toContain("Button does not respond.");
    expect(JSON.stringify(inserts)).toContain("We received this and will handle it soon.");
  });
});
