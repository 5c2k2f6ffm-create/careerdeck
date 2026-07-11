"use client";

import { useMemo, useState } from "react";

import { ResumeRenderer } from "@/features/resume-studio/resume-renderer";
import { createSampleResumeDraft } from "@/features/resume-studio/sample-draft";
import type {
  ResumeStudioDraft,
  ResumeStudioTemplate,
} from "@/features/resume-studio/types";

function updateDraftField(
  draft: ResumeStudioDraft,
  key: keyof Pick<
    ResumeStudioDraft,
    "name" | "headline" | "contact" | "summary" | "education"
  >,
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

export function ResumeStudio({
  template,
  templates,
}: {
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
    <div className="studio-shell">
      <section className="studio-editor-panel" aria-labelledby="studio-editor-title">
        <div>
          <p className="eyebrow">Resume Studio</p>
          <h2 id="studio-editor-title">制作简历</h2>
          <p>
            当前版本已经是独立制作模块。内容默认只在浏览器中编辑，后续可以在这里接入 skill 或 AI 优化。
          </p>
        </div>

        <label>
          模板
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
        </label>

        <div className="studio-form-grid">
          <label>
            姓名
            <input
              value={draft.name}
              onChange={(event) => setDraft(updateDraftField(draft, "name", event.target.value))}
            />
          </label>
          <label>
            标题
            <input
              value={draft.headline}
              onChange={(event) =>
                setDraft(updateDraftField(draft, "headline", event.target.value))
              }
            />
          </label>
        </div>

        <label>
          联系方式
          <input
            value={draft.contact}
            onChange={(event) => setDraft(updateDraftField(draft, "contact", event.target.value))}
          />
        </label>

        <label>
          个人简介
          <textarea
            rows={4}
            value={draft.summary}
            onChange={(event) => setDraft(updateDraftField(draft, "summary", event.target.value))}
          />
        </label>

        <label>
          教育经历
          <textarea
            rows={3}
            value={draft.education}
            onChange={(event) => setDraft(updateDraftField(draft, "education", event.target.value))}
          />
        </label>

        <label>
          实践经历要点
          <textarea
            rows={5}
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
        </label>

        <div className="studio-action-row">
          <button className="button button-secondary" type="button">
            本地保存
          </button>
          <button className="button button-secondary" type="button">
            导出 JSON
          </button>
          <button className="button button-primary" type="button">
            AI 优化入口
          </button>
        </div>
        <p className="studio-note">
          按钮入口已预留给后续保存、导出和 skill/AI 优化；当前先完成独立模块、实时编辑和模板渲染。
        </p>
      </section>

      <section className="studio-preview-panel" aria-labelledby="studio-preview-title">
        <div className="studio-preview-heading">
          <div>
            <p className="eyebrow">{selectedTemplate.name}</p>
            <h2 id="studio-preview-title">实时预览</h2>
          </div>
          <span>{selectedTemplate.layout}</span>
        </div>
        <ResumeRenderer draft={draft} template={selectedTemplate} />
      </section>
    </div>
  );
}
