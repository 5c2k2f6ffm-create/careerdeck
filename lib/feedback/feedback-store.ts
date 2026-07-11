import { and, desc, eq, gte, lt, sql } from "drizzle-orm";

import { feedbackReplies, feedbackTicketCounters, feedbackTickets, students } from "@/lib/db/schema";
import {
  createFeedbackLookupToken,
  createTicketNumber,
  hashFeedbackLookupToken,
  sanitizeFeedbackText,
} from "@/lib/feedback/feedback-security";

export type FeedbackType =
  | "feature"
  | "usage"
  | "bug"
  | "ai_result"
  | "template"
  | "privacy"
  | "other";
export type FeedbackStatus = "pending" | "reviewing" | "replied" | "resolved" | "closed";
export type FeedbackPriority = "low" | "normal" | "high" | "urgent";

type StudentRecord = {
  id: string;
  anonymousId: string;
};

type FeedbackTicketRecord = {
  id: string;
  ticketNumber: string;
  userId?: string | null;
  inviteCodeId?: string | null;
  type: FeedbackType;
  title: string;
  content: string;
  contact: string | null;
  relatedPage: string | null;
  resumeId?: string | null;
  aiUsageRecordId?: string | null;
  status: FeedbackStatus;
  priority: FeedbackPriority;
  internalNote?: string | null;
  lookupTokenHash?: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  resolvedAt: Date | string | null;
};

type FeedbackReplyRecord = {
  id: string;
  feedbackId: string;
  authorType: "student" | "admin";
  authorId: string | null;
  content: string;
  isInternal: number;
  createdAt: Date | string;
  updatedAt: Date | string;
};

type FeedbackCounterRecord = {
  ticketDate: string;
  lastSequence: number;
};

export type FeedbackDb = {
  select: () => {
    from: (table: unknown) => {
      where?: (condition: unknown) => unknown;
      orderBy?: (...args: unknown[]) => Promise<unknown[]>;
    };
  };
  insert: (table: unknown) => {
    values: (payload: unknown) => unknown;
  };
  update: (table: unknown) => {
    set: (payload: unknown) => {
      where: (condition: unknown) => {
        returning: () => Promise<unknown[]>;
      };
    };
  };
};

type InsertResult = {
  onConflictDoNothing?: () => {
    returning: () => Promise<unknown[]>;
  };
  onConflictDoUpdate?: (config: unknown) => {
    returning: () => Promise<unknown[]>;
  };
  returning?: () => Promise<unknown[]>;
};

function toIso(value: Date | string | null | undefined) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value.toISOString() : value;
}

function toStudentTicket(record: FeedbackTicketRecord, replies: FeedbackReplyRecord[] = []) {
  return {
    id: record.id,
    ticketNumber: record.ticketNumber,
    type: record.type,
    title: record.title,
    content: record.content,
    contact: record.contact,
    relatedPage: record.relatedPage,
    status: record.status,
    priority: record.priority,
    createdAt: toIso(record.createdAt),
    updatedAt: toIso(record.updatedAt),
    resolvedAt: toIso(record.resolvedAt),
    replies: replies
      .filter((reply) => reply.isInternal !== 1)
      .map((reply) => ({
        id: reply.id,
        authorType: reply.authorType,
        content: reply.content,
        createdAt: toIso(reply.createdAt),
      })),
  };
}

function toAdminTicket(record: FeedbackTicketRecord) {
  return {
    id: record.id,
    ticketNumber: record.ticketNumber,
    type: record.type,
    title: record.title,
    content: record.content,
    contact: record.contact,
    relatedPage: record.relatedPage,
    resumeId: record.resumeId ?? null,
    aiUsageRecordId: record.aiUsageRecordId ?? null,
    status: record.status,
    priority: record.priority,
    internalNote: record.internalNote ?? null,
    createdAt: toIso(record.createdAt),
    updatedAt: toIso(record.updatedAt),
    resolvedAt: toIso(record.resolvedAt),
  };
}

export type StudentFeedbackTicketView = ReturnType<typeof toStudentTicket>;
export type AdminFeedbackTicketView = ReturnType<typeof toAdminTicket>;

async function callReturning(result: unknown) {
  return ((result as InsertResult).returning?.() ?? []) as Promise<unknown[]>;
}

async function callOnConflictReturning(result: unknown) {
  return ((result as InsertResult).onConflictDoNothing?.().returning() ?? []) as Promise<unknown[]>;
}

async function callCounterUpsertReturning(result: unknown) {
  return (
    (result as InsertResult)
      .onConflictDoUpdate?.({
        target: feedbackTicketCounters.ticketDate,
        set: {
          lastSequence: sql`${feedbackTicketCounters.lastSequence} + 1`,
          updatedAt: new Date(),
        },
      })
      .returning() ?? []
  ) as Promise<unknown[]>;
}

function ticketDateKey(now: Date) {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");

  return `${year}${month}${day}`;
}

async function findStudentByAnonymousId(db: FeedbackDb, anonymousId: string) {
  const query = db.select().from(students).where?.(eq(students.anonymousId, anonymousId)) as {
    limit?: (count: number) => Promise<unknown[]>;
  };
  const rows = query?.limit ? ((await query.limit(1)) as StudentRecord[]) : [];

  return rows[0] ?? null;
}

async function ensureStudent(db: FeedbackDb, anonymousId: string) {
  const existing = await findStudentByAnonymousId(db, anonymousId);

  if (existing) {
    return existing;
  }

  const inserted = (await callOnConflictReturning(
    db.insert(students).values({ anonymousId }),
  )) as StudentRecord[];

  return inserted[0] ?? (await findStudentByAnonymousId(db, anonymousId));
}

