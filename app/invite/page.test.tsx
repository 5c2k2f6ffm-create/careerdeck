import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import InvitePage from "@/app/invite/page";

describe("InvitePage", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            invite: null,
            databaseRequired: true,
          }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );
  });

  it("presents free AI invite activation without paid upgrade language", () => {
    render(<InvitePage />);

    expect(
      screen.getByRole("heading", {
        name: "输入邀请码，获得 3 次免费 AI 简历优化机会",
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("邀请码")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "激活邀请码" })).toBeInTheDocument();
    expect(screen.getByText("意见反馈入口")).toHaveAttribute("href", "/feedback");
    expect(screen.queryByText(/购买|付费|会员|升级/)).not.toBeInTheDocument();
  });
});
