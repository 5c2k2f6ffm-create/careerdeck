import { afterEach, describe, expect, it, vi } from "vitest";

import {
  callCareerDeckAi,
  getAiSettings,
} from "@/lib/ai/ai-provider";

describe("CareerDeck AI provider", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the DeepSeek compatible endpoint when configured", () => {
    expect(
      getAiSettings({
        CAREERDECK_AI_PROVIDER: "deepseek",
        CAREERDECK_AI_API_KEY: "server-secret",
        CAREERDECK_AI_MODEL: "deepseek-chat",
      }),
    ).toMatchObject({
      provider: "deepseek",
      baseUrl: "https://api.deepseek.com",
      model: "deepseek-chat",
      apiKeyConfigured: true,
      apiKeySource: "platform",
    });
  });

  it("keeps the key source explicit for future user-provided keys", () => {
    expect(getAiSettings({
      CAREERDECK_AI_PROVIDER: "deepseek",
      CAREERDECK_AI_API_KEY: "server-secret",
      CAREERDECK_AI_KEY_SOURCE: "user_key",
    })).toMatchObject({ apiKeySource: "user_key" });
  });

  it("uses the Qwen compatible endpoint when configured", () => {
    expect(
      getAiSettings({
        CAREERDECK_AI_PROVIDER: "qwen",
        CAREERDECK_AI_API_KEY: "server-secret",
      }),
    ).toMatchObject({
      provider: "qwen",
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
      apiKeyConfigured: true,
    });
  });

  it("does not consider an empty key configured", () => {
    expect(getAiSettings({ CAREERDECK_AI_API_KEY: "  " }).apiKeyConfigured).toBe(false);
  });

  it("sends the request to the configured provider and never returns the key", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "优化结果" } }],
          usage: { prompt_tokens: 4, completion_tokens: 6 },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await callCareerDeckAi({
      feature: "experience_rewrite",
      input: "实践经历",
      model: "deepseek-chat",
      maxOutputTokens: 100,
      timeoutMs: 5000,
      baseUrl: "https://api.deepseek.com",
      apiKey: "server-secret",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.deepseek.com/chat/completions",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer server-secret" }),
      }),
    );
    expect(result).toMatchObject({ text: "优化结果", inputTokens: 4, outputTokens: 6 });
    expect(JSON.stringify(result)).not.toContain("server-secret");
  });

  it("uses JSON object mode only for evaluation on compatible providers", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await callCareerDeckAi({
      feature: "ai_output_evaluation",
      input: "简历事实、JD 与待评估输出",
      model: "deepseek-v4-flash",
      maxOutputTokens: 1400,
      timeoutMs: 5000,
      baseUrl: "https://api.deepseek.com",
      apiKey: "server-secret",
      provider: "deepseek",
      responseFormat: "json_object",
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.deepseek.com/chat/completions",
      expect.objectContaining({
        body: expect.stringContaining('"response_format":{"type":"json_object"}'),
      }),
    );
    expect(fetchMock.mock.calls[0][1].body).toContain('"max_tokens":1400');
  });
});
