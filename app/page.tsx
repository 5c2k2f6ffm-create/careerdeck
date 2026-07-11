import Image from "next/image";
import Link from "next/link";

import { TemplateCard } from "@/components/templates/template-card";
import { featuredResumeTemplates } from "@/data/resume-templates";

const freePrinciples = [
  "所有简历模板永久免费",
  "简历编辑、本地保存与导出永久免费",
  "AI 通过邀请码开放，次数用完只提示联系管理员",
];

const privacyPrinciples = [
  "默认不保存所有用户生成的简历资料",
  "只有用户主动选择云端保存时，才保存对应简历内容",
  "邀请码、AI 次数、反馈工单等安全记录由服务端数据库管理",
];

export default function HomePage() {
  return (
    <main>
      <section className="home-hero page-shell">
        <div className="home-hero-copy">
          <p className="eyebrow">CareerDeck 学生简历工具</p>
          <h1>免费完成简历，从模板开始。</h1>
          <p className="hero-description">
            选择适合校招、实习与升学申请的简历模板，整理经历并建立清晰的求职材料。核心模板、编辑、保存和导出功能始终免费。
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
          <h2>从清晰、可投递的版式开始。</h2>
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
          <h2>核心简历能力始终免费开放。</h2>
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

      <section className="section-shell page-shell">
        <div className="section-heading">
          <p className="eyebrow">资料保存原则</p>
          <h2>默认不保存所有用户生成的简历资料。</h2>
          <p>
            CareerDeck 只保存完成特定功能所必需的最少信息。学生可以本地编辑和导出简历；只有主动选择云端保存、提交反馈或使用邀请码/AI 功能时，服务端才保存对应的必要记录。
          </p>
        </div>
        <div className="principle-grid">
          {privacyPrinciples.map((principle, index) => (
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
