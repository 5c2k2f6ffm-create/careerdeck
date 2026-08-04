import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { getAdminDeviceFingerprint, validateAdminSessionToken } from "@/lib/admin/admin-session";
import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import { inviteCodeEvents, inviteCodes } from "@/lib/db/schema";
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
  maxUsers: z.number().int().min(1).max(500).default(50),
  expiresAt: z.string().datetime().nullable().optional(),
});

const updateSchema = z.object({
  id: z.string().uuid(),
  action: z.literal("disable"),
});

function toInviteCodeStoreDb(db: ReturnType<typeof getDb>) {
  return db as InviteCodeStoreDb | null;
}

async function requireAdmin(request: Request) {
  const token = readCookie(request.headers.get("cookie"), adminCookieName);
  const session = await validateAdminSessionToken(
    token ?? undefined,
    process.env.CAREERDECK_SESSION_SECRET ?? "",
    new Date(),
    getAdminDeviceFingerprint(request.headers),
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
    maxUsers: parsed.data.maxUsers,
    assignedName: null,
    note: null,
    expiresAt: parsed.data.expiresAt ?? null,
    createdBy: session.adminUserId,
    hashSecret: process.env.CAREERDECK_INVITE_HASH_SECRET ?? "stage-2-preview-secret",
  });

  if (db) {
    try {
      await insertInviteCodeBatch(db, generatedBatch);
    } catch {
      return NextResponse.json(
        {
          error: "database_write_failed",
          message: "邀请码写入数据库失败，请检查数据库连接或表结构。",
        },
        { status: 503 },
      );
    }
  }

  const generated = generatedBatch.map((item) => ({
    plainCode: item.plainCode,
    codePreview: item.record.codePreview,
    totalUses: item.record.totalUses,
    maxUsers: item.record.maxUsers,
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

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (session.role !== "owner") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const db = getDb();
  if (!db) {
    return NextResponse.json({ error: "database_required", message: "请先配置 DATABASE_URL，才能停用邀请码。" }, { status: 503 });
  }

  const updatedRows = await db
    .update(inviteCodes)
    .set({ status: "disabled", updatedAt: new Date() })
    .where(eq(inviteCodes.id, parsed.data.id))
    .returning({ id: inviteCodes.id, status: inviteCodes.status });

  const updated = updatedRows[0];
  if (!updated) {
    return NextResponse.json({ error: "not_found", message: "未找到这个邀请码。" }, { status: 404 });
  }

  await db.insert(inviteCodeEvents).values({
    inviteCodeId: updated.id,
    action: "disable",
    previousValue: null,
    newValue: { status: "disabled" },
    adminUserId: session.adminUserId,
  });

  return NextResponse.json({ inviteCode: updated, message: "邀请码已停用。" });
}
