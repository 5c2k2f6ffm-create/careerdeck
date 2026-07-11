import { describe, expect, it, vi } from "vitest";

import { runAiRequestWithQuota } from "@/lib/ai/ai-quota";

function createRepo(remainingUses = 3) {
  return {
    remainingUses,
    decrements: 0,
    records: [] as Array<{ status: string; errorCode?: string }>,
    existingSuccess: null as null | { text: string; remainingUses: number },
    async getCompletedResultByRequestId() {
      return this.existingSuccess;
    },
    async getUsableInvite() {
      return this.remainingUses > 0
        ? { inviteCodeId: "invite-1", remainingUses: this.remainingUses }
        : null;
    },
    async createPendingRecord() {
      this.records.push({ status: "pending" });
      return { id: "usage-1" };
    },
    async markFailed(_: string, errorCode: string) {
      this.records.push({ status: "failed", errorCode });
    },
    async markSuccessAndDecrement() {
      if (this.remainingUses <= 0) {
        return null;
      }

      this.remainingUses -= 1;
      this.decrements += 1;
      this.records.push({ status: "success" });

      return { remainingUses: this.remainingUses };
    },
  };
}

describe("AI usage quota coordinator", () => {
  it("returns an existing successful request without deducting again", async () => {
    const repo = createRepo(3);
    repo.existingSuccess = {
      text: "Previously generated resume text.",
      remainingUses: 2,
    };

    const result = await runAiRequestWithQuota({
      repo,
      request: {
        userId: "student-1",
        requestId: "req-existing",
        feature: "resume_draft",
        model: "cost-controlled-model",
        input: "Write a resume summary",
      },
      callAi: vi.fn(),
    });

    expect(result).toEqual({
      ok: true,
      text: "Previously generated resume text.",
      remainingUses: 2,
      reused: true,
    });
    expect(repo.decrements).toBe(0);
    expect(repo.records).toEqual([]);
  });

  it("deducts exactly once after a successful validated AI response", async () => {
    const repo = createRepo(3);

    const result = await runAiRequestWithQuota({
      repo,
      request: {
        userId: "student-1",
        requestId: "req-1",
        feature: "resume_draft",
        resumeId: "resume-1",
        model: "cost-controlled-model",
        input: "Write a resume summary",
      },
      callAi: vi.fn(async () => ({
        text: "A polished resume summary.",
        inputTokens: 10,
        outputTokens: 20,
      })),
    });

    expect(result).toEqual({
      ok: true,
      text: "A polished resume summary.",
      remainingUses: 2,
    });
    expect(repo.decrements).toBe(1);
    expect(repo.records.map((record) => record.status)).toEqual(["pending", "success"]);
  });

  it("does not deduct when the AI call fails", async () => {
    const repo = createRepo(3);

    const result = await runAiRequestWithQuota({
      repo,
      request: {
        userId: "student-1",
        requestId: "req-2",
        feature: "resume_draft",
        model: "cost-controlled-model",
        input: "Write a resume summary",
      },
      callAi: vi.fn(async () => {
        throw new Error("OpenAI timeout with hidden headers");
      }),
    });

    expect(result).toEqual({
      ok: false,
      error: "ai_request_failed",
      message: "AI 服务暂时不可用，请稍后重试",
    });
    expect(repo.decrements).toBe(0);
    expect(repo.remainingUses).toBe(3);
    expect(repo.records.map((record) => record.status)).toEqual(["pending", "failed"]);
    expect(JSON.stringify(repo.records)).not.toContain("OpenAI timeout");
  });

  it("rejects exhausted invites before creating usage records", async () => {
    const repo = createRepo(0);

    const result = await runAiRequestWithQuota({
      repo,
      request: {
        userId: "student-1",
        requestId: "req-3",
        feature: "resume_draft",
        model: "cost-controlled-model",
        input: "Write a resume summary",
      },
      callAi: vi.fn(),
    });

    expect(result).toEqual({
      ok: false,
      error: "quota_exhausted",
      message: "本邀请码的 3 次 AI 机会已使用完毕",
    });
    expect(repo.records).toEqual([]);
    expect(repo.decrements).toBe(0);
  });
});
