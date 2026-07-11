"use client";

import { useState } from "react";

type FeedbackTicket = {
  ticketNumber: string;
  type: string;
  title: string;
  content: string;
  contact: string | null;
  relatedPage: string | null;
  status: string;
  priority: string;
  createdAt: string | null;
  updatedAt: string | null;
  replies: {
    id: string;
    authorType: string;
    content: string;
    createdAt: string | null;
  }[];
};

type LookupResponse = {
  ticket?: FeedbackTicket;
  message?: string;
};

export function FeedbackLookup({ ticketNumber }: Readonly<{ ticketNumber: string }>) {
  const [lookupToken, setLookupToken] = useState("");
  const [ticket, setTicket] = useState<FeedbackTicket | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setTicket(null);
    setMessage("");

    const response = await fetch(
      `/api/feedback/${encodeURIComponent(ticketNumber)}?lookupToken=${encodeURIComponent(
        lookupToken,
      )}`,
    );
    const body = (await response.json().catch(() => null)) as LookupResponse | null;

    setLoading(false);

    if (!response.ok || !body?.ticket) {
      setMessage(body?.message ?? "未找到反馈记录，请检查编号和查询凭证。");
      return;
    }

    setTicket(body.ticket);
  }

  return (
    <section className="feedback-card">
      <div>
        <p className="eyebrow">反馈编号</p>
        <h1>{ticketNumber}</h1>
        <p>请输入提交成功时返回的查询凭证。学生看不到管理员内部备注，也看不到其他同学的反馈。</p>
      </div>

      <form className="feedback-form feedback-lookup-form" onSubmit={handleSubmit}>
        <label>
          查询凭证
          <input
            type="text"
            value={lookupToken}
            onChange={(event) => setLookupToken(event.target.value.toUpperCase())}
            required
          />
        </label>
        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? "查询中" : "查看反馈"}
        </button>
      </form>

      {message ? <p className="feedback-error">{message}</p> : null}

      {ticket ? (
        <article className="feedback-ticket">
          <div className="feedback-ticket-heading">
            <div>
              <span className="status-label">{ticket.type}</span>
              <h2>{ticket.title}</h2>
            </div>
            <strong>{ticket.status}</strong>
          </div>
          <p>{ticket.content}</p>
          <dl>
            <div>
              <dt>优先级</dt>
              <dd>{ticket.priority}</dd>
            </div>
            <div>
              <dt>相关页面</dt>
              <dd>{ticket.relatedPage ?? "未填写"}</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{ticket.updatedAt ? new Date(ticket.updatedAt).toLocaleString("zh-CN") : "暂无"}</dd>
            </div>
          </dl>
          <div className="feedback-replies">
            <h3>管理员回复</h3>
            {ticket.replies.length ? (
              ticket.replies.map((reply) => (
                <div key={reply.id} className="feedback-reply">
                  <strong>{reply.authorType === "admin" ? "管理员" : "学生"}</strong>
                  <p>{reply.content}</p>
                  <span>
                    {reply.createdAt ? new Date(reply.createdAt).toLocaleString("zh-CN") : ""}
                  </span>
                </div>
              ))
            ) : (
              <p>暂时还没有公开回复。</p>
            )}
          </div>
        </article>
      ) : null}
    </section>
  );
}
