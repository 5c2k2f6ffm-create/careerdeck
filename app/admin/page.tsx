import type { Metadata } from "next";
import Link from "next/link";

import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/admin/require-admin-page";
import { getDatabaseStatus } from "@/lib/db/connection";

export const metadata: Metadata = {
  title: "管理员后台",
};

export default async function AdminDashboardPage() {
  await requireAdminPage();

  const database = getDatabaseStatus();

  return (
    <AdminShell eyebrow="独立管理员身份验证" title="管理员后台">
      <div className="admin-stat-grid">
        <section className="admin-card">
          <span>邀请码总数</span>
          <strong>0</strong>
          <p>{database.message}</p>
        </section>
        <section className="admin-card">
          <span>今日 AI 请求数</span>
          <strong>0</strong>
          <p>AI 代理和三次额度扣减已在阶段 3 接入。</p>
        </section>
        <section className="admin-card">
          <span>反馈待处理</span>
          <strong>0</strong>
          <p>学生反馈平台已在阶段 4 接入。</p>
        </section>
      </div>

      <div className="admin-panel">
        <h2>后台范围</h2>
        <p>
          管理端使用独立管理员会话，不接受学生邀请码登录。当前后台集中处理邀请码、AI 使用记录、学生反馈和系统设置。
        </p>
        <Link className="button button-primary" href="/admin/invite-codes">
          邀请码管理
        </Link>
      </div>
    </AdminShell>
  );
}
