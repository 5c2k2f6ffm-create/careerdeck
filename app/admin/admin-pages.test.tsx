import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import AdminDashboardPage from "@/app/admin/page";
import AdminAiUsagePage from "@/app/admin/ai-usage/page";
import AdminFeedbackPage from "@/app/admin/feedback/page";
import AdminInviteCodesPage from "@/app/admin/invite-codes/page";
import AdminLoginPage from "@/app/admin/login/page";
import AdminSettingsPage from "@/app/admin/settings/page";

vi.mock("@/lib/admin/require-admin-page", () => ({
  requireAdminPage: vi.fn(async () => ({
    adminUserId: "owner",
    role: "owner",
  })),
}));

vi.mock("@/lib/db/connection", () => ({
  getDatabaseStatus: () => ({ configured: false, message: "DATABASE_URL is not configured." }),
  getDb: () => null,
}));

describe("admin pages", () => {
  it("shows a protected admin dashboard without exposing student invite login", async () => {
    render(await AdminDashboardPage());

    expect(screen.getByRole("heading", { name: "管理员后台" })).toBeInTheDocument();
    expect(screen.getByText("独立管理员身份验证")).toBeInTheDocument();
    expect(
      within(screen.getByLabelText("管理员导航")).getByRole("link", {
        name: "邀请码管理",
      }),
    ).toHaveAttribute("href", "/admin/invite-codes");
  });

  it("shows admin login setup status before credentials are configured", () => {
    vi.stubEnv("CAREERDECK_OWNER_EMAIL", "");
    vi.stubEnv("CAREERDECK_OWNER_PASSWORD_HASH", "");

    render(<AdminLoginPage />);

    expect(screen.getByRole("heading", { name: "管理员登录" })).toBeInTheDocument();
    expect(screen.getByText("Owner credentials are not configured.")).toBeInTheDocument();

    vi.unstubAllEnvs();
  });

  it("shows invite code management with database persistence warning", async () => {
    render(await AdminInviteCodesPage());

    expect(screen.getByRole("heading", { name: "邀请码管理" })).toBeInTheDocument();
    expect(screen.getByText("DATABASE_URL is not configured.")).toBeInTheDocument();
    expect(screen.getByText("默认每个邀请码 3 次 AI 使用机会")).toBeInTheDocument();
  });

  it("keeps AI usage, feedback, and settings pages in the protected admin area", async () => {
    render(await AdminAiUsagePage());
    expect(screen.getByRole("heading", { name: "AI 使用记录" })).toBeInTheDocument();

    render(await AdminFeedbackPage());
    expect(screen.getByRole("heading", { name: "学生反馈" })).toBeInTheDocument();
    expect(screen.getByText("查看、回复和关闭学生反馈")).toBeInTheDocument();

    render(await AdminSettingsPage());
    expect(screen.getByRole("heading", { name: "系统设置" })).toBeInTheDocument();
    expect(screen.getByText("OpenAI API Key")).toBeInTheDocument();
    expect(screen.getByText("未配置")).toBeInTheDocument();
  });
});
