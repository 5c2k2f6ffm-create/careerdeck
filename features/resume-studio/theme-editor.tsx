import type { ResumeStudioAppearance, ResumeStudioTemplate } from "@/features/resume-studio/types";

export const resumeThemePresets = [
  { id: "classic-blue", label: "经典蓝", accentColor: "#1f4ea8", headingColor: "#111827", bodyColor: "#4b5563" },
  { id: "medical-teal", label: "医疗青绿", accentColor: "#0f766e", headingColor: "#134e4a", bodyColor: "#475569" },
  { id: "academic-navy", label: "学术深蓝", accentColor: "#1e3a5f", headingColor: "#172554", bodyColor: "#475569" },
  { id: "graphite", label: "墨黑灰", accentColor: "#374151", headingColor: "#111827", bodyColor: "#4b5563" },
  { id: "forest", label: "森林绿", accentColor: "#2f6b4f", headingColor: "#163b2a", bodyColor: "#49615c" },
  { id: "burgundy", label: "酒红", accentColor: "#8f3044", headingColor: "#4c1622", bodyColor: "#62444a" },
  { id: "warm-brown", label: "暖棕", accentColor: "#9f5f46", headingColor: "#3f251c", bodyColor: "#6b4b3c" },
  { id: "slate", label: "极简灰", accentColor: "#52606d", headingColor: "#202936", bodyColor: "#5d6876" },
] as const;

export function ThemeEditor({
  appearance,
  templates,
  selectedTemplateId,
  onAppearanceChange,
  onTemplateChange,
  onClose,
}: {
  appearance: ResumeStudioAppearance;
  templates: ResumeStudioTemplate[];
  selectedTemplateId: string;
  onAppearanceChange: (patch: Partial<ResumeStudioAppearance>) => void;
  onTemplateChange: (templateId: string) => void;
  onClose: () => void;
}) {
  return (
    <aside className="studio-theme-panel" aria-label="主题编辑">
      <div className="studio-theme-heading">
        <div><p>实时调整</p><h2>主题编辑</h2></div>
        <button aria-label="关闭主题编辑" onClick={onClose} type="button">×</button>
      </div>
      <section className="studio-theme-section" aria-labelledby="theme-template-title">
        <h3 id="theme-template-title">模板</h3>
        <div className="studio-theme-template-grid">
          {templates.map((template) => (
            <button
              aria-pressed={selectedTemplateId === template.id}
              className="studio-theme-template"
              key={template.id}
              onClick={() => onTemplateChange(template.id)}
              type="button"
            >
              <span className={`studio-theme-thumb studio-theme-thumb-${template.theme}`} aria-hidden="true" />
              <span>{template.name}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="studio-theme-section" aria-labelledby="theme-preset-title">
        <h3 id="theme-preset-title">预设主题</h3>
        <div className="studio-theme-preset-grid">
          {resumeThemePresets.map((preset) => (
            <button
              aria-label={`应用${preset.label}主题`}
              className="studio-theme-preset"
              key={preset.id}
              onClick={() => onAppearanceChange(preset)}
              type="button"
            >
              <span><i style={{ backgroundColor: preset.accentColor }} /><i style={{ backgroundColor: preset.headingColor }} /><i style={{ backgroundColor: preset.bodyColor }} /></span>
              {preset.label}
            </button>
          ))}
        </div>
      </section>
      <section className="studio-theme-section" aria-labelledby="theme-color-title">
        <h3 id="theme-color-title">颜色</h3>
        <div className="studio-theme-color-grid">
          <label>主色<input aria-label="主色" type="color" value={appearance.accentColor} onChange={(event) => onAppearanceChange({ accentColor: event.target.value })} /></label>
          <label>标题色<input aria-label="标题色" type="color" value={appearance.headingColor} onChange={(event) => onAppearanceChange({ headingColor: event.target.value })} /></label>
          <label>正文色<input aria-label="正文色" type="color" value={appearance.bodyColor} onChange={(event) => onAppearanceChange({ bodyColor: event.target.value })} /></label>
        </div>
      </section>
      <section className="studio-theme-section" aria-labelledby="theme-type-title">
        <h3 id="theme-type-title">字体排版</h3>
        <label className="studio-theme-control">字体
          <select aria-label="字体" value={appearance.fontFamily} onChange={(event) => onAppearanceChange({ fontFamily: event.target.value as ResumeStudioAppearance["fontFamily"] })}>
            <option value="microsoft-yahei">微软雅黑</option>
            <option value="source-han">思源黑体</option>
            <option value="inter">Inter / Arial</option>
          </select>
        </label>
        <div className="studio-theme-segmented" aria-label="字号">
          {(["small", "medium", "large"] as const).map((size) => <button aria-pressed={appearance.fontScale === size} key={size} onClick={() => onAppearanceChange({ fontScale: size })} type="button">{size === "small" ? "小" : size === "medium" ? "中" : "大"}</button>)}
        </div>
        <label className="studio-theme-range">行间距 <output>{appearance.lineHeight.toFixed(1)}</output><input aria-label="行间距" type="range" min="1.15" max="1.7" step="0.05" value={appearance.lineHeight} onChange={(event) => onAppearanceChange({ lineHeight: Number(event.target.value) })} /></label>
      </section>
      <section className="studio-theme-section" aria-labelledby="theme-spacing-title">
        <h3 id="theme-spacing-title">间距</h3>
        <label className="studio-theme-range">模块间距 <output>{appearance.sectionGap}pt</output><input aria-label="模块间距" type="range" min="4" max="20" step="1" value={appearance.sectionGap} onChange={(event) => onAppearanceChange({ sectionGap: Number(event.target.value) })} /></label>
        <label className="studio-theme-range">页边距 <output>{appearance.pageMargin}mm</output><input aria-label="页边距" type="range" min="10" max="24" step="1" value={appearance.pageMargin} onChange={(event) => onAppearanceChange({ pageMargin: Number(event.target.value) })} /></label>
        <div className="studio-theme-segmented" aria-label="边框">
          <button aria-pressed={appearance.borderStyle === "hairline"} onClick={() => onAppearanceChange({ borderStyle: "hairline" })} type="button">细线</button>
          <button aria-pressed={appearance.borderStyle === "none"} onClick={() => onAppearanceChange({ borderStyle: "none" })} type="button">无边框</button>
        </div>
      </section>
      <section className="studio-theme-section" aria-labelledby="theme-border-title">
        <h3 id="theme-border-title">边框与宽度</h3>
        <label className="studio-theme-control">内容框宽度
          <select aria-label="内容框宽度" value={appearance.contentWidth} onChange={(event) => onAppearanceChange({ contentWidth: event.target.value as ResumeStudioAppearance["contentWidth"] })}>
            <option value="fit">适配文字</option>
            <option value="compact">紧凑</option>
            <option value="full">内容区宽度</option>
          </select>
        </label>
        <div className="studio-theme-segmented" aria-label="圆角">
          {(["small", "standard", "pill"] as const).map((radius) => <button aria-pressed={appearance.borderRadius === radius} key={radius} onClick={() => onAppearanceChange({ borderRadius: radius })} type="button">{radius === "small" ? "小圆角" : radius === "standard" ? "标准" : "胶囊"}</button>)}
        </div>
      </section>
    </aside>
  );
}
