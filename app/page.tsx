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
      <div className="home-hero-band">
        <section className="home-hero page-shell">
          <div className="home-hero-copy">
            <p className="home-hero-badge"><span aria-hidden="true" />面向学生的免费简历工作台</p>
            <h1>让你的经历，<br /><span>清晰地被看见。</span></h1>
            <p className="hero-description">
              从合适的模板开始，把教育、实践和项目整理成一份真正可以投递的简历。
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/editor/new">
                开始制作简历 <span aria-hidden="true">→</span>
              </Link>
              <Link className="button button-secondary" href="/templates">
                浏览模板
              </Link>
            </div>
            <ul className="home-hero-benefits" aria-label="简历制作功能">
              <li>实时预览</li><li>本地自动保存</li><li>免费导出</li>
            </ul>
          </div>
          <div className="home-studio-showcase" role="img" aria-label="CareerDeck 三栏简历编辑和实时预览界面示意图">
            <div className="home-studio-window" aria-hidden="true">
              <div className="home-studio-windowbar">
                <span className="home-studio-dots"><i /><i /><i /></span>
                <span>CareerDeck Studio · 编辑与预览</span>
                <span className="home-studio-export">PDF 导出 ↗</span>
              </div>
              <div className="home-studio-workspace">
                <div className="home-studio-sidebar">
                  <strong>简历模块</strong>
                  <span className="active">个人信息</span>
                  <span>教育背景</span><span>实践经历</span><span>项目经历</span><span>技能证书</span>
                </div>
                <div className="home-studio-fields">
                  <strong>个人信息</strong>
                  <span className="home-studio-field-label" /><span className="home-studio-field" />
                  <span className="home-studio-field-label" /><span className="home-studio-field short" />
                  <span className="home-studio-field-label" /><span className="home-studio-field" />
                  <span className="home-studio-field-label" /><span className="home-studio-field short" />
                  <span className="home-studio-field-label" /><span className="home-studio-field" />
                </div>
                <div className="home-studio-preview">
                  <div className="home-studio-paper">
                    <strong>林同学</strong><em>应届毕业生 · 产品与数据方向</em>
                    <span className="home-studio-contact">chengdu@example.com　·　成都　·　138 ···· 0000</span>
                    <div className="home-studio-paper-section"><b>教育背景</b><i className="long" /><i /><i className="medium" /></div>
                    <div className="home-studio-paper-section"><b>项目经历</b><i className="medium" /><i className="long" /><i className="short" /></div>
                    <div className="home-studio-paper-section"><b>实践经历</b><i /><i className="medium" /><i className="short" /></div>
                    <div className="home-studio-paper-section"><b>技能</b><i className="medium" /></div>
                  </div>
                </div>
              </div>
            </div>
            <span className="home-studio-toast" aria-hidden="true"><i />内容变化，预览同步更新</span>
          </div>
        </section>
      </div>

      <section className="home-template-section">
        <div className="section-shell page-shell">
        <div className="section-heading">
          <p className="eyebrow">SELECTED TEMPLATES</p>
          <h2>从适合你的版式开始。</h2>
        </div>
        <div className="template-grid template-grid-featured">
          {featuredResumeTemplates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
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
