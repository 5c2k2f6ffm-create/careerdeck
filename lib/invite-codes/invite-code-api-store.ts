import { and, eq } from "drizzle-orm";

import { inviteCodes, students } from "@/lib/db/schema";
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
  userId: string | null;
  assignedName: string | null;
  expiresAt: Date | string | null;
  activatedAt: Date | string | null;
};

type StudentRecord = {
  id: string;
  anonymousId: string;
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
  const rows = (await db
    .select()
    .from(inviteCodes)
    .where(and(eq(inviteCodes.userId, studentId), eq(inviteCodes.status, "active")))
    .limit(1)) as InviteCodeApiRecord[];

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

    const activatedAt = decision.action === "activate" ? (input.now ?? new Date()) : invite.activatedAt;
    const updatedRows = (await db
      .update(inviteCodes)
      .set({
        status: "active",
        userId: student.id,
        activatedAt: activatedAt ? new Date(activatedAt) : new Date(),
        updatedAt: new Date(),
      })
      .where(eq(inviteCodes.id, invite.id))
      .returning()) as InviteCodeApiRecord[];
    const updated = updatedRows[0] ?? {
      ...invite,
      status: "active" as const,
      userId: student.id,
      activatedAt,
    };

    return {
      ok: true as const,
      invite: getStudentInviteStatus(updated),
    };
  };

  return input.db.transaction ? input.db.transaction(execute) : execute(input.db);
}
