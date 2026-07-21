import type { InviteCodeStatus } from "@/lib/invite-codes/invite-code-admin";

type StudentInviteRecord = {
  id: string;
  status: InviteCodeStatus;
  totalUses: number;
  usedUses: number;
  maxUsers?: number;
  usedUsers?: number;
  userId: string | null;
  assignedName: string | null;
  expiresAt: Date | string | null;
  activatedAt: Date | string | null;
};

type ActivationResult =
  | { ok: true; action: "activate" | "reuse" }
  | {
      ok: false;
      error: "invalid" | "expired" | "disabled" | "already_used" | "exhausted";
      message: string;
    };

function toDate(value: Date | string | null) {
  if (!value) {
    return null;
  }

  return value instanceof Date ? value : new Date(value);
}

function toIso(value: Date | string | null) {
  return toDate(value)?.toISOString() ?? null;
}

function remainingUses(record: Pick<StudentInviteRecord, "totalUses" | "usedUses">) {
  return Math.max(record.totalUses - record.usedUses, 0);
}

export function getEffectiveInviteStatus(record: StudentInviteRecord, now = new Date()) {
  const expiresAt = toDate(record.expiresAt);

  if (record.status === "disabled") {
    return "disabled";
  }

  if (expiresAt && expiresAt <= now) {
    return "expired";
  }

  if (
    remainingUses(record) <= 0 ||
    record.status === "exhausted" ||
    (record.maxUsers !== undefined && (record.usedUsers ?? 0) >= record.maxUsers)
  ) {
    return "exhausted";
  }

  return record.status;
}

export function getStudentInviteStatus(record: StudentInviteRecord, now = new Date()) {
  const status = getEffectiveInviteStatus(record, now);

  return {
    status,
    totalUses: record.totalUses,
    usedUses: record.usedUses,
    remainingUses: status === "active" || status === "unused" ? remainingUses(record) : 0,
    assignedName: record.assignedName,
    activatedAt: toIso(record.activatedAt),
  };
}

export function resolveInviteActivation(
  record: StudentInviteRecord | null,
  studentId: string,
  now = new Date(),
): ActivationResult {
  if (!record) {
    return {
      ok: false,
      error: "invalid",
      message: "邀请码无效，请检查后重试",
    };
  }

  const status = getEffectiveInviteStatus(record, now);

  if (status === "expired") {
    return {
      ok: false,
      error: "expired",
      message: "邀请码已过期",
    };
  }

  if (status === "disabled") {
    return {
      ok: false,
      error: "disabled",
      message: "该邀请码暂不可使用",
    };
  }

  if (status === "exhausted") {
    return {
      ok: false,
      error: "exhausted",
      message: "该邀请码已超过使用数量，请联系管理员",
    };
  }

  if (record.userId && record.userId !== studentId) {
    return {
      ok: false,
      error: "already_used",
      message: "该邀请码已被使用",
    };
  }

  if (record.userId === studentId) {
    return {
      ok: true,
      action: "reuse",
    };
  }

  return {
    ok: true,
    action: "activate",
  };
}
