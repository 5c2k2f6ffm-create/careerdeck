"use client";

import { useMemo, useState } from "react";

import {
  parseResumeImportResult,
  summarizeResumeImportDraft,
  type ResumeImportDraft,
} from "@/features/resume-studio/resume-import";

type ResumeImportDialogProps = {
  onApply: (draft: ResumeImportDraft) => void;
  onClose: () => void;
  resumeId?: string;
};

function compact(values: Array<string | undefined>) {
  return values.map((value) => value?.trim()).filter((value): value is string => Boolean(value));
}

function PreviewBlock({
  descriptionLabel,
  description,
  highlights,
  subtitle,
  title,
}: {
  descriptionLabel: string;
  description?: string;
  highlights?: string[];
  subtitle?: string;
  title: string;
}) {
  const visibleHighlights = highlights?.filter(Boolean) ?? [];
  return (
    <article className="studio-import-preview-card">
      <div>
        <strong>{title}</strong>
        {subtitle ? <span>{subtitle}</span> : null}
      </div>
      {description ? (
        <p><b>{descriptionLabel}</b>{description}</p>
      ) : null}
      {visibleHighlights.length ? (
        <div>
          <b>补充要点</b>
          <ul>
            {visibleHighlights.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

function ResumeImportDetailPreview({ draft }: { draft: ResumeImportDraft }) {
  const blocks = [
    ...draft.projects.map((item, index) => (
      <PreviewBlock
        description={item.description}
        descriptionLabel="项目介绍："
        highlights={item.highlights}
        key={`project-${index}`}
        subtitle={compact([item.startMonth, item.endMonth]).join(" - ")}
        title={item.name || `项目经历 ${index + 1}`}
      />
    )),
    ...draft.experience.map((item, index) => (
      <PreviewBlock
        description={item.description}
        descriptionLabel="经历描述："
        highlights={item.highlights}
        key={`experience-${index}`}
        subtitle={compact([item.organization, item.role, compact([item.startMonth, item.endMonth]).join(" - ")]).join(" · ")}
        title={item.organization || item.role || `实践经历 ${index + 1}`}
      />
    )),
  ];

  if (!blocks.length) return null;
  return (
    <div className="studio-import-detail-preview">
      <h3>分段归位预览</h3>
      {blocks}
    </div>
  );
}

export function ResumeImportDialog({ onApply, onClose, resumeId }: ResumeImportDialogProps) {
  const [input, setInput] = useState("");
  const [draft, setDraft] = useState<ResumeImportDraft | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const summary = useMemo(() => draft ? summarizeResumeImportDraft(draft) : [], [draft]);

  async function identify() {
    const trimmed = input.trim();
    if (!trimmed) return;
    setLoading(true);
    setMessage("");
    setDraft(null);

    try {
      const response = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feature: "resume_import_structured",
          input: trimmed,
          requestId: crypto.randomUUID(),
          ...(resumeId ? { resumeId } : {}),
        }),
      });
      const body = (await response.json()) as { result?: string; message?: string };
      if (!response.ok || !body.result?.trim()) {
        setMessage(body.message ?? "AI 识别暂时不可用，请稍后重试。");
        return;
      }

      const parsed = parseResumeImportResult(body.result);
      if (!parsed.ok) {
        setMessage(parsed.message);
        return;
      }

      setDraft(parsed.draft);
      setMessage("识别完成。请先确认板块，再导入到当前简历。");
    } catch {
      setMessage("无法连接 AI 服务，请检查服务端配置或网络连接。");
    } finally {
      setLoading(false);
    }
  }

  function applyDraft() {
    if (!draft) return;
    onApply(draft);
  }

  return (
    <div className="studio-dialog-backdrop" role="presentation">
      <section className="studio-dialog studio-import-dialog" role="dialog" aria-modal="true" aria-labelledby="resume-import-title">
        <div className="studio-dialog-heading">
          <div>
            <p>AI 一键识别导入</p>
            <h2 id="resume-import-title">粘贴简历文本，自动分配到对应板块</h2>
          </div>
          <button aria-label="关闭 AI 导入" onClick={onClose} type="button">×</button>
        </div>

        <label className="studio-import-input">
          <span>粘贴原文</span>
          <textarea
            aria-label="粘贴要导入的简历文本"
            onChange={(event) => setInput(event.target.value)}
            placeholder="可以粘贴整份简历、教育背景、项目经历、实习经历、技能证书等。"
            rows={11}
            value={input}
          />
        </label>

        <p className="studio-import-note">
          AI 只会根据你粘贴的原文生成导入草稿。确认导入前不会改动当前简历；确认后默认填充空白并追加新条目，不覆盖已有内容。
        </p>

        {message ? <p className={draft ? "studio-import-status" : "studio-dialog-error"}>{message}</p> : null}

        {summary.length ? (
          <div className="studio-import-preview" aria-live="polite">
            <h3>识别结果预览</h3>
            <ul>
              {summary.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
        ) : null}

        {draft ? <ResumeImportDetailPreview draft={draft} /> : null}

        {draft?.unmatchedText.length ? (
          <div className="studio-import-unmatched">
            <h3>待人工确认</h3>
            <p>{draft.unmatchedText.join("；")}</p>
          </div>
        ) : null}

        <div className="studio-dialog-actions">
          <button onClick={onClose} type="button">取消</button>
          <button disabled={loading || !input.trim()} onClick={() => void identify()} type="button">
            {loading ? "识别中" : "AI 识别"}
          </button>
          <button className="button button-primary" disabled={!draft || loading} onClick={applyDraft} type="button">
            确认导入
          </button>
        </div>
      </section>
    </div>
  );
}
