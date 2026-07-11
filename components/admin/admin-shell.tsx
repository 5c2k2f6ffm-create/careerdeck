import Link from "next/link";
import type { ReactNode } from "react";

const adminNavigation = [
  { href: "/admin", label: "总览" },
  { href: "/admin/invite-codes", label: "邀请码管理" },
  { href: "/admin/ai-usage", label: "AI 使用记录" },
  { href: "/admin/feedback", label: "学生反馈" },
  { href: "/admin/settings", label: "系统设置" },
];

export function AdminShell({
  eyebrow,
  title,
  children,
}: Readonly<{
  eyebrow: string;
  title: string;
  children: ReactNode;
}>) {
  return (
    <main className="admin-shell">
      <aside className="admin-sidebar" aria-label="管理员导航">
        <Link className="admin-brand" href="/admin">
          CareerDeck Admin
        </Link>
        <nav className="admin-nav">
          {adminNavigation.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <section className="admin-main">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  );
}
