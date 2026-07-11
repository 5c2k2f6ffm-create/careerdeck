import type { ResumeStudioDraft } from "@/features/resume-studio/types";

export function createSampleResumeDraft(templateId = "professional"): ResumeStudioDraft {
  return {
    id: "new",
    templateId,
    name: "张同学",
    headline: "应届生 · 产品运营 / 数据分析方向",
    contact: "zhang@example.com · 138-0000-0000 · 上海",
    summary:
      "具备校园项目、数据分析和用户研究经验，擅长将复杂信息整理成清晰行动方案。正在寻找实习或校招机会。",
    education: "某某大学 · 管理科学与工程 · 2023-2027",
    experiences: [
      {
        id: "exp-campus",
        role: "项目负责人",
        organization: "校园职业发展协会",
        period: "2025.03 - 2025.07",
        bullets: [
          "组织 3 场简历工作坊，覆盖 180+ 名学生，沉淀标准化简历检查清单。",
          "分析报名与反馈数据，优化活动流程，使满意度提升至 92%。",
        ],
      },
    ],
    projects: [
      {
        id: "project-career",
        name: "校招岗位信息整理项目",
        description: "对互联网、咨询和金融岗位要求进行结构化整理。",
        bullets: [
          "建立岗位关键词表，提炼高频能力要求和简历表达方式。",
          "输出可复用的 JD 匹配模板，帮助同学快速调整投递材料。",
        ],
      },
    ],
    skills: ["Excel", "SQL", "用户访谈", "数据可视化", "英文写作"],
  };
}
