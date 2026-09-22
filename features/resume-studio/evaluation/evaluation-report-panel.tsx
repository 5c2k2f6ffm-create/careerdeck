"use client";

import { useState } from "react";

import {
  evaluationCriterionKeys,
  type EvaluationCriterionKey,
  type EvaluationReport,
  type UserFeedback,
  type UserFeedbackAction,
} from "@/features/resume-studio/evaluation/evaluation-types";

const criterionLabels: Record<EvaluationCriterionKey, string> = {
  positionRelevance: "岗位相关性",
  factualConsistency: "事实一致性",
  expressionClarity: "表达清晰度",
  riskWording: "风险措辞",
  keywordCoverage: "关键词覆盖",
  suggestionActionability: "建议可执行性",
};

const feedbackLabels: Record<UserFeedbackAction, string> = {
  adopted: "反馈已提交：有帮助",
  rejected: "反馈已提交：没帮助",
  needs_revision: "反馈已提交：需要调整",
};

function FeedbackActions({
  feedback,
  onSave,
}: {
  feedback?: UserFeedback;
  onSave: (action: UserFeedbackAction, reason?: string) => void;
}) {
  const [pendingAction, setPendingAction] = useState<UserFeedbackAction | null>(null);
  const [reason, setReason] = useState("");

  if (feedback && pendingAction === null) {
    return <span className="studio-evaluation-feedback-status">{feedbackLabels[feedback.action]}</span>;
  }

  if (pendingAction) {
    return (
      <div className="studio-evaluation-feedback-form">
        <textarea aria-label="反馈原因" onChange={(event) => setReason(event.target.value)} placeholder="可选：说明原因" rows={2} value={reason} />
        <div>
          <button className="button button-secondary" onClick={() => setPendingAction(null)} type="button">取消</button>
          <button className="button button-primary" onClick={() => { onSave(pendingAction, reason); setPendingAction(null); setReason(""); }} type="button">保存反馈</button>
        </div>
      </div>
    );
  }

  return (
    <div className="studio-evaluation-feedback">
      <p>反馈此条 AI 建议，不会修改简历内容。</p>
      <div className="studio-evaluation-feedback-actions">
        <button className="button button-secondary" onClick={() => onSave("adopted")} type="button">有帮助</button>
        <button className="button button-secondary" onClick={() => setPendingAction("rejected")} type="button">没帮助</button>
        <button className="button button-secondary" onClick={() => setPendingAction("needs_revision")} type="button">需要调整</button>
      </div>
    </div>
  );
}

export function EvaluationReportPanel({
  report,
  feedback,
  onFeedback,
}: {
  report: EvaluationReport;
  feedback: UserFeedback[];
  onFeedback: (input: { suggestionId: string; action: UserFeedbackAction; reason?: string }) => void;
}) {
  const feedbackBySuggestion = new Map(feedback.map((item) => [item.suggestionId, item]));

  return (
    <section className="studio-evaluation-report" aria-labelledby="evaluation-report-title">
      <div className="studio-evaluation-heading">
        <div>
          <p>CareerDeck AI</p>
          <h3 id="evaluation-report-title">AI 评估报告</h3>
          <span>{report.summary}</span>
        </div>
        <strong aria-label={`综合评分 ${report.overallScore} 分`}>{report.overallScore}<small>/100</small></strong>
      </div>
      <div className="studio-evaluation-criteria" role="list">
        {evaluationCriterionKeys.map((key) => (
          <article key={key} role="listitem">
            <div><span>{criterionLabels[key]}</span><strong>{report.criteria[key].score}</strong></div>
            <p>{report.criteria[key].rationale}</p>
          </article>
        ))}
      </div>
      {report.risks.length ? (
        <section className="studio-evaluation-risks" aria-labelledby="evaluation-risk-title">
          <h4 id="evaluation-risk-title">风险提示</h4>
          <ul>
            {report.risks.map((risk) => <li className={`studio-evaluation-risk-${risk.level}`} key={risk.id}><strong>{risk.text}</strong>{risk.evidence ? <span>{risk.evidence}</span> : null}</li>)}
          </ul>
        </section>
      ) : null}
      <section className="studio-evaluation-suggestions" aria-labelledby="evaluation-suggestion-title">
        <h4 id="evaluation-suggestion-title">可执行建议</h4>
        <div>
          {report.suggestions.map((suggestion) => (
            <article key={suggestion.id}>
              <div>
                <span className={`studio-evaluation-priority studio-evaluation-priority-${suggestion.priority}`}>{suggestion.priority === "high" ? "优先" : suggestion.priority === "medium" ? "建议" : "可选"}</span>
                <strong>{suggestion.title}</strong>
                {suggestion.target ? <small>{suggestion.target}</small> : null}
              </div>
              <p>{suggestion.detail}</p>
              <FeedbackActions feedback={feedbackBySuggestion.get(suggestion.id)} onSave={(action, reason) => onFeedback({ suggestionId: suggestion.id, action, reason })} />
            </article>
          ))}
        </div>
      </section>
      <p className="studio-evaluation-note">本报告为 AI 对本次输出的辅助评估，不代表人工招聘结论。</p>
    </section>
  );
}
