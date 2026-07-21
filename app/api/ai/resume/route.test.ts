import { describe, expect, it, vi } from "vitest";

describe("POST /api/ai/resume", () => {
  it("blocks requests before provider call when no key is configured", async () => {
    vi.resetModules();
    vi.stubEnv("CAREERDECK_AI_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const provider = { callCareerDeckAi: vi.fn() };
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()), ...provider }));
    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", { method: "POST", body: JSON.stringify({ feature: "resume_draft", input: "请优化这段经历" }) }));
    expect(response.status).toBe(503);
    expect((await response.json()).error).toBe("ai_not_configured");
    expect(provider.callCareerDeckAi).not.toHaveBeenCalled();
    vi.unstubAllEnvs(); vi.doUnmock("@/lib/ai/ai-provider");
  });

  it("calls the configured provider without requiring database or invite quota", async () => {
    vi.resetModules();
    vi.stubEnv("OPENAI_API_KEY", "sk-test");
    const provider = { callCareerDeckAi: vi.fn(async () => ({ text: "匹配亮点：数据分析。", inputTokens: 1, outputTokens: 2 })) };
    vi.doMock("@/lib/ai/ai-provider", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/ai/ai-provider")>()), ...provider }));
    const { POST } = await import("@/app/api/ai/resume/route");
    const response = await POST(new Request("http://localhost/api/ai/resume", { method: "POST", body: JSON.stringify({ feature: "jd_match", input: "岗位 JD：需要数据分析能力" }) }));
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.result).toContain("匹配亮点");
    expect(provider.callCareerDeckAi).toHaveBeenCalledOnce();
    expect(JSON.stringify(body)).not.toContain("sk-test");
    vi.unstubAllEnvs(); vi.doUnmock("@/lib/ai/ai-provider");
  });
});
