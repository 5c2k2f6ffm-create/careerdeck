"use client";

import Link from "next/link";
import { useState } from "react";

type ActivationState = "idle" | "submitting" | "success" | "error";

type InviteActivationFormProps = {
  inviteGateRequired?: boolean;
};

export function InviteActivationForm({ inviteGateRequired = true }: InviteActivationFormProps) {
  const [state, setState] = useState<ActivationState>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/invite/activate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: String(formData.get("code") ?? "").trim() }),
    });
    const body = (await response.json().catch(() => null)) as { message?: string } | null;

    if (!response.ok) {
      setState("error");
      setMessage(body?.message ?? "邀请码验证失败，请稍后重试。");
      return;
    }

    setState("success");
    setMessage("邀请码验证成功，AI 功能已为你开放。");
  }

  if (!inviteGateRequired) {
    return (
      <section className="invite-card" aria-labelledby="invite-form-title">
        <p className="eyebrow">AI 使用权限</p>
        <h2 id="invite-form-title">当前无需输入邀请码</h2>
        <p className="invite-note">
          管理员已关闭邀请码校验。你可以直接进入简历编辑器，使用 AI 经历润色和 JD 匹配功能。
        </p>
        <Link className="button button-primary" href="/editor/new">
          直接使用 AI
        </Link>
        <Link className="text-link" href="/templates">先查看模板</Link>
      </section>
    );
  }

  return (
    <section className="invite-card" aria-labelledby="invite-form-title">
      <p className="eyebrow">试用权限</p>
      <h2 id="invite-form-title">输入邀请码，免费使用 AI</h2>
      <p className="invite-note">邀请码由管理员发放。验证通过后，你可以免费使用 AI 优化和 JD 匹配功能。</p>
      <form className="invite-form" onSubmit={handleSubmit}>
        <label>
          邀请码
          <input name="code" type="text" autoComplete="off" placeholder="例如 CD-8F4K-92MX" required />
        </label>
        <button className="button button-primary" type="submit" disabled={state === "submitting"}>
          {state === "submitting" ? "验证中" : "验证并开始使用"}
        </button>
      </form>
      {state === "success" ? (
        <div className="invite-success" role="status">
          <p>{message}</p>
          <Link className="text-link" href="/editor/new">进入简历编辑器</Link>
        </div>
      ) : null}
      {state === "error" ? <p className="invite-error" role="alert">{message}</p> : null}
      <Link className="text-link" href="/templates">先查看模板</Link>
    </section>
  );
}
