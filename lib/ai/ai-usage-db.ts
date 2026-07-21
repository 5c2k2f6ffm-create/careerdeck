import { and, eq, gt, isNull, or, sql } from "drizzle-orm";

import { aiUsageRecords, inviteCodeStudents, inviteCodes, students } from "@/lib/db/schema";

type StudentRecord = {
  id: string;
  anonymousId: string;
};

type InviteRecord = {
  id: string;
  totalUses: number;
  usedUses: number;
};

type InviteAssignment = {
  inviteCodeId: string;
  usedUses: number;
};

type UsageRecord = {
  id: string;
  status?: "pending" | "success" | "failed";
};

type AiUsageDbClient = {
  select: () => {
    from: (table: unknown) => {
      where: (condition: unknown) => {
        limit: (count: number) => Promise<unknown[]>;
      };
    };
  };
  insert: (table: unknown) => {
    values: (payload: unknown) => {
      returning: () => Promise<unknown[]>;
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

export type AiUsageDb = AiUsageDbClient & {
  transaction?: <T>(callback: (tx: AiUsageDbClient) => Promise<T>) => Promise<T>;
};

async function findStudent(db: AiUsageDbClient, anonymousId: string) {
  const rows = (await db
    .select()
    .from(students)
    .where(eq(students.anonymousId, anonymousId))
    .limit(1)) as StudentRecord[];

  return rows[0] ?? null;
}

export function createAiUsageRepository(db: AiUsageDb, anonymousId: string) {
  const runInTransaction = <T>(callback: (tx: AiUsageDbClient) => Promise<T>) =>
    db.transaction ? db.transaction(callback) : callback(db);

  return {
    async getCompletedResultByRequestId(requestId: string) {
      const student = await findStudent(db, anonymousId);

      if (!student) {
        return null;
      }

      const rows = (await db
        .select()
        .from(aiUsageRecords)
        .where(
          and(
            eq(aiUsageRecords.requestId, requestId),
            eq(aiUsageRecords.userId, student.id),
            eq(aiUsageRecords.status, "success"),
          ),
        )
        .limit(1)) as UsageRecord[];

      if (!rows[0]) {
        return null;
      }

      const invite = await this.getUsableInvite();

      return {
        text: "该请求已经成功处理，请查看此前返回的 AI 结果。",
        remainingUses: invite?.remainingUses ?? 0,
      };
    },

    async getUsableInvite() {
      const student = await findStudent(db, anonymousId);

      if (!student) {
        return null;
      }

      const assignments = (await db
        .select()
        .from(inviteCodeStudents)
        .where(eq(inviteCodeStudents.studentId, student.id))
        .limit(20)) as InviteAssignment[];
      const assignment = assignments[0];
      if (!assignment) return null;

      const rows = (await db
        .select()
        .from(inviteCodes)
        .where(
          and(
            eq(inviteCodes.id, assignment.inviteCodeId),
            eq(inviteCodes.status, "active"),
            or(isNull(inviteCodes.expiresAt), gt(inviteCodes.expiresAt, new Date())),
          ),
        )
        .limit(1)) as InviteRecord[];
      const invite = rows[0];

      return invite && invite.totalUses > assignment.usedUses
        ? {
            inviteCodeId: invite.id,
            remainingUses: invite.totalUses - assignment.usedUses,
          }
        : null;
    },

    async createPendingRecord(input: {
      userId: string;
      inviteCodeId: string;
      requestId: string;
      feature: string;
      resumeId?: string;
      model: string;
    }) {
      const student = await findStudent(db, anonymousId);
      const inserted = (await db
        .insert(aiUsageRecords)
        .values({
          userId: student?.id ?? null,
          inviteCodeId: input.inviteCodeId,
          resumeId: input.resumeId,
          feature: input.feature,
          model: input.model,
          status: "pending",
          requestId: input.requestId,
        })
        .returning()) as UsageRecord[];

      return inserted[0];
    },

    async markFailed(usageRecordId: string, errorCode: string, errorMessage: string) {
      await db
        .update(aiUsageRecords)
        .set({
          status: "failed",
          errorCode,
          errorMessage,
          completedAt: new Date(),
        })
        .where(eq(aiUsageRecords.id, usageRecordId))
        .returning();
    },

    async markSuccessAndDecrement(input: {
      usageRecordId: string;
      userId: string;
      inviteCodeId: string;
      requestId: string;
      inputTokens: number;
      outputTokens: number;
      totalTokens: number;
    }) {
      return runInTransaction(async (tx) => {
        const student = await findStudent(tx, anonymousId);
        if (!student) {
          return null;
        }

        const updatedAssignmentRows = (await tx
          .update(inviteCodeStudents)
          .set({
            usedUses: sql`${inviteCodeStudents.usedUses} + 1`,
          })
          .where(
            and(
              eq(inviteCodeStudents.inviteCodeId, input.inviteCodeId),
              eq(inviteCodeStudents.studentId, student.id),
            ),
          )
          .returning()) as InviteAssignment[];
        const updatedAssignment = updatedAssignmentRows[0];

        if (!updatedAssignment) {
          return null;
        }

        const inviteRows = (await tx
          .select()
          .from(inviteCodes)
          .where(eq(inviteCodes.id, input.inviteCodeId))
          .limit(1)) as InviteRecord[];
        const invite = inviteRows[0];
        if (!invite) return null;
        const remainingUses = invite.totalUses - updatedAssignment.usedUses;

        await tx
          .update(aiUsageRecords)
          .set({
            status: "success",
            inputTokens: input.inputTokens,
            outputTokens: input.outputTokens,
            totalTokens: input.totalTokens,
            completedAt: new Date(),
          })
          .where(eq(aiUsageRecords.id, input.usageRecordId))
          .returning();

        return { remainingUses };
      });
    },
  };
}
