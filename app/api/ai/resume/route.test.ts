import { describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/ai/resume/route";

describe("POST /api/ai/resume", () => {
  it("rejects overlong input before creating AI usage records", async () => {
    vi.stubEnv("CAREERDECK_AI_MAX_INPUT_CHARS", "20");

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
      message: "输入内容过长，请精简后重试",
    });

    vi.unstubAllEnvs();
  });

  it("requires database-backed invite quota before calling AI", async () => {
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
  });
});
