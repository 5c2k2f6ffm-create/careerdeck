"use client";

import { useMemo, useState } from "react";

import { TemplateCard } from "@/components/templates/template-card";
import type {
  ResumeTemplate,
  TemplateCategory,
} from "@/lib/template-schema";

type FilterValue = "featured" | "all" | TemplateCategory;

const filters: Array<{ label: string; value: FilterValue }> = [
  { label: "精选上线", value: "featured" },
  { label: "ATS / 通用", value: "core" },
  { label: "校招 / 学术", value: "campus" },
  { label: "技术 / 产品", value: "tech" },
  { label: "商务 / 行业", value: "business" },
  { label: "设计 / 创意", value: "creative" },
  { label: "版式结构", value: "layout" },
  { label: "全部模板", value: "all" },
];

export function TemplateFilter({ templates }: { templates: ResumeTemplate[] }) {
  const [activeFilter, setActiveFilter] = useState<FilterValue>("featured");

  const visibleTemplates = useMemo(() => {
    if (activeFilter === "all") {
      return templates;
    }

    if (activeFilter === "featured") {
      return templates.filter((template) => template.featured);
    }

    return templates.filter((template) => template.category === activeFilter);
  }, [activeFilter, templates]);

  return (
    <div>
      <div className="filter-bar" role="group" aria-label="简历模板筛选">
        {filters.map((filter) => {
          const isActive = filter.value === activeFilter;

          return (
            <button
              className={isActive ? "filter-active" : ""}
              key={filter.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveFilter(filter.value)}
            >
              {filter.label}
            </button>
          );
        })}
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
