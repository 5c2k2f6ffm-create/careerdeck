import { afterEach, describe, expect, it, vi } from "vitest";

import {
  callCareerDeckDocumentOcr,
  callCareerDeckVisionExtract,
  getVisionSettings,
  VisionProviderRequestError,
} from "@/lib/ai/vision-provider";

describe("CareerDeck vision provider", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses the configured image model for uploaded screenshots", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: "extracted jd text" } }],
          usage: { prompt_tokens: 3, completion_tokens: 5 },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await callCareerDeckVisionExtract({
      kind: "jd",
      fileName: "jd.png",
      mimeType: "image/png",
      base64: "base64-image",
      apiKey: "server-secret",
      baseUrl: "https://open.bigmodel.cn/api/paas/v4",
      model: "glm-4.6v-flash",
      maxOutputTokens: 800,
      timeoutMs: 5000,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://open.bigmodel.cn/api/paas/v4/chat/completions",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer server-secret" }),
      }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as {
      model: string;
      messages: Array<{ content: Array<{ type: string; image_url?: { url: string } }> }>;
    };
    expect(body.model).toBe("glm-4.6v-flash");
    expect(body.messages[0]?.content.at(-1)).toEqual({
      type: "image_url",
      image_url: { url: "base64-image" },
    });
    expect(result).toEqual({ text: "extracted jd text", inputTokens: 3, outputTokens: 5 });
  });

  it("retries transient provider overloads for uploaded screenshots", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { message: "temporarily overloaded" } }), { status: 429 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: "recovered jd text" } }],
            usage: { prompt_tokens: 4, completion_tokens: 6 },
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await callCareerDeckVisionExtract({
      kind: "jd",
      fileName: "jd.png",
      mimeType: "image/png",
      base64: "base64-image",
      apiKey: "server-secret",
      baseUrl: "https://api.z.ai/api/paas/v4",
      model: "glm-4.6v-flash",
      maxOutputTokens: 800,
      timeoutMs: 5000,
      retryDelaysMs: [0],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ text: "recovered jd text", inputTokens: 4, outputTokens: 6 });
  });

  it("preserves provider status for user-facing error mapping", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: "temporarily overloaded" } }), { status: 429 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(callCareerDeckVisionExtract({
      kind: "jd",
      fileName: "jd.png",
      mimeType: "image/png",
      base64: "base64-image",
      apiKey: "server-secret",
      baseUrl: "https://api.z.ai/api/paas/v4",
      model: "glm-4.6v-flash",
      maxOutputTokens: 800,
      timeoutMs: 5000,
      retryDelaysMs: [0],
    })).rejects.toMatchObject({
      status: 429,
      providerMessage: "temporarily overloaded",
    } satisfies Partial<VisionProviderRequestError>);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("uses layout parsing for uploaded PDFs", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          md_results: "# Resume\n\nProject text",
          usage: { total_tokens: 9 },
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await callCareerDeckDocumentOcr({
      fileName: "resume.pdf",
      mimeType: "application/pdf",
      base64: "base64-pdf",
      apiKey: "server-secret",
      baseUrl: "https://open.bigmodel.cn/api/paas/v4",
      model: "glm-ocr",
      timeoutMs: 5000,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://open.bigmodel.cn/api/paas/v4/layout_parsing",
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: "Bearer server-secret" }),
      }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string) as {
      model: string;
      file: string;
    };
    expect(body).toEqual({ model: "glm-ocr", file: "base64-pdf" });
    expect(result).toEqual({ text: "# Resume\n\nProject text", inputTokens: 9, outputTokens: 0 });
  });

  it("retries PDF OCR with a data URL when raw base64 is rejected", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "invalid file" }), { status: 400 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            md_results: "Recovered PDF text",
            usage: { total_tokens: 7 },
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await callCareerDeckDocumentOcr({
      fileName: "resume.pdf",
      mimeType: "application/pdf",
      base64: "base64-pdf",
      apiKey: "server-secret",
      baseUrl: "https://api.z.ai/api/paas/v4",
      model: "glm-ocr",
      timeoutMs: 5000,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const retryBody = JSON.parse(fetchMock.mock.calls[1]?.[1]?.body as string) as {
      file: string;
    };
    expect(retryBody.file).toBe("data:application/pdf;base64,base64-pdf");
    expect(result).toEqual({ text: "Recovered PDF text", inputTokens: 7, outputTokens: 0 });
  });

  it("keeps the OCR model configurable separately from the image model", () => {
    expect(
      getVisionSettings({
        CAREERDECK_VISION_API_KEY: "server-secret",
        CAREERDECK_VISION_MODEL: "glm-4.6v-flash",
        CAREERDECK_OCR_MODEL: "glm-ocr",
      }),
    ).toMatchObject({
      apiKeyConfigured: true,
      baseUrl: "https://api.z.ai/api/paas/v4",
      model: "glm-4.6v-flash",
      ocrModel: "glm-ocr",
    });
  });

  it("does not reuse the text-only AI key for vision extraction", () => {
    expect(
      getVisionSettings({
        CAREERDECK_AI_API_KEY: "deepseek-secret",
      }),
    ).toMatchObject({
      apiKeyConfigured: false,
    });
  });
});
