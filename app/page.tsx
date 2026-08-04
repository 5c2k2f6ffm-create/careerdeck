import Image from "next/image";
import Link from "next/link";

import { TemplateCard } from "@/components/templates/template-card";
import { featuredResumeTemplates } from "@/data/resume-templates";

const productGuide = [
  {
    label: "基础制作",
    title: "模板、结构化编辑与实时预览",
    description: "选择模板后填写教育、实践、项目和技能等模块，编辑结果会同步显示在简历预览中。",
  },
  {
    label: "本地草稿",
    title: "自动保存，随时继续编辑",
    description: "编辑过的简历保存在当前浏览器，并出现在“我的简历”中，可继续编辑或删除。",
  },
  {
    label: "文件导出",
    title: "导出 PDF 或 Word 文件",
    description: "完成内容和版式调整后，可导出求职文件；Word 导出前会提示可能存在的排版差异。",
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="home-hero page-shell">
        <div className="home-hero-copy">
          <p className="eyebrow">CareerDeck 学生简历工具</p>
          <h1>免费完成简历，从模板开始</h1>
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

      <section className="section-shell page-shell home-product-guide">
        <div className="home-guide-heading">
          <div>
            <p className="eyebrow">使用说明</p>
            <h2>先完成简历，需要时再使用 AI。</h2>
          </div>
          <p>不输入邀请码，也可以使用模板、编辑、预览、本地保存和文件导出。邀请码用于开放 AI 经历润色与 JD 匹配。</p>
        </div>
        <div className="home-guide-grid">
          {productGuide.map((item, index) => (
            <article key={item.label}>
              <div className="home-guide-meta"><span>{String(index + 1).padStart(2, "0")}</span><strong>{item.label}</strong></div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </article>
          ))}
        </div>
        <div className="home-ai-access">
          <div>
            <span>邀请码开放</span>
            <h3>AI 经历润色与 JD 匹配</h3>
          </div>
          <p>验证邀请码后可按需调用 AI，使用次数按当前学生单独计算。</p>
          <Link className="button button-secondary" href="/invite">了解邀请码</Link>
        </div>
        <div className="home-storage-note">
          <div>
            <span>资料保存</span>
            <strong>简历草稿默认保存在当前浏览器。</strong>
          </div>
          <p>本地编辑、预览和导出不会自动把简历写入服务端数据库。使用 AI 时，当前功能所需文本会发送到服务端模型处理；邀请码使用记录和反馈工单由服务端保存。</p>
        </div>
      </section>
    </main>
  );
}
