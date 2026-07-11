import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/admin/require-admin-page";

export const metadata: Metadata = {
  title: "AI 使用记录",
};

export default async function AdminAiUsagePage() {
  await requireAdminPage();

  return (
    <AdminShell eyebrow="AI usage" title="AI 使用记录">
      <div className="admin-panel">
        <p>
          阶段 2 已建立 ai_usage_records 表结构。AI 服务端代理、三次额度和事务扣减将在阶段 3
          接入。
        </p>
      </div>
    </AdminShell>
  );
}
