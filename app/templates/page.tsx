import type { Metadata } from "next";

import { TemplateFilter } from "@/components/templates/template-filter";
import { featuredResumeTemplates } from "@/data/resume-templates";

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
          当前仅开放五个精选上线模板，均可直接进入制作页并实时预览。
        </p>
      </header>
      <TemplateFilter templates={featuredResumeTemplates} />
    </main>
  );
}
