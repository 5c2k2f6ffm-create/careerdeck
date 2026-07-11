import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { FeedbackAdminBoard } from "@/components/admin/feedback-admin-board";
import { requireAdminPage } from "@/lib/admin/require-admin-page";
import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import {
  filterAdminFeedbackTickets,
  type FeedbackAdminFilters,
} from "@/lib/feedback/feedback-admin-filters";
import { listAdminFeedbackTickets, type FeedbackDb } from "@/lib/feedback/feedback-store";

export const metadata: Metadata = {
  title: "学生反馈",
};

type AdminFeedbackPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const feedbackStatusOptions = ["", "pending", "reviewing", "replied", "resolved", "closed"];
const feedbackTypeOptions = ["", "feature", "usage", "bug", "ai_result", "template", "privacy", "other"];

function firstSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function buildExportHref(filters: FeedbackAdminFilters) {
  const params = new URLSearchParams({ format: "csv" });

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.type) {
    params.set("type", filters.type);
  }

  if (filters.q) {
    params.set("q", filters.q);
  }

  return `/api/admin/feedback?${params.toString()}`;
}

export default async function AdminFeedbackPage({ searchParams }: AdminFeedbackPageProps = {}) {
  await requireAdminPage();

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const filters: FeedbackAdminFilters = {
    status: firstSearchParam(resolvedSearchParams.status),
    type: firstSearchParam(resolvedSearchParams.type),
    q: firstSearchParam(resolvedSearchParams.q),
  };
  const db = getDb() as FeedbackDb | null;
  const database = getDatabaseStatus();
  const tickets = await listAdminFeedbackTickets(db);
  const filteredTickets = filterAdminFeedbackTickets(tickets, filters);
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
        <a className="button button-secondary" href={buildExportHref(filters)}>
          导出 CSV
        </a>
      </div>

      <form className="admin-filter-form" method="get">
        <label>
          状态
          <select name="status" defaultValue={filters.status ?? ""}>
            {feedbackStatusOptions.map((status) => (
              <option key={status || "all-status"} value={status}>
                {status || "全部状态"}
              </option>
            ))}
          </select>
        </label>
        <label>
          类型
          <select name="type" defaultValue={filters.type ?? ""}>
            {feedbackTypeOptions.map((type) => (
              <option key={type || "all-type"} value={type}>
                {type || "全部类型"}
              </option>
            ))}
          </select>
        </label>
        <label>
          搜索
          <input
            name="q"
            type="search"
            defaultValue={filters.q ?? ""}
            placeholder="编号、标题、内容、备注"
          />
        </label>
        <button className="button button-primary" type="submit">
          筛选
        </button>
      </form>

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

      <FeedbackAdminBoard initialTickets={filteredTickets} />
    </AdminShell>
  );
}
