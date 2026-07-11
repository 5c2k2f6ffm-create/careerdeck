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
          ai_usage_records 表已经记录 AI 请求状态、模型、token 和 requestId。后续可以在这里继续扩展筛选、统计和成本估算。
        </p>
      </div>
    </AdminShell>
  );
}
