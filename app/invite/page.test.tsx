import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import InvitePage from "@/app/invite/page";
import { InviteActivationForm } from "@/components/invite/invite-activation-form";

describe("InvitePage", () => {
  it("presents free AI access behind an invite code without paid language", async () => {
    render(await InvitePage());
    expect(screen.getByRole("heading", { name: "通过邀请码免费使用 AI" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "输入邀请码，免费使用 AI" })).toBeInTheDocument();
    expect(screen.getByLabelText("邀请码")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "验证并开始使用" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "先查看模板" })).toHaveAttribute("href", "/templates");
    expect(screen.getByRole("heading", { name: "邀请码怎么使用" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "获取邀请码" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "在当前浏览器验证" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "按需使用 AI" })).toBeInTheDocument();
    expect(screen.queryByText(/购买|付费|会员|升级/)).not.toBeInTheDocument();
  });

  it("hides the invite input when invite gate is disabled", () => {
    render(<InviteActivationForm inviteGateRequired={false} />);

    expect(screen.getByRole("heading", { name: "当前无需输入邀请码" })).toBeInTheDocument();
    expect(screen.queryByLabelText("邀请码")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "验证并开始使用" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "直接使用 AI" })).toHaveAttribute("href", "/editor/new");
  });
});