async function nextTicketSequence(db: FeedbackDb, now: Date) {
  const ticketDate = ticketDateKey(now);
  const counterRows = (await callCounterUpsertReturning(
    db.insert(feedbackTicketCounters).values({
      ticketDate,
      lastSequence: 1,
      updatedAt: new Date(),
    }),
  )) as FeedbackCounterRecord[];

  if (typeof counterRows[0]?.lastSequence === "number") {
    return counterRows[0].lastSequence;
  }

  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const query = db
    .select()
    .from(feedbackTickets)
    .where?.(and(gte(feedbackTickets.createdAt, start), lt(feedbackTickets.createdAt, end))) as
    | Promise<unknown[]>
    | { limit?: (count: number) => Promise<unknown[]> };
  const rows = query && "limit" in query && query.limit ? await query.limit(10000) : await query;

  return Array.isArray(rows) ? rows.length + 1 : 1;
}

export async function createFeedbackTicket(input: {
  db: FeedbackDb | null;
  anonymousId: string;
  lookupSecret: string;
  input: {
    type: FeedbackType;
    title: string;
    content: string;
    contact?: string | null;
    relatedPage?: string | null;
    resumeId?: string | null;
    aiUsageRecordId?: string | null;
  };
  now?: Date;
  sequence?: number;
}) {
  if (!input.db) {
    return {
      ok: false as const,
      status: 503,
      error: "database_required",
      message: "反馈需要数据库支持，请先配置 DATABASE_URL。",
    };
  }

  const title = sanitizeFeedbackText(input.input.title);
  const content = sanitizeFeedbackText(input.input.content);

  if (!title || !content) {
    return {
      ok: false as const,
      status: 400,
      error: "invalid_feedback",
      message: "标题和内容不能为空。",
    };
  }

  const student = await ensureStudent(input.db, input.anonymousId);
  const lookupToken = createFeedbackLookupToken();
  const now = input.now ?? new Date();
  const ticketNumber = createTicketNumber(now, input.sequence ?? (await nextTicketSequence(input.db, now)));
  const rows = (await callReturning(
    input.db.insert(feedbackTickets).values({
      ticketNumber,
      userId: student?.id ?? null,
      type: input.input.type,
      title,
      content,
      contact: sanitizeFeedbackText(input.input.contact ?? "") || null,
      relatedPage: sanitizeFeedbackText(input.input.relatedPage ?? "") || null,
      resumeId: sanitizeFeedbackText(input.input.resumeId ?? "") || null,
      aiUsageRecordId: sanitizeFeedbackText(input.input.aiUsageRecordId ?? "") || null,
      lookupTokenHash: hashFeedbackLookupToken(lookupToken, input.lookupSecret),
    }),
  )) as FeedbackTicketRecord[];
  const ticket = rows[0];

  return {
    ok: true as const,
    ticket: toStudentTicket(ticket),
    lookupToken,
  };
}

export async function getStudentFeedbackTicket(input: {
  db: FeedbackDb | null;
  ticketNumber: string;
  lookupToken: string;
  lookupSecret: string;
}) {
  if (!input.db) {
    return null;
  }

  const ticketQuery = input.db
    .select()
    .from(feedbackTickets)
    .where?.(
      and(
        eq(feedbackTickets.ticketNumber, input.ticketNumber),
        eq(
          feedbackTickets.lookupTokenHash,
          hashFeedbackLookupToken(input.lookupToken, input.lookupSecret),
        ),
      ),
    ) as { limit?: (count: number) => Promise<unknown[]> };
  const ticketRows = ticketQuery?.limit
    ? ((await ticketQuery.limit(1)) as FeedbackTicketRecord[])
    : [];
  const ticket = ticketRows[0];

  if (!ticket) {
    return null;
  }

  const repliesQuery = input.db
    .select()
    .from(feedbackReplies)
    .where?.(eq(feedbackReplies.feedbackId, ticket.id)) as Promise<unknown[]> | {
    limit?: (count: number) => Promise<unknown[]>;
  };
  const repliesResult = await repliesQuery;
  const replyRows = Array.isArray(repliesResult) ? (repliesResult as FeedbackReplyRecord[]) : [];

  return toStudentTicket(ticket, replyRows);
}

export async function listAdminFeedbackTickets(db: FeedbackDb | null) {
  if (!db) {
    return [];
  }

  const query = db.select().from(feedbackTickets);
  const rows = query.orderBy
    ? ((await query.orderBy(desc(feedbackTickets.createdAt))) as FeedbackTicketRecord[])
    : [];

  return rows.map(toAdminTicket);
}

export async function updateAdminFeedbackTicket(input: {
  db: FeedbackDb;
  ticketId: string;
  adminUserId: string;
  input: {
    status?: FeedbackStatus;
    priority?: FeedbackPriority;
    reply?: string | null;
    internalNote?: string | null;
  };
}) {
  const status = input.input.status;
  const payload = {
    ...(status ? { status, resolvedAt: status === "resolved" ? new Date() : null } : {}),
    ...(input.input.priority ? { priority: input.input.priority } : {}),
    ...(input.input.internalNote !== undefined
      ? { internalNote: sanitizeFeedbackText(input.input.internalNote ?? "") || null }
      : {}),
    updatedAt: new Date(),
  };

  const rows = (await input.db
    .update(feedbackTickets)
    .set(payload)
    .where(eq(feedbackTickets.id, input.ticketId))
    .returning()) as FeedbackTicketRecord[];

  const reply = sanitizeFeedbackText(input.input.reply ?? "");

  if (reply) {
    await callReturning(
      input.db.insert(feedbackReplies).values({
        feedbackId: input.ticketId,
        authorType: "admin",
        authorId: input.adminUserId,
        content: reply,
        isInternal: 0,
      }),
    );
  }

  return rows[0] ? toAdminTicket(rows[0]) : null;
}
