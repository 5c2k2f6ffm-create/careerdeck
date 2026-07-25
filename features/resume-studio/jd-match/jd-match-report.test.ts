import { describe, expect, it } from "vitest";

import { parseJdMatchReport } from "@/features/resume-studio/jd-match/jd-match-report";

describe("JD match report parser", () => {
  it("normalizes markdown-like output into the five report sections", () => {
    const report = parseJdMatchReport(`
好的，这是岗位匹配分析。

### ※匹配度※
82/100 - 当前简历与 AI 产品岗位较匹配。

### **一、匹配亮点**
* **医疗背景 + 数据分析**：能对应岗位要求。
* AI Agent 工具落地经验直接相关。

### **二、能力缺口**
* 缺少 n8n、Zapier 等工具经验。
* 低代码表格系统证据不足。

### **三、关键词建议**
AI Agent、自动化工作流、低代码、用户研究

### **四、可优化的简历段落方向**
* 项目经历：强化从问题到工具的闭环。
* 技能模块：补充工作流和自动化关键词。
    `);

    expect(report.score).toBe(82);
    expect(report.scoreSummary).toBe("当前简历与 AI 产品岗位较匹配。");
    expect(report.highlights).toContain("医疗背景 + 数据分析：能对应岗位要求。");
    expect(report.highlights).toContain("AI Agent 工具落地经验直接相关。");
    expect(report.gaps).toContain("缺少 n8n、Zapier 等工具经验。");
    expect(report.gaps).toContain("低代码表格系统证据不足。");
    expect(report.keywords).toEqual(["AI Agent", "自动化工作流", "低代码", "用户研究"]);
    expect(report.resumeDirections).toContain("项目经历：强化从问题到工具的闭环。");
    expect(report.resumeDirections).toContain("技能模块：补充工作流和自动化关键词。");
    expect(JSON.stringify(report)).not.toMatch(/[※#*]/u);
  });

  it("splits inline bullets when model output puts multiple points on one line", () => {
    const report = parseJdMatchReport(`
匹配度：76/100 - 已有部分相关经验。
匹配亮点：* 数据分析经历匹配 JD。 * 医疗项目背景可迁移。
能力缺口：1. 缺少真实 A/B 测试案例。 2. 缺少 SQL 证据。
关键词建议：SQL、A/B 测试、用户分层
可优化的简历段落方向：* 项目经历：补充业务目标。 * 技能模块：补充数据工具。
    `);

    expect(report.score).toBe(76);
    expect(report.highlights).toEqual(["数据分析经历匹配 JD。", "医疗项目背景可迁移。"]);
    expect(report.gaps).toEqual(["缺少真实 A/B 测试案例。", "缺少 SQL 证据。"]);
    expect(report.resumeDirections).toEqual(["项目经历：补充业务目标。", "技能模块：补充数据工具。"]);
  });

  it("keeps a useful fallback when the model returns unstructured text", () => {
    const report = parseJdMatchReport("### 该岗位重视 SQL 和用户研究。建议补充项目经历中的数据分析证据。");

    expect(report.score).toBeNull();
    expect(report.resumeDirections[0]).toBe("该岗位重视 SQL 和用户研究。建议补充项目经历中的数据分析证据。");
  });
});
