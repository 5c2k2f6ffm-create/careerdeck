"use client";

import { useState } from "react";

type AdminFeedbackTicket = {
  id: string;
  ticketNumber: string;
  type: string;
  title: string;
  content: string;
  contact: string | null;
  relatedPage: string | null;
  resumeId: string | null;
  aiUsageRecordId: string | null;
  status: string;
  priority: string;
  internalNote: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  resolvedAt: string | null;
};

const statusOptions = ["pending", "reviewing", "replied", "resolved", "closed"];
const priorityOptions = ["low", "normal", "high", "urgent"];

export function FeedbackAdminBoard({
  initialTickets,
}: Readonly<{
  initialTickets: AdminFeedbackTicket[];
}>) {
  const [tickets, setTickets] = useState(initialTickets);
  const [message, setMessage] = useState("");

  async function handleSubmit(ticketId: string, form: HTMLFormElement) {
    setMessage("");
    const formData = new FormData(form);
    const response = await fetch(`/api/admin/feedback/${ticketId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        status: String(formData.get("status") ?? ""),
        priority: String(formData.get("priority") ?? ""),
        internalNote: String(formData.get("internalNote") ?? ""),
        reply: String(formData.get("reply") ?? ""),
      }),
    });
    const body = (await response.json().catch(() => null)) as
      | { ticket?: AdminFeedbackTicket; error?: string }
      | null;

    if (!response.ok || !body?.ticket) {
      setMessage(body?.error ?? "更新失败，请确认管理员会话仍然有效。");
      return;
    }

    setTickets((current) =>
      current.map((ticket) => (ticket.id === ticketId ? body.ticket ?? ticket : ticket)),
    );
    form.reset();
    setMessage("反馈已更新。");
  }

  if (!tickets.length) {
    return <div className="admin-panel">当前筛选条件下暂无学生反馈。</div>;
  }

  return (
    <div className="admin-feedback-board">
      {message ? <p className="admin-status-ok">{message}</p> : null}
      {tickets.map((ticket) => (
        <article key={ticket.id} className="admin-feedback-ticket">
          <div className="admin-feedback-ticket-main">
            <div>
              <span className="status-label">
                {ticket.ticketNumber} · {ticket.type}
              </span>
              <h2>{ticket.title}</h2>
              <p>{ticket.content}</p>
            </div>
            <dl>
              <div>
                <dt>状态</dt>
                <dd>{ticket.status}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{ticket.priority}</dd>
              </div>
              <div>
                <dt>联系方式</dt>
                <dd>{ticket.contact ?? "未填写"}</dd>
              </div>
              <div>
                <dt>相关页面</dt>
                <dd>{ticket.relatedPage ?? "未记录"}</dd>
              </div>
              <div>
                <dt>简历 ID</dt>
                <dd>{ticket.resumeId ?? "未关联"}</dd>
              </div>
              <div>
                <dt>AI 记录</dt>
                <dd>{ticket.aiUsageRecordId ?? "未关联"}</dd>
              </div>
            </dl>
          </div>

          <form
            className="admin-feedback-form"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit(ticket.id, event.currentTarget);
            }}
          >
            <label>
              状态
              <select name="status" defaultValue={ticket.status}>
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <label>
              优先级
              <select name="priority" defaultValue={ticket.priority}>
                {priorityOptions.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>
            <label>
              内部备注
              <textarea name="internalNote" defaultValue={ticket.internalNote ?? ""} rows={3} />
            </label>
            <label>
              回复学生
              <textarea name="reply" rows={3} />
            </label>
            <button className="button button-primary" type="submit">
              保存处理结果
            </button>
          </form>
        </article>
      ))}
    </div>
  );
}
