"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";

import { ResumeRenderer } from "@/features/resume-studio/resume-renderer";
import { createSampleResumeDraft } from "@/features/resume-studio/sample-draft";
import type {
  ResumeStudioDraft,
  ResumeStudioTemplate,
} from "@/features/resume-studio/types";

type EditableDraftKey = keyof Pick<
  ResumeStudioDraft,
  "name" | "headline" | "contact" | "summary" | "education"
>;

type StudioModule = {
  id: string;
  label: string;
  tone: "active" | "ready" | "planned";
};

const coreModules: StudioModule[] = [
  { id: "profile", label: "个人信息", tone: "active" },
  { id: "summary", label: "个人简介", tone: "ready" },
  { id: "education", label: "教育背景", tone: "ready" },
  { id: "experience", label: "实践经历", tone: "ready" },
  { id: "projects", label: "项目经历", tone: "ready" },
  { id: "skills", label: "技能证书", tone: "ready" },
];

const addableModules: StudioModule[] = [
  { id: "certificates", label: "资格证书", tone: "planned" },
  { id: "languages", label: "语言能力", tone: "planned" },
  { id: "portfolio", label: "作品链接", tone: "planned" },
  { id: "custom", label: "自定义模块", tone: "planned" },
];

function updateDraftField(
  draft: ResumeStudioDraft,
  key: EditableDraftKey,
  value: string,
): ResumeStudioDraft {
  return { ...draft, [key]: value };
}

function splitLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function StudioField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function ModuleList({ title, modules }: { title: string; modules: StudioModule[] }) {
  return (
    <div className="studio-module-group">
      <p>{title}</p>
      <div>
        {modules.map((module) => (
          <button className={`studio-module studio-module-${module.tone}`} key={module.id} type="button">
            <span aria-hidden="true">{module.tone === "planned" ? "+" : "·"}</span>
            {module.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function JdMatchDock() {
  return (
    <section className="studio-card studio-jd-dock" aria-labelledby="studio-jd-title">
      <div className="studio-card-heading">
        <div>
          <p className="studio-card-kicker">AI channel</p>
          <h3 id="studio-jd-title">JD 匹配</h3>
        </div>
        <span className="studio-pill">已预留</span>
      </div>
      <p>
        底层 API 已保留 <code>jd_match</code> 功能标识。当前先预留独立入口，后续接入新的 skill 或 JD 匹配服务时，只改这个模块，不影响简历编辑、模板渲染和导出流程。
      </p>
      <textarea
        aria-label="粘贴职位 JD"
        disabled
        placeholder="后续可在这里粘贴岗位 JD，生成匹配报告、关键词建议和经历优化方向。"
        rows={4}
      />
      <button className="button button-secondary" disabled type="button">
        等待接入 JD skill
      </button>
    </section>
  );
}

export function ResumeStudio({
  resumeTitle,
  template,
  templates,
}: {
  resumeTitle: string;
  template: ResumeStudioTemplate;
  templates: ResumeStudioTemplate[];
}) {
  const [selectedTemplateId, setSelectedTemplateId] = useState(template.id);
  const [draft, setDraft] = useState(() => createSampleResumeDraft(template.id));
  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === selectedTemplateId) ?? template,
    [selectedTemplateId, template, templates],
  );

  function handleTemplateChange(templateId: string) {
    setSelectedTemplateId(templateId);
    setDraft((current) => ({ ...current, templateId }));
  }

  return (
    <div className="studio-workbench">
      <header className="studio-topbar">
        <div className="studio-titlebar">
          <Link className="studio-back-link" href="/dashboard" aria-label="返回工作台">
            ←
          </Link>
          <div>
            <p>Resume Studio</p>
            <h1>{resumeTitle}</h1>
          </div>
          <span className="studio-save-state">本地编辑中</span>
        </div>

        <div className="studio-toolbar" aria-label="简历制作工具栏">
          <button type="button" aria-label="撤销">
            ↶
          </button>
          <button type="button" aria-label="重做">
            ↷
          </button>
          <button type="button">导出</button>
          <button type="button">导入</button>
          <button type="button">AI 优化</button>
          <button type="button">JD 匹配</button>
          <button type="button">主题</button>
          <button type="button">中文</button>
        </div>
      </header>

      <div className="studio-body editor-layout">
        <aside className="studio-sidebar" aria-label="简历模块">
          <div className="studio-sidebar-brand">
            <span className="brand-mark" aria-hidden="true">
              C
            </span>
            <strong>CareerDeck</strong>
          </div>
          <ModuleList title="简历模块" modules={coreModules} />
          <ModuleList title="添加模块" modules={addableModules} />
        </aside>

        <section className="studio-editor-panel" aria-labelledby="studio-editor-title">
          <div className="studio-editor-scroll">
            <section className="studio-card studio-card-profile" aria-labelledby="studio-editor-title">
              <div className="studio-card-heading">
                <div>
                  <p className="studio-card-kicker">当前模块</p>
                  <h2 id="studio-editor-title">个人信息</h2>
                </div>
                <span className="studio-card-action">可编辑</span>
              </div>

              <div className="studio-avatar-row">
                <div className="studio-avatar-placeholder" aria-hidden="true">
                  <span>照片</span>
                </div>
                <div className="studio-segmented" aria-label="照片形状">
                  <button type="button">圆形</button>
                  <button type="button">1寸照</button>
                </div>
              </div>

              <div className="studio-form-grid">
                <StudioField label="姓名">
                  <input
                    value={draft.name}
                    onChange={(event) => setDraft(updateDraftField(draft, "name", event.target.value))}
                  />
                </StudioField>
                <StudioField label="职位">
                  <input
                    value={draft.headline}
                    onChange={(event) =>
                      setDraft(updateDraftField(draft, "headline", event.target.value))
                    }
                  />
                </StudioField>
                <StudioField label="联系方式">
                  <input
                    value={draft.contact}
                    onChange={(event) =>
                      setDraft(updateDraftField(draft, "contact", event.target.value))
                    }
                  />
                </StudioField>
                <StudioField label="模板">
                  <select
                    value={selectedTemplateId}
                    onChange={(event) => handleTemplateChange(event.target.value)}
                  >
                    {templates.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </StudioField>
              </div>
            </section>

            <section className="studio-card" aria-labelledby="studio-summary-title">
              <div className="studio-card-heading">
                <h3 id="studio-summary-title">个人简介</h3>
                <button className="studio-icon-button" type="button" aria-label="优化个人简介">
                  AI
                </button>
              </div>
              <StudioField label="描述">
                <textarea
                  rows={5}
                  value={draft.summary}
                  onChange={(event) => setDraft(updateDraftField(draft, "summary", event.target.value))}
                />
              </StudioField>
            </section>

            <section className="studio-card" aria-labelledby="studio-education-title">
              <div className="studio-card-heading">
                <h3 id="studio-education-title">教育背景</h3>
                <span className="studio-card-action">1 条</span>
              </div>
              <StudioField label="学校、专业和时间">
                <textarea
                  rows={3}
                  value={draft.education}
                  onChange={(event) =>
                    setDraft(updateDraftField(draft, "education", event.target.value))
                  }
                />
              </StudioField>
            </section>

            <section className="studio-card" aria-labelledby="studio-experience-title">
              <div className="studio-card-heading">
                <h3 id="studio-experience-title">实践经历</h3>
                <button className="studio-icon-button" type="button" aria-label="添加实践经历">
                  +
                </button>
              </div>
              <div className="studio-form-grid">
                <StudioField label="角色">
                  <input value={draft.experiences[0]?.role ?? ""} readOnly />
                </StudioField>
                <StudioField label="组织">
                  <input value={draft.experiences[0]?.organization ?? ""} readOnly />
                </StudioField>
              </div>
              <StudioField label="经历要点">
                <textarea
                  rows={6}
                  value={draft.experiences[0]?.bullets.join("\n") ?? ""}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      experiences: current.experiences.map((experience, index) =>
                        index === 0
                          ? { ...experience, bullets: splitLines(event.target.value) }
                          : experience,
                      ),
                    }))
                  }
                />
              </StudioField>
            </section>

            <JdMatchDock />
          </div>
        </section>

        <section className="studio-preview-panel" aria-labelledby="studio-preview-title">
          <div className="studio-preview-heading">
            <div>
              <p>预览</p>
              <h2 id="studio-preview-title">{selectedTemplate.name}</h2>
            </div>
            <div className="studio-zoom-control" aria-label="预览缩放">
              <button type="button" aria-label="缩小预览">
                −
              </button>
              <span>80%</span>
              <button type="button" aria-label="放大预览">
                +
              </button>
            </div>
          </div>
          <div className="studio-paper-stage">
            <ResumeRenderer draft={draft} template={selectedTemplate} />
          </div>
        </section>
      </div>
    </div>
  );
}
