import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EvaluationReportPanel } from "@/features/resume-studio/evaluation/evaluation-report-panel";
import type { EvaluationReport } from "@/features/resume-studio/evaluation/evaluation-types";

const report: EvaluationReport = {
  id: "evaluation-1", resumeId: "local-1", source: "jd_match", createdAt: "2026-08-10T10:00:00.000Z", contextHash: "abc", summary: "报告摘要", overallScore: 81,
  criteria: {
    positionRelevance: { score: 80, rationale: "相关" }, factualConsistency: { score: 82, rationale: "一致" }, expressionClarity: { score: 78, rationale: "清晰" }, riskWording: { score: 79, rationale: "谨慎" }, keywordCoverage: { score: 83, rationale: "覆盖" }, suggestionActionability: { score: 84, rationale: "可执行" },
  },
  risks: [],
  suggestions: [{ id: "suggestion-1", priority: "high", title: "补充项目事实", detail: "补充真实项目步骤。", target: "项目经历" }],
};

describe("EvaluationReportPanel", () => {
  it("shows all six criteria and records clearly labeled feedback without implying a resume edit", () => {
    const onFeedback = vi.fn();
    render(<EvaluationReportPanel feedback={[]} onFeedback={onFeedback} report={report} />);

    expect(screen.getByRole("heading", { name: "AI 评估报告" })).toBeInTheDocument();
    expect(screen.getByText("岗位相关性")).toBeInTheDocument();
    expect(screen.getByText("建议可执行性")).toBeInTheDocument();
    expect(screen.getByText("反馈此条 AI 建议，不会修改简历内容。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "有帮助" }));
    expect(onFeedback).toHaveBeenCalledWith({ suggestionId: "suggestion-1", action: "adopted", reason: undefined });
  });
});
