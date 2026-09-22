import { describe, expect, it } from "vitest";

import {
  buildAiPrompt,
  getAiFeatureConfig,
  resumeAiFeatureValues,
} from "@/lib/ai/ai-feature-registry";

describe("AI feature registry", () => {
  it("keeps JD matching behind an isolated feature contract", () => {
    expect(resumeAiFeatureValues).toContain("jd_match");

    const config = getAiFeatureConfig("jd_match");

    expect(config).toMatchObject({
      key: "jd_match",
      label: "JD 匹配",
      adapter: "openai_prompt",
      requiresQuota: true,
      status: "active",
    });
    expect(config.ownerModule).toBe("features/resume-studio/jd-match");
  });

  it("builds JD match prompts through the registry instead of hardcoded route logic", () => {
    const prompt = buildAiPrompt(
      "jd_match",
      "简历：张同学有数据分析项目经验。\nJD：需要 SQL、用户研究和运营分析。",
    );

    expect(prompt).toContain("CareerDeck");
    expect(prompt).toContain("JD 匹配");
    expect(prompt).toContain("严格按照以下五个板块和固定顺序输出");
    expect(prompt).toContain("匹配度：按百分制给出 N/100");
    expect(prompt).toContain("每个板块标题必须独占一行");
    expect(prompt).toContain("不得写成 ※匹配度※、### 匹配度 或 **匹配度**");
    expect(prompt).toContain("不要输出 Markdown 标题");
    expect(prompt).toContain("不出现 ※、###、**");
    expect(prompt).toContain("简历：张同学有数据分析项目经验。");
    expect(prompt).not.toContain("输出中请区分：可直接使用");
  });

  it("keeps AI output evaluation as a JSON-only, fact-locked feature", () => {
    expect(resumeAiFeatureValues).toContain("ai_output_evaluation");

    const config = getAiFeatureConfig("ai_output_evaluation");
    const prompt = buildAiPrompt("ai_output_evaluation", "简历事实、JD 和 AI 输出");

    expect(config).toMatchObject({
      key: "ai_output_evaluation",
      label: "AI 输出评估",
      ownerModule: "features/resume-studio/evaluation",
      maxOutputTokens: 1400,
      responseFormat: "json_object",
    });
    expect(prompt).toContain("不得新增、猜测、扩写");
    expect(prompt).toContain("合法 JSON 对象");
    expect(prompt).toContain("不代表真实招聘人员");
    expect(prompt).toContain("Return JSON only.");
  });

  it("keeps resume import as a JSON-only internal contract", () => {
    expect(resumeAiFeatureValues).toContain("resume_import_structured");

    const config = getAiFeatureConfig("resume_import_structured");
    const prompt = buildAiPrompt(
      "resume_import_structured",
      "李同学，四川大学药学硕士，参与药品数据清洗项目。",
    );

    expect(config).toMatchObject({
      key: "resume_import_structured",
      label: "一键导入简历",
      ownerModule: "features/resume-studio/import",
    });
    expect(prompt).toContain("输出必须是一个合法 JSON 对象");
    expect(prompt).toContain("JSON 顶层字段只能包含");
    expect(prompt).toContain("先判断每段内容属于哪个板块");
    expect(prompt).toContain("description 只放项目/经历背景");
    expect(prompt).toContain("highlights 放具体动作");
    expect(prompt).toContain("不要把整段原文全部塞进 description");
    expect(prompt).toContain("Return JSON only.");
    expect(prompt).not.toContain("输出中请区分：可直接使用");
    expect(prompt).not.toContain("待补充事实");
  });

  it("adds low-AI-tone resume writing guardrails to rewrite prompts", () => {
    const prompt = buildAiPrompt(
      "experience_rewrite",
      "用户经历：参与校园药品数据整理，负责字段核对和表格清洗。",
    );

    expect(prompt).toContain("低 AI 味");
    expect(prompt).toContain("不得复刻");
    expect(prompt).toContain("岗位相关对象");
    expect(prompt).toContain("没有数字就不要编数字");
    expect(prompt).toContain("赋能");
    expect(prompt).toContain("只输出可直接粘贴进简历的中文文本");
    expect(prompt).not.toContain("输出中请区分：可直接使用");
  });
});
