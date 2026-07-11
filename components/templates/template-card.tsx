import Link from "next/link";

import { ResumeTemplatePreview } from "@/features/resume-studio/template-preview";
import type { ResumeTemplate } from "@/lib/template-schema";

export function TemplateCard({ template }: { template: ResumeTemplate }) {
  return (
    <article className="template-card">
      <ResumeTemplatePreview template={template} compact />

      <div className="template-card-copy">
        <div className="template-card-heading">
          <strong>{template.name}</strong>
          <span className="status-label">
            {template.status === "live" ? "可使用" : "规划中"}
          </span>
        </div>
        <p>{template.description}</p>
      </div>

      {template.status === "live" ? (
        <Link
          className="text-link"
          href={`/editor/new?template=${template.id}`}
          aria-label={`使用${template.name}模板`}
        >
          使用模板
        </Link>
      ) : null}
    </article>
  );
}
