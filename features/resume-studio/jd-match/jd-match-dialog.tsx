"use client";

import { useMemo, useState } from "react";

import {
  extractDocumentText,
  isSupportedExtractFile,
} from "@/features/resume-studio/document-extract-client";
import {
  buildJdOutputEvaluationInput,
  createEvaluationContextHash,
  createEvaluationReport,
  parseEvaluationModelOutput,
} from "@/features/resume-studio/evaluation/evaluation-report";
import { EvaluationReportPanel } from "@/features/resume-studio/evaluation/evaluation-report-panel";
import {
  listUserFeedback,
  saveEvaluationReport,
  saveUserFeedback,
} from "@/features/resume-studio/evaluation/evaluation-store";
import type {
  EvaluationReport,
  UserFeedback,
  UserFeedbackAction,
} from "@/features/resume-studio/evaluation/evaluation-types";
import { summarizeJobRequirementForAi } from "@/features/resume-studio/job-requirement";
import type { ResumeJobRequirement } from "@/features/resume-studio/types";

import { isJdMatchReadyToSubmit } from "./jd-match-adapter";
import { parseJdMatchReport, type JdMatchReport } from "./jd-match-report";

type JdMatchDialogProps = {
  jobRequirement: ResumeJobRequirement;
  resumeInput: string;
  resumeId?: string;
  onClose: () => void;
};

type ReportSectionProps = {
  index: string;
  title: string;
  items: string[];
  tone: "highlight" | "gap" | "keyword" | "direction";
};

function getScoreLabel(score: number | null) {
  if (score === null) return "待评估";
  if (score >= 85) return "高匹配";
  if (score >= 70) return "较匹配";
  if (score >= 55) return "可补强";
  return "需重构";
}

