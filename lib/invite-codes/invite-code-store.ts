import { inviteCodeEvents, inviteCodes } from "@/lib/db/schema";
import type {
  InviteCodeAdminRecord,
  InviteCodeStatus,
} from "@/lib/invite-codes/invite-code-admin";
import { summarizeInviteCodes, toAdminInviteCodeRow } from "@/lib/invite-codes/invite-code-admin";

type PersistedInviteCode = {
  id: string;
  codeHash: string;
  encryptedCode: string | null;
  status: InviteCodeStatus;
  totalUses: number;
  usedUses: number;
  maxUsers: number;
  usedUsers: number;
  assignedName: string | null;
  note: string | null;
  expiresAt: Date | null;
  activatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string | null;
  userId: string | null;
};

type InviteCodeBatchItem = {
  plainCode: string;
  record: InviteCodeAdminRecord;
};

type InviteCodeReadDb = {
  select: () => {
    from: (...args: unknown[]) => unknown;
  };
};

type InviteCodeWriteDb = {
  insert: (...args: unknown[]) => {
    values: (...args: unknown[]) => {
      returning?: () => unknown;
    };
  };
};

export type InviteCodeStoreDb = InviteCodeReadDb & InviteCodeWriteDb;

function toIso(value: Date | string | null) {
  if (value === null) {
    return null;
  }

  return value instanceof Date ? value.toISOString() : value;
}

function toStoredDate(value: string | null) {
  return value ? new Date(value) : null;
}

function toUuidOrNull(value: string | null) {
  if (!value) {
    return null;
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
    ? value
    : null;
}

export async function listInviteCodeRows(db: InviteCodeReadDb) {
  const records = (await db.select().from(inviteCodes)) as PersistedInviteCode[];

  return records.map((record) =>
    toAdminInviteCodeRow({
      id: record.id,
      codePreview: "CD-****",
      status: record.status,
      totalUses: record.totalUses,
      usedUses: record.usedUses,
      maxUsers: record.maxUsers,
      usedUsers: record.usedUsers,
      assignedName: record.assignedName,
      note: record.note,
      expiresAt: toIso(record.expiresAt),
      activatedAt: toIso(record.activatedAt),
      createdAt: toIso(record.createdAt) ?? new Date().toISOString(),
      updatedAt: toIso(record.updatedAt) ?? new Date().toISOString(),
      createdBy: record.createdBy ?? "unknown",
    }),
  );
}

export async function insertInviteCodeBatch(db: InviteCodeWriteDb, batch: InviteCodeBatchItem[]) {
  const inviteRows = batch.map((item) => ({
    codeHash: item.record.codeHash,
    encryptedCode: null,
    status: item.record.status,
    totalUses: item.record.totalUses,
    usedUses: item.record.usedUses,
    maxUsers: item.record.maxUsers,
    usedUsers: item.record.usedUsers,
    assignedName: item.record.assignedName,
    note: item.record.note,
    expiresAt: toStoredDate(item.record.expiresAt),
    activatedAt: toStoredDate(item.record.activatedAt),
    createdBy: toUuidOrNull(item.record.createdBy),
  }));

  const insertedRows = (await db
    .insert(inviteCodes)
    .values(inviteRows)
    .returning?.()) as Array<{ id: string }> | undefined;

  await db.insert(inviteCodeEvents).values(
    batch.map((item, index) => ({
      inviteCodeId: insertedRows?.[index]?.id ?? item.record.id,
      action: "bulk_generate",
      previousValue: null,
      newValue: {
        codePreview: item.record.codePreview,
        status: item.record.status,
        totalUses: item.record.totalUses,
      },
      adminUserId: toUuidOrNull(item.record.createdBy),
    })),
  );
}

export async function getInviteCodeAdminState(db: InviteCodeStoreDb | null) {
  if (!db) {
    return {
      rows: [],
      summary: summarizeInviteCodes([]),
    };
  }

  const rows = await listInviteCodeRows(db);

  return {
    rows,
    summary: summarizeInviteCodes(rows),
  };
}
