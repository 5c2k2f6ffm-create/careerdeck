import { describe, expect, it } from "vitest";

import {
  buildJdOutputEvaluationInput,
  createEvaluationContextHash,
  createEvaluationReport,
  parseEvaluationModelOutput,
} from "@/features/resume-studio/evaluation/evaluation-report";

const output = {
  summary: "输出与岗位方向相关，但应补足事实边界。",
  overallScore: 76,
  criteria: {
    positionRelevance: { score: 78, rationale: "覆盖了岗位要求。" },
    factualConsistency: { score: 84, rationale: "没有新增量化结果。" },
    expressionClarity: { score: 72, rationale: "建议更具体。" },
    riskWording: { score: 80, rationale: "风险措辞较少。" },
    keywordCoverage: { score: 74, rationale: "覆盖部分关键词。" },
    suggestionActionability: { score: 70, rationale: "需要给出执行位置。" },
  },
  risks: [{ level: "low", text: "避免把能力缺口写成已有经验。", evidence: "缺少直接项目证据。" }],
  suggestions: [{ priority: "high", title: "补充项目证据", detail: "在项目经历中补充真实的数据分析步骤。", target: "项目经历" }],
};

describe("AI output evaluation report", () => {
  it("builds a bounded evaluation input", () => {
    const input = buildJdOutputEvaluationInput({
      resumeInput: "简历".repeat(3000),
      jobRequirement: "JD".repeat(1000),
      jdMatchOutput: "报告".repeat(1000),
    });

    expect(input.length).toBeLessThanOrEqual(6000);
    expect(input).toContain("待评估的 AI JD 匹配输出");
  });

  it("parses fenced JSON and creates stable local report metadata", () => {
    const parsed = parseEvaluationModelOutput(`\`\`\`json\n${JSON.stringify(output)}\n\`\`\``);
    expect(parsed?.overallScore).toBe(76);

    const report = createEvaluationReport({ output: parsed!, resumeId: "local-1", contextHash: createEvaluationContextHash("context"), createdAt: "2026-08-10T10:00:00.000Z" });
    expect(report.source).toBe("jd_match");
    expect(report.suggestions[0].id).toMatch(/^suggestion-/);
    expect(report.risks[0].id).toMatch(/^risk-/);
  });

  it("accepts common JSON variations from the model without relaxing required criteria", () => {
    const parsed = parseEvaluationModelOutput(JSON.stringify({
      ...output,
      overallScore: "76",
      criteria: Object.fromEntries(Object.entries(output.criteria).map(([key, value]) => [key, { ...value, score: String(value.score) }])),
      risks: undefined,
      suggestions: undefined,
    }));

    expect(parsed?.overallScore).toBe(76);
    expect(parsed?.criteria.positionRelevance.score).toBe(78);
    expect(parsed?.risks).toEqual([]);
    expect(parsed?.suggestions).toEqual([]);
  });

  it("rejects unstructured provider output", () => {
    expect(parseEvaluationModelOutput("这不是 JSON")).toBeNull();
  });
});
