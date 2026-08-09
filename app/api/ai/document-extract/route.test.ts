import { describe, expect, it, vi } from "vitest";

describe("POST /api/ai/document-extract", () => {
  it("shows a Chinese busy message instead of raw provider overload details", async () => {
    vi.resetModules();

    vi.doMock("@/lib/db/connection", () => ({ getDb: () => null }));
    vi.doMock("@/lib/settings/system-settings", () => ({
      getSystemSettings: vi.fn(async () => ({
        inviteGateRequired: false,
        databaseConfigured: false,
        source: "default",
        updatedAt: null,
      })),
    }));
    vi.doMock("@/lib/ai/vision-provider", async (importOriginal) => {
      const actual = await importOriginal<typeof import("@/lib/ai/vision-provider")>();

      return {
        ...actual,
        callCareerDeckDocumentOcr: vi.fn(),
        callCareerDeckVisionExtract: vi.fn(async () => {
          throw new actual.VisionProviderRequestError(
            "The service may be temporarily overloaded, please try again later",
            429,
          );
        }),
        getVisionApiKey: () => "server-secret",
        getVisionSettings: () => ({
          apiKeyConfigured: true,
          baseUrl: "https://api.z.ai/api/paas/v4",
          model: "glm-4.6v-flash",
          ocrModel: "glm-ocr",
          maxOutputTokens: 1200,
          timeoutMs: 30000,
        }),
      };
    });

    const { POST } = await import("@/app/api/ai/document-extract/route");
    const formData = new FormData();
    formData.set("kind", "jd");
    formData.set("file", new File(["fake image bytes"], "jd.png", { type: "image/png" }));

    const response = await POST({
      formData: async () => formData,
      headers: new Headers(),
    } as Request);
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body).toEqual({
      error: "vision_request_failed",
      message: "文件识别服务繁忙，请稍后重试，或直接粘贴 JD 文本。",
    });
    expect(JSON.stringify(body)).not.toContain("temporarily overloaded");
    expect(JSON.stringify(body)).not.toContain("status 429");

    vi.doUnmock("@/lib/db/connection");
    vi.doUnmock("@/lib/settings/system-settings");
    vi.doUnmock("@/lib/ai/vision-provider");
  });
});
