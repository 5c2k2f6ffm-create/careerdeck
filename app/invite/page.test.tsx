import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import InvitePage from "@/app/invite/page";

describe("InvitePage", () => {
  it("presents free AI access behind an invite code without paid language", () => {
    render(<InvitePage />);
    expect(screen.getByRole("heading", { name: "通过邀请码免费使用 AI" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "输入邀请码，免费使用 AI" })).toBeInTheDocument();
    expect(screen.getByLabelText("邀请码")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "验证并开始使用" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "先查看模板" })).toHaveAttribute("href", "/templates");
    expect(screen.getByText(/邀请码可以重新设置吗/)).toBeInTheDocument();
    expect(screen.queryByText(/购买|付费|会员|升级/)).not.toBeInTheDocument();
  });
});
