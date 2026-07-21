import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { InviteCodeGenerator } from "@/components/admin/invite-code-generator";
import { InviteCodeList } from "@/components/admin/invite-code-list";
import { requireAdminPage } from "@/lib/admin/require-admin-page";
import { getDatabaseStatus } from "@/lib/db/connection";

export const metadata: Metadata = {
  title: "邀请码管理",
};

export default async function AdminInviteCodesPage() {
  await requireAdminPage();

  const database = getDatabaseStatus();

  return (
    <AdminShell eyebrow="邀请码库" title="邀请码管理">
      <div className="admin-toolbar">
        <div>
          <strong>默认每个邀请码 3 次 AI 使用机会</strong>
          <p>{database.message}</p>
        </div>
      </div>

      <InviteCodeGenerator />
      <InviteCodeList />

      <div className="admin-stat-grid">
        <section className="admin-card">
          <span>未使用</span>
          <strong>0</strong>
        </section>
        <section className="admin-card">
          <span>已激活</span>
          <strong>0</strong>
        </section>
        <section className="admin-card">
          <span>已耗尽</span>
          <strong>0</strong>
        </section>
        <section className="admin-card">
          <span>已禁用</span>
          <strong>0</strong>
        </section>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>邀请码</th>
              <th>状态</th>
              <th>已用 / 总数</th>
              <th>绑定学生</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5}>数据库未配置，暂无持久化邀请码。</td>
            </tr>
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
