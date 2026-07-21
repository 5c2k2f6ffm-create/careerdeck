"use client";

import { TemplateCard } from "@/components/templates/template-card";
import type { ResumeTemplate } from "@/lib/template-schema";

const featuredFilter = { label: "精选上线", value: "featured" };

export function TemplateFilter({ templates }: { templates: ResumeTemplate[] }) {
  const visibleTemplates = templates.filter((template) => template.featured);

  return (
    <div>
      <div className="filter-bar" role="group" aria-label="简历模板筛选">
        <button className="filter-active" key={featuredFilter.value} type="button" aria-pressed="true">
          {featuredFilter.label}
        </button>
      </div>

      <p className="result-count" aria-live="polite">
        当前展示 {visibleTemplates.length} 款模板
      </p>

      <div className="template-grid">
        {visibleTemplates.map((template) => (
          <TemplateCard key={template.id} template={template} />
        ))}
      </div>
    </div>
  );
}