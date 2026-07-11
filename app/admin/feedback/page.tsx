import type { Metadata } from "next";

import { FeedbackAdminBoard } from "@/components/admin/feedback-admin-board";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/admin/require-admin-page";
import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import { listAdminFeedbackTickets, type FeedbackDb } from "@/lib/feedback/feedback-store";

export const metadata: Metadata = {
  title: "学生反馈",
};

export default async function AdminFeedbackPage() {
  await requireAdminPage();

  const db = getDb() as FeedbackDb | null;
  const database = getDatabaseStatus();
  const tickets = await listAdminFeedbackTickets(db);
  const pendingCount = tickets.filter((ticket) => ticket.status === "pending").length;
  const repliedCount = tickets.filter((ticket) => ticket.status === "replied").length;
  const resolvedCount = tickets.filter((ticket) => ticket.status === "resolved").length;

  return (
    <AdminShell eyebrow="feedback" title="学生反馈">
      <div className="admin-toolbar">
        <div>
          <strong>查看、回复和关闭学生反馈</strong>
          <p>{database.message}</p>
        </div>
      </div>

      <div className="admin-stat-grid">
        <section className="admin-card">
          <span>反馈总数</span>
          <strong>{tickets.length}</strong>
        </section>
        <section className="admin-card">
          <span>等待处理</span>
          <strong>{pendingCount}</strong>
        </section>
        <section className="admin-card">
          <span>已经回复</span>
          <strong>{repliedCount}</strong>
        </section>
        <section className="admin-card">
          <span>已经解决</span>
          <strong>{resolvedCount}</strong>
        </section>
      </div>

      <FeedbackAdminBoard initialTickets={tickets} />
    </AdminShell>
  );
}
