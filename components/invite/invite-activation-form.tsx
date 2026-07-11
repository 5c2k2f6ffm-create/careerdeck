"use client";

import { useEffect, useState } from "react";

type InviteStatus = {
  status: string;
  totalUses: number;
  usedUses: number;
  remainingUses: number;
  assignedName: string | null;
  activatedAt: string | null;
};

type StatusResponse = {
  invite: InviteStatus | null;
  databaseRequired?: boolean;
};

type SubmitState = "idle" | "loading" | "success" | "error";

function describeInvite(invite: InviteStatus | null, databaseRequired?: boolean) {
  if (databaseRequired) {
    return "邀请码系统需要数据库支持，配置 DATABASE_URL 后即可使用。";
  }

  if (!invite) {
    return "尚未激活邀请码。";
  }

  if (invite.status === "exhausted") {
    return "本邀请码的 3 次 AI 机会已使用完毕。";
  }

  if (invite.status === "active") {
    return `已激活，剩余 ${invite.remainingUses} 次 AI 机会。`;
  }

  return `当前状态：${invite.status}`;
}

export function InviteActivationForm() {
  const [state, setState] = useState<SubmitState>("idle");
  const [message, setMessage] = useState("正在读取邀请码状态...");
  const [invite, setInvite] = useState<InviteStatus | null>(null);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      const response = await fetch("/api/invite/status");
      const body = (await response.json().catch(() => null)) as StatusResponse | null;

      if (!active || !body) {
        return;
      }

      setInvite(body.invite);
      setMessage(describeInvite(body.invite, body.databaseRequired));
    }

    void loadStatus();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("loading");
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const code = String(formData.get("code") ?? "").trim();
    const response = await fetch("/api/invite/activate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    });
    const body = (await response.json().catch(() => null)) as
      | { invite?: InviteStatus; message?: string }
      | null;

    if (!response.ok || !body?.invite) {
      setState("error");
      setMessage(body?.message ?? "邀请码激活失败，请稍后重试。");
      return;
    }

    setState("success");
    setInvite(body.invite);
    setMessage(`激活成功，剩余 ${body.invite.remainingUses} 次。`);
    event.currentTarget.reset();
  }

  const remainingUses = invite?.remainingUses ?? 0;

  return (
    <section className="invite-card" aria-labelledby="invite-form-title">
      <div className="invite-status-row">
        <div>
          <p className="eyebrow">当前邀请码状态</p>
          <h2 id="invite-form-title">{invite?.status ?? "未激活"}</h2>
        </div>
        <strong>{remainingUses} 次</strong>
      </div>

      <p className="invite-message" aria-live="polite">
        {message}
      </p>

      <form className="invite-form" onSubmit={handleSubmit}>
        <label>
          邀请码
          <input
            name="code"
            type="text"
            inputMode="text"
            autoComplete="off"
            placeholder="CD-8F4K-92MX"
            maxLength={32}
            required
          />
        </label>
        <button className="button button-primary" type="submit" disabled={state === "loading"}>
          {state === "loading" ? "激活中..." : "激活邀请码"}
        </button>
      </form>

      {state === "error" ? <p className="invite-error">{message}</p> : null}
      {state === "success" ? <p className="invite-success">{message}</p> : null}

      <p className="invite-note">
        AI 次数由 CareerDeck 服务端和数据库记录，刷新页面或清除浏览器数据不会重置次数。
      </p>
    </section>
  );
}
