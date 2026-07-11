import type { Metadata } from "next";

import { getAdminLoginMode } from "@/lib/admin/admin-session";

export const metadata: Metadata = {
  title: "管理员登录",
};

export default function AdminLoginPage() {
  const loginMode = getAdminLoginMode();

  return (
    <main className="admin-login-page">
      <section className="admin-login-panel">
        <p className="eyebrow">CareerDeck Admin</p>
        <h1>管理员登录</h1>
        <p className="admin-muted">
          管理员后台不接受学生邀请码登录。Owner 账号需要通过服务端环境变量配置。
        </p>

        <form className="admin-form" action="/api/admin/login" method="post">
          <label>
            邮箱
            <input name="email" type="email" autoComplete="email" />
          </label>
          <label>
            密码
            <input name="password" type="password" autoComplete="current-password" />
          </label>
          <button className="button button-primary" type="submit">
            登录
          </button>
        </form>

        <div className="admin-alert">
          <strong>配置状态</strong>
          <span>{loginMode.reason}</span>
        </div>
      </section>
    </main>
  );
}
