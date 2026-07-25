"use client";

import { useMemo, useState } from "react";

import { isJdMatchReadyToSubmit } from "./jd-match-adapter";
import { parseJdMatchReport, type JdMatchReport } from "./jd-match-report";

type JdMatchDialogProps = {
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
  const displayItems = items.length ? items : ["本次报告暂未给出明确内容，可重新生成或补充更多岗位 JD。"];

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
          <span>按当前简历事实与岗位 JD 生成</span>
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

export function JdMatchDialog({ resumeInput, resumeId, onClose }: JdMatchDialogProps) {
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const report = useMemo(() => (result ? parseJdMatchReport(result) : null), [result]);

  async function match() {
    if (!isJdMatchReadyToSubmit(jobDescription)) {
      setMessage("请填写岗位 JD，且长度不超过 6000 字。");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const payload = {
        feature: "jd_match",
        input: `简历事实：\n${resumeInput}\n\n岗位 JD：\n${jobDescription.trim()}`,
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
        <label className="studio-field">
          <span className="studio-field-label">
            <span>岗位 JD</span>
            <small>{jobDescription.length}/6000</small>
          </span>
          <textarea
            aria-label="岗位 JD"
            onChange={(event) => setJobDescription(event.target.value)}
            placeholder="粘贴岗位描述、职责和任职要求"
            rows={7}
            value={jobDescription}
          />
        </label>
        {report ? <JdMatchReportPanel report={report} /> : null}
        {message ? <p className="studio-dialog-error" role="alert">{message}</p> : null}
        <div className="studio-dialog-actions">
          <button
            className="button button-primary"
            disabled={loading || !isJdMatchReadyToSubmit(jobDescription)}
            onClick={() => void match()}
            type="button"
          >
            {loading ? "分析中…" : "开始匹配"}
          </button>
          <button className="button button-secondary" onClick={onClose} type="button">关闭</button>
        </div>
      </section>
    </div>
  );
}
