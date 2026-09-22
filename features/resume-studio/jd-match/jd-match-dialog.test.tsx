import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createJobRequirement } from "@/features/resume-studio/job-requirement";
import { JdMatchDialog } from "@/features/resume-studio/jd-match/jd-match-dialog";

const evaluationOutput = {
  summary: "JD 匹配输出与岗位相关，但建议继续补足项目事实。",
  overallScore: 79,
  criteria: {
    positionRelevance: { score: 80, rationale: "已覆盖岗位重点。" },
    factualConsistency: { score: 84, rationale: "未新增简历事实。" },
    expressionClarity: { score: 76, rationale: "部分建议需要更具体。" },
    riskWording: { score: 80, rationale: "风险措辞较少。" },
    keywordCoverage: { score: 77, rationale: "覆盖部分关键词。" },
    suggestionActionability: { score: 75, rationale: "建议可以继续细化。" },
  },
  risks: [],
  suggestions: [{ priority: "high", title: "补充项目证据", detail: "仅补充能在面试中解释的真实项目步骤。", target: "项目经历" }],
};

describe("JdMatchDialog evaluation flow", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the JD report visible and adds evaluation only after an explicit action", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ result: "匹配度：76/100\n匹配亮点：已有数据分析项目经验\n能力缺口：缺少 SQL 证据\n关键词建议：SQL、用户研究\n可优化的简历段落方向：项目经历补充分析步骤" }), { status: 200, headers: { "Content-Type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ result: JSON.stringify(evaluationOutput) }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    render(
      <JdMatchDialog
        jobRequirement={createJobRequirement({ text: "产品实习生，需要数据分析、SQL 和用户研究能力。" })}
        onClose={vi.fn()}
        resumeId="local-test"
        resumeInput="项目经历：整理岗位数据并完成用户访谈。"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "开始匹配" }));
    await screen.findByText("匹配报告");
    expect(screen.getByRole("button", { name: "评估本次输出" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "评估本次输出" }));
    await screen.findByRole("heading", { name: "AI 评估报告" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toMatchObject({ feature: "ai_output_evaluation" });
  });
});
