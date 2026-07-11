"use client";

import { useState } from "react";

type LoginState = "idle" | "submitting" | "error";

export function AdminLoginForm() {
  const [state, setState] = useState<LoginState>("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");
    setMessage("");

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: String(formData.get("email") ?? ""),
        password: String(formData.get("password") ?? ""),
      }),
    });

    if (response.ok) {
      window.location.assign("/admin");
      return;
    }

    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    setState("error");
    setMessage(body?.message ?? "登录失败，请检查管理员凭证。");
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <label>
        邮箱
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        密码
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className="button button-primary" type="submit" disabled={state === "submitting"}>
        {state === "submitting" ? "登录中" : "登录"}
      </button>
      {state === "error" ? <p className="admin-form-error">{message}</p> : null}
    </form>
  );
}
