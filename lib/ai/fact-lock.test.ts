import { describe, expect, it } from "vitest";

import { buildAiPrompt } from "@/lib/ai/ai-feature-registry";

describe("fact-locked resume polishing", () => {
  it("constrains active AI polishing to supplied facts and labels missing evidence", () => {
    const prompt = buildAiPrompt("experience_rewrite", "用户经历：参与药品数据整理。");

    expect(prompt).toContain("只能基于用户提供的事实");
    expect(prompt).toContain("不得新增公司、数字、奖项、技能或成果");
    expect(prompt).toContain("待补充事实");
    expect(prompt).toContain("面试追问");
  });
});
