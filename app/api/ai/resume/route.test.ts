import { describe, expect, it, vi } from "vitest";

describe("POST /api/ai/resume", () => {
  it("blocks AI before quota flow when no provider key is configured", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_AI_PROVIDER", "disabled");
    vi.stubEnv("CAREERDECK_AI_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const quotaModule = {
      runAiRequestWithQuota: vi.fn(async () => {
        throw new Error("Unconfigured AI must not enter quota flow.");
      }),
    };
    vi.doMock("@/lib/ai/ai-quota", () => quotaModule);
    const { POST } = await import("@/app/api/ai/resume/route");

    const response = await POST(
      new Request("http://localhost/api/ai/resume", {
        method: "POST",
        body: JSON.stringify({
          feature: "resume_draft",
          input: "请优化这段校园经历。",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error).toBe("ai_not_configured");
    expect(quotaModule.runAiRequestWithQuota).not.toHaveBeenCalled();

    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/ai/ai-quota");
  });

  it("rejects overlong input before creating AI usage records", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_AI_MAX_INPUT_CHARS", "20");
    const { POST } = await import("@/app/api/ai/resume/route");

    const response = await POST(
      new Request("http://localhost/api/ai/resume", {
        method: "POST",
        body: JSON.stringify({
          feature: "resume_draft",
          input: "This input is intentionally much longer than twenty characters.",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(413);
    expect(body).toEqual({
      error: "input_too_long",
      message: "输入内容过长，请精简后重试。",
    });

    vi.unstubAllEnvs();
  });

  it("requires database-backed invite quota before calling AI", async () => {
    vi.resetModules();
    vi.stubEnv("OPENAI_API_KEY", "sk-test-secret-value");
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => {
      const actual = await importOriginal<typeof import("@/lib/ai/ai-provider")>();

      return {
        ...actual,
        callCareerDeckAi: vi.fn(async () => {
          throw new Error("AI should not be called without database quota.");
        }),
      };
    });
    const { POST } = await import("@/app/api/ai/resume/route");

    const response = await POST(
      new Request("http://localhost/api/ai/resume", {
        method: "POST",
        body: JSON.stringify({
          feature: "resume_draft",
          input: "请帮我优化这段校园经历。",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error).toBe("database_required");
    expect(JSON.stringify(body)).not.toContain("OPENAI_API_KEY");
    expect(JSON.stringify(body)).not.toContain("sk-test-secret-value");
    expect(JSON.stringify(body)).not.toContain("Authorization");

    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/ai/ai-provider");
  });

  it("keeps reserved JD matching out of quota and provider calls", async () => {
    vi.resetModules();
    const quotaModule = {
      runAiRequestWithQuota: vi.fn(async () => {
        throw new Error("Reserved JD matching should not enter quota flow.");
      }),
    };
    vi.doMock("@/lib/ai/ai-quota", () => quotaModule);
    const { POST } = await import("@/app/api/ai/resume/route");

    const response = await POST(
      new Request("http://localhost/api/ai/resume", {
        method: "POST",
        body: JSON.stringify({
          feature: "jd_match",
          input: "JD：需要 SQL 和用户研究能力。",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body).toEqual({
      error: "feature_reserved",
      message: "JD 匹配功能已预留，等待接入专用 skill 后开放。",
    });
    expect(quotaModule.runAiRequestWithQuota).not.toHaveBeenCalled();

    vi.doUnmock("@/lib/ai/ai-quota");
  });

  it("does not leak provider details when quota flow fails", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_SESSION_SECRET", "session-secret");
    vi.stubEnv("OPENAI_API_KEY", "sk-hidden-provider-key");
    vi.doMock("@/lib/db/connection", () => ({
      getDb: () => ({ mocked: true }),
    }));
    vi.doMock("@/lib/ai/ai-quota", () => ({
      runAiRequestWithQuota: vi.fn(async () => ({
        ok: false,
        error: "ai_request_failed",
        message: "AI 服务暂时不可用，请稍后重试。",
      })),
    }));
    const { POST } = await import("@/app/api/ai/resume/route");

    const response = await POST(
      new Request("http://localhost/api/ai/resume", {
        method: "POST",
        body: JSON.stringify({
          feature: "resume_draft",
          input: "请帮我优化这段校园经历。",
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body.error).toBe("ai_request_failed");
    expect(JSON.stringify(body)).not.toContain("OPENAI_API_KEY");
    expect(JSON.stringify(body)).not.toContain("sk-hidden-provider-key");
    expect(JSON.stringify(body)).not.toContain("Authorization");

    vi.unstubAllEnvs();
    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/ai/ai-quota");
  });
});
