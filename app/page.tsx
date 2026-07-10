import Image from "next/image";
import Link from "next/link";

import { TemplateCard } from "@/components/templates/template-card";
import { featuredResumeTemplates } from "@/data/resume-templates";

const freePrinciples = [
  "所有简历模板永久免费",
  "简历编辑与保存永久免费",
  "PDF、DOCX 和 JSON 导出永久免费",
];

export default function HomePage() {
  return (
    <main>
      <section className="home-hero page-shell">
        <div className="home-hero-copy">
          <p className="eyebrow">CareerDeck 学生简历工具</p>
          <h1>免费完成简历，从模板开始</h1>
          <p className="hero-description">
            选择适合校招、实习与升学申请的简历模板，整理经历并建立清晰的求职材料。
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/dashboard">
              进入工作台
            </Link>
            <Link className="button button-secondary" href="/templates">
              浏览模板
            </Link>
          </div>
        </div>
        <Image
          className="home-hero-image"
          src="/careerdeck-hero.png"
          alt="CareerDeck 简历工作区预览"
          width={3840}
          height={2160}
          sizes="(max-width: 900px) calc(100vw - 40px), 48vw"
          preload
        />
      </section>

      <section className="section-shell page-shell">
        <div className="section-heading">
          <p className="eyebrow">精选模板</p>
          <h2>从清晰、可投递的版式开始</h2>
        </div>
        <div className="template-grid template-grid-featured">
          {featuredResumeTemplates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      </section>

      <section className="section-shell page-shell">
        <div className="section-heading">
          <p className="eyebrow">始终免费</p>
          <h2>核心简历能力不设置付费门槛</h2>
        </div>
        <div className="principle-grid">
          {freePrinciples.map((principle, index) => (
            <article key={principle}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{principle}</strong>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
