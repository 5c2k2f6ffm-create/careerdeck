import {
  createInviteCode,
  hashInviteCode,
  safeInviteCodePreview,
} from "@/lib/invite-codes/invite-code-security";

export type InviteCodeStatus = "unused" | "active" | "exhausted" | "disabled" | "expired";

export type InviteCodeAdminRecord = {
  id?: string;
  codeHash: string;
  codePreview: string;
  status: InviteCodeStatus;
  totalUses: number;
  usedUses: number;
  maxUsers: number;
  usedUsers: number;
  assignedName: string | null;
  note: string | null;
  expiresAt: string | null;
  activatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
};

export type InviteCodeAdminRow = Omit<InviteCodeAdminRecord, "codeHash"> & {
  id: string;
  remainingUses: number;
  remainingUsers: number;
};

type CreateInviteCodeBatchInput = {
  count: number;
  hashSecret: string;
  createdBy: string;
  totalUses?: number;
  maxUsers?: number;
  assignedName?: string | null;
  note?: string | null;
  expiresAt?: string | null;
};

export function createInviteCodeBatch(input: CreateInviteCodeBatchInput) {
  const now = new Date().toISOString();

  return Array.from({ length: input.count }, () => {
    const plainCode = createInviteCode();
    const record: InviteCodeAdminRecord = {
      codeHash: hashInviteCode(plainCode, input.hashSecret),
      codePreview: safeInviteCodePreview(plainCode),
      status: "unused",
      totalUses: input.totalUses ?? 3,
      usedUses: 0,
      maxUsers: input.maxUsers ?? 50,
      usedUsers: 0,
      assignedName: input.assignedName ?? null,
      note: input.note ?? null,
      expiresAt: input.expiresAt ?? null,
      activatedAt: null,
      createdAt: now,
      updatedAt: now,
      createdBy: input.createdBy,
    };

    return {
      plainCode,
      record,
    };
  });
}

export function toAdminInviteCodeRow(record: Omit<InviteCodeAdminRecord, "codeHash">) {
  return {
    ...record,
    id: record.id ?? "pending",
    remainingUses: Math.max(record.totalUses - record.usedUses, 0),
    remainingUsers: Math.max(record.maxUsers - record.usedUsers, 0),
  } satisfies InviteCodeAdminRow;
}

export function summarizeInviteCodes(
  records: Array<Pick<InviteCodeAdminRecord, "status" | "usedUses" | "totalUses">>,
) {
  return records.reduce(
    (summary, record) => ({
      ...summary,
      total: summary.total + 1,
      unused: summary.unused + (record.status === "unused" ? 1 : 0),
      active: summary.active + (record.status === "active" ? 1 : 0),
      exhausted: summary.exhausted + (record.status === "exhausted" ? 1 : 0),
      disabled: summary.disabled + (record.status === "disabled" ? 1 : 0),
    }),
    {
      total: 0,
      unused: 0,
      active: 0,
      exhausted: 0,
      disabled: 0,
    },
  );
}
