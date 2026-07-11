import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/admin/require-admin-page";

export const metadata: Metadata = {
  title: "学生反馈",
};

export default async function AdminFeedbackPage() {
  await requireAdminPage();

  return (
    <AdminShell eyebrow="feedback" title="学生反馈">
      <div className="admin-panel">
        <p>学生反馈提交、回复、状态流转和内部备注会在阶段 4 接入。</p>
      </div>
    </AdminShell>
  );
}
