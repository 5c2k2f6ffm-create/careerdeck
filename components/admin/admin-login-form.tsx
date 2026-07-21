"use client";

import { useState } from "react";

export function AdminLoginForm() {
  const [state, setState] = useState<"idle" | "submitting" | "error">("idle");
  const [message, setMessage] = useState("");
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setState("submitting"); setMessage("");
    const code = String(new FormData(event.currentTarget).get("code") ?? "");
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    if (response.ok) { window.location.assign("/admin"); return; }
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    setState("error"); setMessage(body?.message ?? "管理员凭证无效。");
  }
  return <form className="admin-form" onSubmit={handleSubmit}>
    <label>管理员设备码<input name="code" type="password" autoComplete="off" placeholder="输入设备绑定码" required /></label>
    <button className="button button-primary" type="submit" disabled={state === "submitting"}>{state === "submitting" ? "验证中…" : "绑定此设备并进入后台"}</button>
    {state === "error" ? <p className="admin-form-error">{message}</p> : null}
  </form>;
}
