import type { Metadata } from "next";

import { TemplateFilter } from "@/components/templates/template-filter";
import { resumeTemplates } from "@/data/resume-templates";

export const metadata: Metadata = {
  title: "简历模板库",
};

export default function TemplatesPage() {
  return (
    <main className="page-shell route-page">
      <header className="route-heading">
        <p className="eyebrow">简历模板库</p>
        <h1>选择真实可预览、可进入制作流程的简历结构。</h1>
        <p>
          模板现在由独立 Resume Studio 模块管理。已上线模板可以直接进入制作页；规划模板展示方向，后续可逐步补成完整 renderer。
        </p>
      </header>
      <TemplateFilter templates={resumeTemplates} />
    </main>
  );
}
