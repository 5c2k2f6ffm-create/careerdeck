import { and, eq, gt, sql } from "drizzle-orm";

import { inviteCodeStudents, inviteCodes, students } from "@/lib/db/schema";
import {
  getStudentInviteStatus,
  resolveInviteActivation,
} from "@/lib/invite-codes/invite-code-activation";
import { hashInviteCode } from "@/lib/invite-codes/invite-code-security";

type InviteCodeApiRecord = {
  id: string;
  status: "unused" | "active" | "exhausted" | "disabled" | "expired";
  totalUses: number;
  usedUses: number;
  maxUsers: number;
  usedUsers: number;
  userId: string | null;
  assignedName: string | null;
  expiresAt: Date | string | null;
  activatedAt: Date | string | null;
};

type StudentRecord = {
  id: string;
  anonymousId: string;
};

type InviteCodeStudentRecord = {
  id: string;
  inviteCodeId: string;
  studentId: string;
  usedUses: number;
  activatedAt: Date | string;
};

type InviteCodeApiDb = {
  select: () => {
    from: (table: unknown) => {
      where: (condition: unknown) => {
        limit: (count: number) => Promise<unknown[]>;
      };
    };
  };
  insert: (table: unknown) => {
    values: (payload: unknown) => {
      onConflictDoNothing: () => {
        returning: () => Promise<unknown[]>;
      };
    };
  };
  update: (table: unknown) => {
    set: (payload: unknown) => {
      where: (condition: unknown) => {
        returning: () => Promise<unknown[]>;
      };
    };
  };
};

export type InviteActivationDb = InviteCodeApiDb & {
  transaction?: <T>(callback: (tx: InviteCodeApiDb) => Promise<T>) => Promise<T>;
};

async function findStudentByAnonymousId(db: InviteCodeApiDb, anonymousId: string) {
  const rows = (await db
    .select()
    .from(students)
    .where(eq(students.anonymousId, anonymousId))
    .limit(1)) as StudentRecord[];

  return rows[0] ?? null;
}

async function ensureStudent(db: InviteCodeApiDb, anonymousId: string) {
  const existing = await findStudentByAnonymousId(db, anonymousId);

  if (existing) {
    return existing;
  }

  const inserted = (await db
    .insert(students)
    .values({ anonymousId })
    .onConflictDoNothing()
    .returning()) as StudentRecord[];

  return inserted[0] ?? (await findStudentByAnonymousId(db, anonymousId));
}

async function findInviteByHash(db: InviteCodeApiDb, codeHash: string) {
  const rows = (await db
    .select()
    .from(inviteCodes)
    .where(eq(inviteCodes.codeHash, codeHash))
    .limit(1)) as InviteCodeApiRecord[];

  return rows[0] ?? null;
}

async function findInviteByStudent(db: InviteCodeApiDb, studentId: string) {
  const assignments = (await db
    .select()
    .from(inviteCodeStudents)
    .where(eq(inviteCodeStudents.studentId, studentId))
    .limit(1)) as InviteCodeStudentRecord[];
  const assignment = assignments[0];
  if (!assignment) return null;

  const rows = (await db
    .select()
    .from(inviteCodes)
    .where(eq(inviteCodes.id, assignment.inviteCodeId))
    .limit(1)) as InviteCodeApiRecord[];

  return rows[0] ? { ...rows[0], usedUses: assignment.usedUses } : null;
}

async function findAssignment(db: InviteCodeApiDb, inviteCodeId: string, studentId: string) {
  const rows = (await db
    .select()
    .from(inviteCodeStudents)
    .where(and(eq(inviteCodeStudents.inviteCodeId, inviteCodeId), eq(inviteCodeStudents.studentId, studentId)))
    .limit(1)) as InviteCodeStudentRecord[];
  return rows[0] ?? null;
}

export async function getStudentInviteState(input: {
  db: InviteActivationDb | null;
  anonymousId: string;
}) {
  if (!input.db) {
    return {
      databaseRequired: true,
      invite: null,
    };
  }

  const student = await findStudentByAnonymousId(input.db, input.anonymousId);

  if (!student) {
    return {
      databaseRequired: false,
      invite: null,
    };
  }

  const invite = await findInviteByStudent(input.db, student.id);

  return {
    databaseRequired: false,
    invite: invite ? getStudentInviteStatus(invite) : null,
  };
}

export async function activateInviteCode(input: {
  db: InviteActivationDb | null;
  anonymousId: string;
  code: string;
  hashSecret: string;
  now?: Date;
}) {
  if (!input.db) {
    return {
      ok: false as const,
      status: 503,
      error: "database_required",
      message: "邀请码需要数据库支持，请先配置 DATABASE_URL",
    };
  }

  const execute = async (db: InviteCodeApiDb) => {
    const student = await ensureStudent(db, input.anonymousId);

    if (!student) {
      return {
        ok: false as const,
        status: 500,
        error: "student_identity_failed",
        message: "学生身份创建失败，请稍后重试",
      };
    }

    const codeHash = hashInviteCode(input.code, input.hashSecret);
    const invite = await findInviteByHash(db, codeHash);
    const existingAssignment = invite ? await findAssignment(db, invite.id, student.id) : null;
    if (existingAssignment && invite) {
      const currentStatus = resolveInviteActivation(invite, student.id, input.now);
      if (currentStatus.ok || currentStatus.error === "already_used") {
        return {
          ok: true as const,
          invite: getStudentInviteStatus({ ...invite, usedUses: existingAssignment.usedUses }),
        };
      }
    }
    const decision = resolveInviteActivation(invite, student.id, input.now);

    if (!decision.ok) {
      const statusByError = {
        invalid: 404,
        expired: 410,
        disabled: 403,
        already_used: 409,
        exhausted: 409,
      } satisfies Record<typeof decision.error, number>;

      return {
        ok: false as const,
        status: statusByError[decision.error],
        error: decision.error,
        message: decision.message,
      };
    }

    if (!invite) {
      return {
        ok: false as const,
        status: 404,
        error: "invalid",
        message: "邀请码无效，请检查后重试",
      };
    }

    if (existingAssignment) {
      return {
        ok: true as const,
        invite: getStudentInviteStatus({ ...invite, usedUses: existingAssignment.usedUses }),
      };
    }

    const activatedAt = input.now ?? new Date();
    const updatedRows = (await db
      .update(inviteCodes)
      .set({
        status: "active",
        usedUsers: sql`${inviteCodes.usedUsers} + 1`,
        activatedAt: new Date(activatedAt),
        updatedAt: new Date(),
      })
      .where(and(eq(inviteCodes.id, invite.id), gt(inviteCodes.maxUsers, inviteCodes.usedUsers)))
      .returning()) as InviteCodeApiRecord[];
    if (!updatedRows[0]) {
      return {
        ok: false as const,
        status: 409,
        error: "exhausted" as const,
        message: "该邀请码已超过使用数量，请联系管理员",
      };
    }
    await db
      .insert(inviteCodeStudents)
      .values({ inviteCodeId: invite.id, studentId: student.id, activatedAt: new Date(activatedAt) })
      .onConflictDoNothing()
      .returning();
    const updated = updatedRows[0] ?? {
      ...invite,
      status: "active" as const,
      userId: null,
      activatedAt,
      usedUses: 0,
    };

    return {
      ok: true as const,
      invite: getStudentInviteStatus(updated),
    };
  };

  return input.db.transaction ? input.db.transaction(execute) : execute(input.db);
}
