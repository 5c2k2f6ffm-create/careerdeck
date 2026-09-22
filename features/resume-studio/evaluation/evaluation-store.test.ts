import { beforeEach, describe, expect, it } from "vitest";

import { saveEvaluationReport } from "@/features/resume-studio/evaluation/evaluation-store";
import { listUserFeedback, saveUserFeedback } from "@/features/resume-studio/evaluation/evaluation-store";
import type { EvaluationReport } from "@/features/resume-studio/evaluation/evaluation-types";

const report: EvaluationReport = {
  id: "evaluation-1",
  resumeId: "local-1",
  source: "jd_match",
  createdAt: "2026-08-10T10:00:00.000Z",
  contextHash: "abc",
  summary: "测试报告",
  overallScore: 80,
  criteria: {
    positionRelevance: { score: 80, rationale: "a" }, factualConsistency: { score: 80, rationale: "a" }, expressionClarity: { score: 80, rationale: "a" }, riskWording: { score: 80, rationale: "a" }, keywordCoverage: { score: 80, rationale: "a" }, suggestionActionability: { score: 80, rationale: "a" },
  },
  risks: [],
  suggestions: [{ id: "suggestion-1", priority: "high", title: "补证据", detail: "补充真实事实。", target: "项目经历" }],
};

describe("evaluation local storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("stores only the latest feedback per suggestion", () => {
    saveEvaluationReport(report);
    saveUserFeedback({ reportId: report.id, suggestionId: "suggestion-1", action: "rejected", reason: "暂不适用" });
    saveUserFeedback({ reportId: report.id, suggestionId: "suggestion-1", action: "needs_revision", reason: "需要改写" });

    expect(listUserFeedback(report.id)).toMatchObject([{ action: "needs_revision", reason: "需要改写" }]);
  });
});
