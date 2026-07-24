import { describe, expect, it, vi } from "vitest";

describe("POST /api/ai/resume", () => {
  it("blocks requests before provider call when no key is configured", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_AI_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const provider = { callCareerDeckAi: vi.fn() };
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()),
      ...provider,
    }));

    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", {
      method: "POST",
      body: JSON.stringify({ feature: "resume_draft", input: "请优化这段经历" }),
    }));

    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe("ai_not_configured");
    expect(provider.callCareerDeckAi).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/ai/ai-provider");
  });

  it("requires database-backed invite access before calling the provider", async () => {
    vi.resetModules();
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    const provider = { callCareerDeckAi: vi.fn() };
    vi.doMock("@/lib/db/connection", () => ({ getDb: () => null }));
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()),
      ...provider,
    }));

    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", {
      method: "POST",
      body: JSON.stringify({ feature: "jd_match", input: "岗位 JD：需要数据分析能力" }),
    }));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error).toBe("database_required");
    expect(provider.callCareerDeckAi).not.toHaveBeenCalled();
    expect(JSON.stringify(body)).not.toContain("sk-test");
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/ai/ai-provider");
  });

  it("rejects unactivated students before calling the provider", async () => {
    vi.resetModules();
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    const provider = { callCareerDeckAi: vi.fn() };
    vi.doMock("@/lib/db/connection", () => ({ getDb: () => ({}) }));
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()),
      ...provider,
    }));
    vi.doMock("@/lib/ai/ai-quota", () => ({
      runAiRequestWithQuota: vi.fn(async () => ({
        ok: false,
        error: "quota_exhausted",
        message: "请先输入有效邀请码，或联系管理员确认 AI 次数。",
      })),
    }));

    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", {
      method: "POST",
      body: JSON.stringify({ feature: "experience_rewrite", input: "负责数据分析" }),
    }));
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toBe("quota_exhausted");
    expect(provider.callCareerDeckAi).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/ai/ai-provider");
    vi.doUnmock("@/lib/ai/ai-quota");
  });

  it("calls the provider only through an approved invite quota request", async () => {
    vi.resetModules();
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    const provider = {
      callCareerDeckAi: vi.fn(async () => ({
        text: "匹配亮点：数据分析",
        inputTokens: 1,
        outputTokens: 2,
      })),
    };
    vi.doMock("@/lib/db/connection", () => ({ getDb: () => ({}) }));
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()),
      ...provider,
    }));
    vi.doMock("@/lib/ai/ai-quota", () => ({
      runAiRequestWithQuota: vi.fn(async (input) => {
        const result = await input.callAi();
        return { ok: true, text: result.text, remainingUses: 2 };
      }),
    }));

    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", {
      method: "POST",
      headers: { cookie: "careerdeck_student_id=stu_11111111111111111111111111111111" },
      body: JSON.stringify({ feature: "jd_match", input: "岗位 JD：需要数据分析能力" }),
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.result).toContain("匹配亮点");
    expect(body.remainingUses).toBe(2);
    expect(provider.callCareerDeckAi).toHaveBeenCalledOnce();
    expect(JSON.stringify(body)).not.toContain("sk-test");
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/ai/ai-provider");
    vi.doUnmock("@/lib/ai/ai-quota");
  });

  it("calls the JD match provider without invite quota when the admin disables invite gate", async () => {
    vi.resetModules();
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    const provider = {
      callCareerDeckAi: vi.fn(async () => ({
        text: "匹配报告：数据分析经历贴合岗位要求",
        inputTokens: 1,
        outputTokens: 2,
      })),
    };
    const runAiRequestWithQuota = vi.fn();
    vi.doMock("@/lib/db/connection", () => ({ getDb: () => ({}) }));
    vi.doMock("@/lib/settings/system-settings", () => ({
      getSystemSettings: vi.fn(async () => ({
        inviteGateRequired: false,
        databaseConfigured: true,
        source: "database",
        updatedAt: null,
      })),
    }));
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({
      ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()),
      ...provider,
    }));
    vi.doMock("@/lib/ai/ai-quota", () => ({ runAiRequestWithQuota }));

    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", {
      method: "POST",
      body: JSON.stringify({ feature: "jd_match", input: "岗位 JD：需要数据分析能力" }),
    }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.result).toBe("匹配报告：数据分析经历贴合岗位要求");
    expect(body.remainingUses).toBeNull();
    expect(body.inviteGateRequired).toBe(false);
    expect(provider.callCareerDeckAi).toHaveBeenCalledOnce();
    expect(runAiRequestWithQuota).not.toHaveBeenCalled();
    expect(JSON.stringify(body)).not.toContain("sk-test");
    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/settings/system-settings");
    vi.doUnmock("@/lib/ai/ai-provider");
    vi.doUnmock("@/lib/ai/ai-quota");
  });
});
