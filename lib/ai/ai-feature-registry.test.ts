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
});
