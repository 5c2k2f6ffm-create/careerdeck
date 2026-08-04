import { createEmptyJobRequirement } from "@/features/resume-studio/job-requirement";
import type {
  ResumeField,
  ResumeModuleInstance,
  ResumeStudioSectionId,
  ResumeStudioState,
} from "@/features/resume-studio/types";

const field = (value = "", visible = true): ResumeField => ({ value, visible });

const modules: ResumeModuleInstance[] = [
  ["profile", "个人信息"],
  ["education", "教育背景"],
  ["projects", "项目经历"],
  ["skills", "技能证书"],
  ["summary", "个人简介"],
  ["experience", "实践经历"],
  ["certificates", "资格证书"],
  ["languages", "语言能力"],
  ["portfolio", "作品链接"],
  ["custom", "自定义模块"],
].map(([id, title]) => ({
  id: id as ResumeStudioSectionId,
  title,
  active: ["profile", "education", "projects", "skills"].includes(id),
  visible: true,
}));

export const campusInternshipResumeState: ResumeStudioState = {
  selectedTemplateId: "professional",
  selectedModuleId: "profile",
  photoShape: "circle",
  appearance: {
    accentColor: "#1f4ea8",
    headingColor: "#111827",
    bodyColor: "#4b5563",
    fontFamily: "microsoft-yahei",
    fontScale: "small",
    lineHeight: 1.22,
    sectionGap: 7,
    pageMargin: 12,
    borderStyle: "hairline",
    contentWidth: "fit",
    borderRadius: "pill",
  },
  modules,
  profile: {
    photoDataUrl: "",
    name: field("吴同学"),
    headline: field("AI 医疗大模型产品方向"),
    age: field("22"),
    gender: field("男"),
    politicalStatus: field("", false),
    ethnicity: field("汉族"),
    nativePlace: field("广东汕头"),
    maritalStatus: field("", false),
    yearsOfExperience: field("应届生"),
    highestEducation: field("硕士"),
    email: field("", false),
    phone: field("138-0000-0000"),
    wechat: field("", false),
    location: field("成都"),
    website: field("", false),
  },
  summary: field("", false),
  education: [
    {
      id: "edu-swjtu",
      school: field("西南交通大学"),
      degree: field("硕士"),
      major: field("药学"),
      gpa: field("", false),
      startMonth: field("2026-09"),
      endMonth: field("2029-06"),
      highlights: [],
    },
    {
      id: "edu-zust",
      school: field("珠海科技学院"),
      degree: field("学士"),
      major: field("药物分析"),
      gpa: field("", false),
      startMonth: field("2022-09"),
      endMonth: field("2026-06"),
      highlights: [],
    },
  ],
  experience: [],
  projects: [
    {
      id: "project-juice",
      name: field("省级项目：基于离子交联技术的抑菌抗氧化果汁球的制备与安全性评价"),
      startMonth: field("2025-03"),
      endMonth: field("", false),
      description: field("围绕食品与药学交叉创新项目，负责技术路线判断、用户需求分析和市场技术调研，助力项目完成省级立项。"),
      highlights: [
        { id: "juice-1", value: "对比微胶囊、脂质体、离子交联三条技术路线，发现离子交联设备成本估算降低约 60%，据此支持团队确定研发路线。", visible: true },
        { id: "juice-2", value: "设计并回收 120 份有效问卷，发现用户对“天然防腐剂替代”接受度达 82%，推动宣传核心从“抗氧化”调整为“天然抑菌保鲜”。", visible: true },
        { id: "juice-3", value: "完成 50+ 页市场与技术调研报告，沉淀竞品分析、用户洞察和技术可行性评估方法。", visible: true },
      ],
    },
    {
      id: "project-lab-script",
      name: field("自主实践：医疗实验数据自动化处理脚本开发"),
      startMonth: field("2026-07"),
      endMonth: field("", false),
      description: field("发现实验室数据处理人工误差高、效率低的问题，自主编写 Python 脚本处理 HPLC 色谱数据。"),
      highlights: [
        { id: "lab-1", value: "实现色谱数据批量处理、统计拟合与可视化输出，形成可复用的数据清洗和结果呈现流程。", visible: true },
        { id: "lab-2", value: "方法可迁移至问卷数据清洗、公开财报整理与医疗数字化调研，体现“医药背景 + 数据分析”复合能力。", visible: true },
      ],
    },
    {
      id: "project-careerdeck",
      name: field("CareerDeck｜面向大学生的 AI 简历生成与优化工具"),
      startMonth: field("2026-07"),
      endMonth: field("", false),
      description: field("面向大学生求职场景，独立设计并落地 AI 简历工具，搭建“结构化编辑 - AI 润色 - 模板导出”的大模型应用闭环。"),
      highlights: [
        { id: "career-1", value: "拆解简历制作中的内容组织、表达优化与岗位匹配痛点，设计个人信息、教育背景、项目经历、技能证书等模块化编辑流程。", visible: true },
        { id: "career-2", value: "设计 AI 经历润色能力，覆盖 Prompt 设计、输出采纳、异常提示、使用次数控制与 PDF/Word 导出体验。", visible: true },
        { id: "career-3", value: "项目方法可迁移至医疗大模型产品，如病历结构化生成、医学报告解读、医生助手与患者问答。", visible: true },
      ],
    },
  ],
  skills: [
    { id: "skill-product", name: field("产品与 AI"), supplement: field("需求分析、用户场景拆解、竞品分析、PRD、Prompt 设计、AI 输出评估、结构化信息设计") },
    { id: "skill-prototype", name: field("AI 辅助开发"), supplement: field("Vibe Coding、AI 辅助原型开发、Cursor/Codex、Next.js 基础、Markdown") },
    { id: "skill-data", name: field("数据与工具"), supplement: field("Python、pandas、matplotlib、Excel/WPS、PPT/Word") },
    { id: "skill-medical", name: field("医疗背景"), supplement: field("药学/药物分析、理化检验、GMP/药典规范、医学文献阅读、医疗 AI/数字医疗调研") },
    { id: "skill-english", name: field("英语能力"), supplement: field("CET-4/6，可独立研读医疗 AI、前沿诊疗技术等英文文献与行业报告") },
  ],
  extraSections: {
    certificates: [],
    languages: [],
    portfolio: [],
    custom: [],
  },
  jobRequirement: createEmptyJobRequirement(),
};

export function findDemoResumeState(id: string) {
  if (id === "campus-internship") return campusInternshipResumeState;
  return null;
}
