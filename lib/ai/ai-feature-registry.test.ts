import { describe, expect, it } from "vitest";

import {
  buildAiPrompt,
  getAiFeatureConfig,
  resumeAiFeatureValues,
} from "@/lib/ai/ai-feature-registry";

describe("AI feature registry", () => {
  it("keeps JD matching behind an isolated reserved feature contract", () => {
    expect(resumeAiFeatureValues).toContain("jd_match");

    const config = getAiFeatureConfig("jd_match");

    expect(config).toMatchObject({
      key: "jd_match",
      label: "JD 匹配",
      adapter: "reserved_skill",
      requiresQuota: true,
      status: "reserved",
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
    expect(prompt).toContain("只输出岗位匹配分析");
    expect(prompt).toContain("简历：张同学有数据分析项目经验。");
  });
});
