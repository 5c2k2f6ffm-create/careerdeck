import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>CareerDeck · 面向学生的免费简历工具</p>
      <Link href="/licenses">第三方许可</Link>
    </footer>
  );
}
