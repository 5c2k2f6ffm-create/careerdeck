import type { ResumeTemplate } from "@/lib/template-schema";

function resolvePreviewParts(preview: string) {
  const themes = ["ink", "blue", "graphite", "warm", "green"];
  const theme = themes.find((item) => preview.endsWith(`-${item}`)) ?? "ink";
  const layout = preview.endsWith(`-${theme}`)
    ? preview.slice(0, -(theme.length + 1))
    : "single-column";

  return { layout, theme };
}

export function ResumeTemplatePreview({
  template,
  compact = false,
}: {
  template: ResumeTemplate;
  compact?: boolean;
}) {
  const { layout, theme } = resolvePreviewParts(template.preview);

  return (
    <div
      className={[
        "studio-template-preview",
        `studio-template-preview-${layout}`,
        `studio-template-preview-${theme}`,
        `studio-template-preview-template-${template.id}`,
        compact ? "studio-template-preview-compact" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={`${template.name}模板预览`}
    >
      <div className="studio-preview-header">
        <span />
        <strong />
      </div>
      <div className="studio-preview-body">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="studio-preview-aside">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
