import { NextResponse } from "next/server";
import { z } from "zod";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { validateAdminSessionToken } from "@/lib/admin/admin-session";
import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import { readCookie } from "@/lib/http/cookies";
import { createInviteCodeBatch } from "@/lib/invite-codes/invite-code-admin";
import {
  type InviteCodeStoreDb,
  getInviteCodeAdminState,
  insertInviteCodeBatch,
} from "@/lib/invite-codes/invite-code-store";

const generateSchema = z.object({
  count: z.number().int().min(1).max(50).default(1),
  totalUses: z.number().int().min(1).max(20).default(3),
  assignedName: z.string().max(120).optional(),
  note: z.string().max(500).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

function toInviteCodeStoreDb(db: ReturnType<typeof getDb>) {
  return db as InviteCodeStoreDb | null;
}

async function requireAdmin(request: Request) {
  const token = readCookie(request.headers.get("cookie"), adminCookieName);
  const session = await validateAdminSessionToken(
    token ?? undefined,
    process.env.CAREERDECK_SESSION_SECRET ?? "",
  );

  return session;
}

export async function GET(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = toInviteCodeStoreDb(getDb());
  const state = await getInviteCodeAdminState(db);

  return NextResponse.json({
    database: getDatabaseStatus(),
    summary: state.summary,
    inviteCodes: state.rows,
  });
}

export async function POST(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (session.role !== "owner") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = generateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const db = toInviteCodeStoreDb(getDb());
  const generatedBatch = createInviteCodeBatch({
    count: parsed.data.count,
    totalUses: parsed.data.totalUses,
    assignedName: parsed.data.assignedName ?? null,
    note: parsed.data.note ?? null,
    expiresAt: parsed.data.expiresAt ?? null,
    createdBy: session.adminUserId,
    hashSecret: process.env.CAREERDECK_INVITE_HASH_SECRET ?? "stage-2-preview-secret",
  });

  if (db) {
    await insertInviteCodeBatch(db, generatedBatch);
  }

  const generated = generatedBatch.map((item) => ({
    plainCode: item.plainCode,
    codePreview: item.record.codePreview,
    totalUses: item.record.totalUses,
    status: item.record.status,
  }));

  return NextResponse.json(
    {
      database: getDatabaseStatus(),
      generated,
      persisted: Boolean(db),
      message: db
        ? "邀请码已写入数据库。"
        : "DATABASE_URL 未配置，当前仅生成本次响应可见的邀请码预览。",
    },
    { status: db ? 201 : 202 },
  );
}
