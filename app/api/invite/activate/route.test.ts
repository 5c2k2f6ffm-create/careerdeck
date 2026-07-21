import { describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/invite/activate/route";

describe("POST /api/invite/activate", () => {
  it("rejects malformed invite codes with the student-facing invalid message", async () => {
    const response = await POST(
      new Request("http://localhost/api/invite/activate", {
        method: "POST",
        body: JSON.stringify({ code: "1234" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body).toEqual({
      error: "invalid",
      message: "邀请码无效，请检查后重试。",
    });
  });

  it("does not pretend to activate codes without a database", async () => {
    vi.stubEnv("CAREERDECK_INVITE_HASH_SECRET", "test-secret");

    const response = await POST(
      new Request("http://localhost/api/invite/activate", {
        method: "POST",
        body: JSON.stringify({ code: "CD-8F4K-92MX" }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error).toBe("database_required");
    expect(JSON.stringify(body)).not.toContain("test-secret");

    vi.unstubAllEnvs();
  });
});