function ReportSection({ index, title, items, tone }: ReportSectionProps) {
  const displayItems = items.length ? items : ["本次报告暂未给出明确内容，可重新生成或补充更多简历事实。"];

  return (
    <section className={`studio-jd-report-section studio-jd-report-section-${tone}`}>
      <div className="studio-jd-section-heading">
        <span className="studio-jd-section-index">{index}</span>
        <h3>{title}</h3>
      </div>
      <ul>
        {displayItems.map((item, index) => (
          <li key={`${title}-${index}`}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

function KeywordSection({ index, keywords }: { index: string; keywords: string[] }) {
  const displayKeywords = keywords.length ? keywords : ["待补充关键词"];

  return (
    <section className="studio-jd-report-section studio-jd-report-section-keyword studio-jd-keyword-section">
      <div className="studio-jd-section-heading">
        <span className="studio-jd-section-index">{index}</span>
        <h3>关键词建议</h3>
      </div>
      <div className="studio-jd-keywords" role="list">
        {displayKeywords.map((keyword, index) => (
          <span key={`${keyword}-${index}`} role="listitem">{keyword}</span>
        ))}
      </div>
    </section>
  );
}

function MatchScore({ report }: { report: JdMatchReport }) {
  const score = report.score ?? 0;

  return (
    <section className="studio-jd-score-card" aria-labelledby="jd-score-title">
      <div className="studio-jd-score-copy">
        <div className="studio-jd-section-heading">
          <span className="studio-jd-section-index">01</span>
          <div>
            <h3 id="jd-score-title">匹配度</h3>
            <p>{report.scoreSummary}</p>
          </div>
        </div>
      </div>
      <div className="studio-jd-score-visual" aria-label={`匹配度 ${report.score ?? "待评估"} 分`}>
        <span>{getScoreLabel(report.score)}</span>
        <strong>{report.score ?? "—"}</strong>
        <small>/100</small>
      </div>
      <div
        aria-label={`匹配度进度 ${score}%`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={score}
        className="studio-jd-score-meter"
        role="progressbar"
      >
        <span style={{ width: `${score}%` }} />
      </div>
    </section>
  );
}

function JdMatchReportPanel({ report }: { report: JdMatchReport }) {
  return (
    <div className="studio-jd-report">
      <div className="studio-jd-report-heading">
        <div>
          <strong>匹配报告</strong>
          <span>按已保存 JD 和当前简历事实生成</span>
        </div>
        <span className="studio-jd-report-count">5 个板块</span>
      </div>
      <div className="studio-jd-report-grid">
        <MatchScore report={report} />
        <ReportSection index="02" title="匹配亮点" tone="highlight" items={report.highlights} />
        <ReportSection index="03" title="能力缺口" tone="gap" items={report.gaps} />
        <KeywordSection index="04" keywords={report.keywords} />
        <ReportSection index="05" title="可优化的简历段落方向" tone="direction" items={report.resumeDirections} />
      </div>
    </div>
  );
}

export function JdMatchDialog({ jobRequirement, resumeInput, resumeId, onClose }: JdMatchDialogProps) {
  const [resumeOverrideText, setResumeOverrideText] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [evaluationReport, setEvaluationReport] = useState<EvaluationReport | null>(null);
  const [feedback, setFeedback] = useState<UserFeedback[]>([]);
  const [evaluating, setEvaluating] = useState(false);
  const report = useMemo(() => (result ? parseJdMatchReport(result) : null), [result]);
  const activeResumeInput = resumeOverrideText.trim() || resumeInput;
  const ready = isJdMatchReadyToSubmit(jobRequirement.text);

  async function handleResumeFile(file?: File) {
    if (!file) return;
    if (!isSupportedExtractFile(file) || file.size > 8 * 1024 * 1024) {
      setMessage("请上传 8MB 以内的简历 PDF 或截图。");
      return;
    }

    setExtracting(true);
    setMessage("");

    try {
      const extractedText = await extractDocumentText({ file, kind: "resume", resumeId });
      setResumeOverrideText(extractedText);
      setResumeFileName(file.name);
      setMessage("已识别上传简历，点击开始匹配即可分析。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "简历识别失败，请改用当前编辑器简历。");
    } finally {
      setExtracting(false);
    }
  }

  async function match() {
    if (!ready) {
      setMessage("请先在顶部“JD 要求”中保存岗位要求。");
      return;
    }

    setLoading(true);
    setMessage("");
    setEvaluationReport(null);
    setFeedback([]);

    try {
      const payload = {
        feature: "jd_match",
        input: [
          "简历事实：",
          activeResumeInput,
          "",
          summarizeJobRequirementForAi(jobRequirement),
        ].join("\n"),
        ...(resumeId ? { resumeId } : {}),
      };
      const response = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json()) as { result?: string; message?: string };

      if (!response.ok || !body.result?.trim()) {
        setMessage(body.message ?? "JD 匹配暂时不可用，请稍后重试。");
        return;
      }

      setResult(body.result.trim());
    } catch {
      setMessage("无法连接 AI 服务，请检查服务端配置。");
    } finally {
      setLoading(false);
    }
  }

  async function evaluateOutput() {
    if (!result.trim()) return;

    setEvaluating(true);
    setMessage("");
    try {
      const evaluationInput = buildJdOutputEvaluationInput({
        resumeInput: activeResumeInput,
        jobRequirement: jobRequirement.text,
        jdMatchOutput: result,
      });
      const response = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feature: "ai_output_evaluation",
          input: evaluationInput,
          ...(resumeId ? { resumeId } : {}),
        }),
      });
      const body = (await response.json()) as { result?: string; message?: string };
      const output = body.result ? parseEvaluationModelOutput(body.result) : null;

      if (!response.ok || !output) {
        setMessage(body.message ?? "AI 评估结果格式异常，请稍后重新评估。");
        return;
      }

      const report = createEvaluationReport({
        output,
        resumeId: resumeId ?? "current-resume",
        contextHash: createEvaluationContextHash([activeResumeInput, jobRequirement.text, result].join("\n")),
      });
      saveEvaluationReport(report);
      setEvaluationReport(report);
      setFeedback(listUserFeedback(report.id));
    } catch {
      setMessage("无法连接 AI 评估服务，请检查网络或稍后重试。");
    } finally {
      setEvaluating(false);
    }
  }

  function handleFeedback(input: { suggestionId: string; action: UserFeedbackAction; reason?: string }) {
    if (!evaluationReport) return;
    const saved = saveUserFeedback({
      reportId: evaluationReport.id,
      suggestionId: input.suggestionId,
      action: input.action,
      reason: input.reason,
    });
    setFeedback((current) => [saved, ...current.filter((item) => item.suggestionId !== saved.suggestionId)]);
  }

  return (
    <div className="studio-dialog-backdrop" role="presentation">
      <section className="studio-dialog studio-jd-dialog" role="dialog" aria-modal="true" aria-labelledby="jd-match-title">
        <div className="studio-dialog-heading">
          <div>
            <p>岗位分析</p>
            <h2 id="jd-match-title">JD 匹配</h2>
          </div>
          <button aria-label="关闭 JD 匹配" onClick={onClose} type="button">×</button>
        </div>
        <div className="studio-jd-context">
          <strong>{ready ? "已读取保存的 JD 要求" : "尚未保存 JD 要求"}</strong>
          <p>{ready ? jobRequirement.text : "请先点击顶部“JD 要求”，粘贴岗位文本或上传岗位截图。"}</p>
        </div>
        <div className="studio-job-upload">
          <label className="button button-secondary">
            上传自己的简历 PDF / 截图
            <input
              accept="image/*,application/pdf"
              className="sr-only"
              disabled={extracting}
              onChange={(event) => {
                void handleResumeFile(event.target.files?.[0]);
                event.target.value = "";
              }}
              type="file"
            />
          </label>
          <span>{resumeFileName || "不上传时默认分析当前编辑器里的简历"}</span>
        </div>
        {resumeOverrideText ? (
          <div className="studio-jd-context studio-jd-resume-context">
            <strong>已上传简历摘要</strong>
            <p>{resumeOverrideText}</p>
          </div>
        ) : null}
        {report ? <JdMatchReportPanel report={report} /> : null}
        {report ? (
          <div className="studio-evaluation-trigger">
            <div>
              <strong>AI 输出评估</strong>
              <span>基于当前简历事实和 JD 检查本次匹配输出。</span>
            </div>
            <button className="button button-secondary" disabled={evaluating || loading} onClick={() => void evaluateOutput()} type="button">
              {evaluating ? "评估中…" : evaluationReport ? "重新评估" : "评估本次输出"}
            </button>
          </div>
        ) : null}
        {evaluationReport ? <EvaluationReportPanel feedback={feedback} onFeedback={handleFeedback} report={evaluationReport} /> : null}
        {message ? <p className="studio-dialog-error" role="alert">{message}</p> : null}
        <div className="studio-dialog-actions">
          <button className="button button-primary" disabled={loading || extracting || !ready} onClick={() => void match()} type="button">
            {loading ? "分析中…" : "开始匹配"}
          </button>
          <button className="button button-secondary" onClick={onClose} type="button">关闭</button>
        </div>
      </section>
    </div>
  );
}
