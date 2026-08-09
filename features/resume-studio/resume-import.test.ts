import { describe, expect, it } from "vitest";

import {
  applyResumeImportDraft,
  parseResumeImportResult,
  summarizeResumeImportDraft,
} from "@/features/resume-studio/resume-import";
import { createBlankResumeStudioState, createInitialResumeStudioState } from "@/features/resume-studio/resume-studio-state";

describe("resume AI import", () => {
  it("parses model JSON into a normalized import draft without exposing JSON to users", () => {
    const result = parseResumeImportResult(`
      识别结果如下：
      \`\`\`json
      {
        "profile": { "name": "李同学", "email": "li@example.com" },
        "summary": "关注 AI 医疗产品和数据分析。",
        "education": [{ "school": "四川大学", "major": "药学", "degree": "硕士", "startMonth": "2023.09", "endMonth": "2026.06" }],
        "skills": [{ "name": "Python", "supplement": "pandas 数据清洗" }],
        "unmatchedText": ["喜欢跨学科项目"]
      }
      \`\`\`
    `);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.draft.profile.name).toBe("李同学");
    expect(result.draft.education[0]).toMatchObject({
      school: "四川大学",
      major: "药学",
      startMonth: "2023-09",
      endMonth: "2026-06",
    });
    expect(summarizeResumeImportDraft(result.draft)).toEqual([
      "个人信息 2 项",
      "个人简介 1 段",
      "教育背景 1 条",
      "技能证书 1 条",
      "待人工确认 1 条",
    ]);
  });

  it("fills blank fields and appends entries without overwriting existing resume content", () => {
    const blank = createBlankResumeStudioState("professional");
    const parsed = parseResumeImportResult(JSON.stringify({
      profile: { name: "李同学", headline: "AI 医疗产品方向" },
      summary: "具备药学和数据分析交叉背景。",
      education: [{ school: "四川大学", major: "药学", degree: "硕士" }],
      projects: [{ name: "药品数据清洗项目", description: "整理药品说明书字段。", highlights: ["完成字段标准化"] }],
      skills: [{ name: "Python", supplement: "pandas" }],
    }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const applied = applyResumeImportDraft(blank, parsed.draft);

    expect(applied.fieldCount).toBe(6);
    expect(applied.state.profile.name.value).toBe("李同学");
    expect(applied.state.summary.value).toBe("具备药学和数据分析交叉背景。");
    expect(applied.state.education).toHaveLength(1);
    expect(applied.state.education[0].school.value).toBe("四川大学");
    expect(applied.state.projects[0].name.value).toBe("药品数据清洗项目");
    expect(applied.state.projects[0].highlights[0].value).toBe("完成字段标准化");
    expect(applied.state.skills[0].name.value).toBe("Python");

    const existing = createInitialResumeStudioState("professional");
    const duplicate = applyResumeImportDraft(existing, parsed.draft);
    expect(duplicate.state.profile.name.value).toBe(existing.profile.name.value);
    expect(duplicate.state.summary.value).toBe(existing.summary.value);
  });

  it("keeps self-segmented project introductions separate from supplement bullets", () => {
    const parsed = parseResumeImportResult(JSON.stringify({
      projects: [{
        name: "CareerDeck AI 简历工具",
        description: "面向大学生求职场景，独立设计并落地 AI 简历工具，覆盖信息录入、模块化编辑、AI 润色、JD 匹配、结果预览与 PDF/Word 导出等核心流程。",
        highlights: [
          "设计个人信息、教育背景、项目经历、技能证书等关键字段结构，将非结构化经历转化为可编辑、可复用的简历模块",
          "设计 AI 润色与 JD 匹配流程，覆盖 Prompt 设计、输出采纳、异常提示、使用次数控制与导出能力",
          "沉淀输入、处理、反馈、归档的自动化闭环，可迁移至信息抽取、简历筛选、知识整理和业务表单生成等场景",
        ],
      }],
    }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const applied = applyResumeImportDraft(createBlankResumeStudioState("professional"), parsed.draft);

    expect(applied.state.projects[0].name.value).toBe("CareerDeck AI 简历工具");
    expect(applied.state.projects[0].description.value).toContain("面向大学生求职场景");
    expect(applied.state.projects[0].description.value).toContain("核心流程");
    expect(applied.state.projects[0].highlights).toHaveLength(3);
    expect(applied.state.projects[0].highlights[0].value).toContain("关键字段结构");
    expect(applied.state.projects[0].highlights[1].value).toContain("Prompt 设计");
    expect(applied.state.projects[0].highlights[2].value).toContain("自动化闭环");
  });
});
