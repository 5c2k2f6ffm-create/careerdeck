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
        <h1>选择适合投递场景的简历结构</h1>
        <p>模板只区分内容组织和视觉结构，不设置付费模板或导出限制。</p>
      </header>
      <TemplateFilter templates={resumeTemplates} />
    </main>
  );
}
