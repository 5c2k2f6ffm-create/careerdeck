import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { InviteCodeGenerator } from "@/components/admin/invite-code-generator";

describe("InviteCodeGenerator", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("submits a batch generation request and displays one-time plain codes", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          persisted: false,
          message: "DATABASE_URL is not configured.",
          generated: [
            {
              plainCode: "CD-8F4K-92MX",
              codePreview: "CD-****-92MX",
              totalUses: 3,
              maxUsers: 50,
              status: "unused",
            },
          ],
        }),
        { status: 202, headers: { "content-type": "application/json" } },
      ),
    );

    render(<InviteCodeGenerator />);

    fireEvent.change(screen.getByLabelText("生成数量"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("AI 次数"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "生成邀请码" }));

    await waitFor(() => {
      expect(screen.getByText("CD-8F4K-92MX")).toBeInTheDocument();
    });
    expect(screen.getByText("未持久化")).toBeInTheDocument();
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/admin/invite-codes",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 1, totalUses: 3, maxUsers: 50 }),
      }),
    );
    expect(screen.queryByLabelText("同学姓名")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("备注")).not.toBeInTheDocument();
  });

  it("explains when the administrator session has expired", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );

    render(<InviteCodeGenerator />);
    fireEvent.click(screen.getByRole("button", { name: "生成邀请码" }));

    expect(await screen.findByText("管理员会话已失效，请重新登录后再生成。")).toBeInTheDocument();
  });
});
