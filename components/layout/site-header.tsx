import Link from "next/link";

const navigation = [
  { href: "/templates", label: "模板库" },
  { href: "/dashboard", label: "我的简历" },
  { href: "/invite", label: "邀请码" },
  { href: "/feedback", label: "反馈" },
];

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="CareerDeck 首页">
        <span className="brand-mark" aria-hidden="true">
          C
        </span>
        <span className="brand-wordmark">CareerDeck</span>
      </Link>

      <nav className="site-navigation" aria-label="学生端主导航">
        {navigation.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>

      <Link className="button button-primary header-action" href="/editor/new">
        新建简历 <span aria-hidden="true">↗</span>
      </Link>
    </header>
  );
}
