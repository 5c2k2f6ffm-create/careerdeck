"use client";

import { useState } from "react";

import {
  createJobRequirement,
  maxJobRequirementChars,
} from "@/features/resume-studio/job-requirement";
import {
  extractDocumentText,
  isSupportedExtractFile,
} from "@/features/resume-studio/document-extract-client";
import type { ResumeJobRequirement } from "@/features/resume-studio/types";

type JobRequirementDialogProps = {
  jobRequirement: ResumeJobRequirement;
  onCancel: () => void;
  onSave: (jobRequirement: ResumeJobRequirement) => void;
  resumeId?: string;
};

export function JobRequirementDialog({
  jobRequirement,
  onCancel,
  onSave,
  resumeId,
}: JobRequirementDialogProps) {
  const [text, setText] = useState(jobRequirement.text);
  const [fileName, setFileName] = useState(jobRequirement.fileName);
  const [source, setSource] = useState<ResumeJobRequirement["source"]>(jobRequirement.source);
  const [message, setMessage] = useState("");
  const [extracting, setExtracting] = useState(false);

  async function handleFile(file?: File) {
    if (!file) return;
    if (!isSupportedExtractFile(file) || file.size > 8 * 1024 * 1024) {
      setMessage("请上传 8MB 以内的图片或 PDF 文件。");
      return;
    }

    setExtracting(true);
    setMessage("");

    try {
      const extractedText = await extractDocumentText({ file, kind: "jd", resumeId });
      setText(extractedText.slice(0, maxJobRequirementChars));
      setFileName(file.name);
      setSource(file.type === "application/pdf" ? "pdf" : "image");
      setMessage("已识别岗位要求，可继续编辑后保存。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "文件识别失败，请改用文本粘贴。");
    } finally {
      setExtracting(false);
    }
  }

  function save() {
    const normalizedText = text.trim();
    if (!normalizedText) {
      setMessage("请先粘贴或上传 JD 岗位要求。");
      return;
    }

    onSave(createJobRequirement({
      text: normalizedText,
      source,
      fileName,
    }));
  }

  return (
    <div className="studio-dialog-backdrop" role="presentation">
      <section className="studio-dialog studio-job-dialog" role="dialog" aria-modal="true" aria-labelledby="job-requirement-title">
        <div className="studio-dialog-heading">
          <div>
            <p>岗位上下文</p>
            <h2 id="job-requirement-title">JD 要求</h2>
          </div>
          <button aria-label="关闭 JD 要求" onClick={onCancel} type="button">×</button>
        </div>
        <div className="studio-job-upload">
          <label className="button button-secondary">
            上传 JD 截图 / PDF
            <input
              accept="image/*,application/pdf"
              className="sr-only"
              disabled={extracting}
              onChange={(event) => {
                void handleFile(event.target.files?.[0]);
                event.target.value = "";
              }}
              type="file"
            />
          </label>
          <span>{fileName || "也可以直接粘贴岗位文本"}</span>
        </div>
        <label className="studio-field">
          <span className="studio-field-label">
            <span>已保存的岗位要求</span>
            <small>{text.length}/{maxJobRequirementChars}</small>
          </span>
          <textarea
            aria-label="JD 岗位要求"
            maxLength={maxJobRequirementChars}
            onChange={(event) => {
              setText(event.target.value);
              setSource("manual");
            }}
            placeholder="粘贴岗位描述、岗位职责、任职要求、加分项等内容"
            rows={9}
            value={text}
          />
        </label>
        {jobRequirement.profile.skillTags.length ? (
          <div className="studio-job-profile" aria-label="当前 JD 画像">
            <strong>当前画像</strong>
            <span>{jobRequirement.profile.category || "通用岗位"}</span>
            {jobRequirement.profile.skillTags.slice(0, 10).map((tag) => <em key={tag}>{tag}</em>)}
          </div>
        ) : null}
        {message ? <p className="studio-dialog-error" role="alert">{message}</p> : null}
        <div className="studio-dialog-actions">
          <button className="button button-secondary" onClick={onCancel} type="button">取消</button>
          <button className="button button-primary" disabled={extracting || !text.trim()} onClick={save} type="button">
            {extracting ? "识别中…" : "确定"}
          </button>
        </div>
      </section>
    </div>
  );
}
