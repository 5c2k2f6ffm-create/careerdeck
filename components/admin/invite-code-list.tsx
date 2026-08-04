"use client";

import { useEffect, useState } from "react";

type InviteCodeRow = {
  id: string;
  codePreview: string;
  status: string;
  remainingUses: number;
  totalUses: number;
  usedUsers: number;
  maxUsers: number;
};

export function InviteCodeList() {
  const [rows, setRows] = useState<InviteCodeRow[]>([]);
  const [message, setMessage] = useState("");

  async function loadRows() {
    try {
      const response = await fetch("/api/admin/invite-codes");
      const body = (await response.json().catch(() => null)) as { inviteCodes?: InviteCodeRow[] } | null;
      setRows(body?.inviteCodes ?? []);
    } catch {
      setRows([]);
    }
  }

  useEffect(() => {
    let cancelled = false;

    void fetch("/api/admin/invite-codes")
      .then((response) => response.json().catch(() => null))
      .then((body: { inviteCodes?: InviteCodeRow[] } | null) => {
        if (!cancelled) setRows(body?.inviteCodes ?? []);
      })
      .catch(() => {
        if (!cancelled) setRows([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function disableCode(id: string) {
    setMessage("");
    const response = await fetch("/api/admin/invite-codes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "disable" }),
    });
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    setMessage(response.ok ? body?.message ?? "邀请码已停用。" : body?.message ?? "停用失败，请确认管理员会话仍然有效。");
    if (response.ok) await loadRows();
  }

  return (
    <section className="admin-code-list" aria-labelledby="invite-code-list-title">
      <div>
        <h2 id="invite-code-list-title">现有邀请码</h2>
        <p>重新设置时，先停用旧码，再生成新的邀请码。停用后旧码不能再激活或使用 AI。</p>
      </div>
      {message ? <p className="admin-status-ok" role="status">{message}</p> : null}
      {rows.length === 0 ? (
        <p className="admin-muted">暂无已持久化邀请码。请先生成一个邀请码。</p>
      ) : (
        <ul className="admin-code-list-items">
          {rows.map((row) => (
            <li key={row.id}>
              <div>
                <code>{row.codePreview}</code>
                <span>{row.status} · 已用学生 {row.usedUsers}/{row.maxUsers} · 每人 AI {row.totalUses} 次</span>
              </div>
              {row.status === "unused" || row.status === "active" ? (
                <button className="button button-secondary" type="button" onClick={() => void disableCode(row.id)}>
                  停用
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
