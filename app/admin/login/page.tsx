import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getAdminLoginMode } from "@/lib/admin/admin-session";

export const metadata: Metadata = { title: "管理员登录" };

export default function AdminLoginPage() {
  const loginMode = getAdminLoginMode();
  return <main className="admin-login-page"><section className="admin-login-panel">
    <p className="eyebrow">CareerDeck Admin</p><h1>管理员登录</h1>
    <p className="admin-muted">输入设备绑定码后，此浏览器会获得管理员会话。管理员设备码只应保存在你的服务端环境变量中。</p>
    <AdminLoginForm />
    <div className="admin-alert"><strong>配置状态</strong><span>{loginMode.reason}</span></div>
  </section></main>;
}
