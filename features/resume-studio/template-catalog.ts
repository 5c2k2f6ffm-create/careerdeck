import type {
  ResumeStudioTemplate,
  ResumeTemplateCategory,
  ResumeTemplateLayout,
  ResumeTemplateTheme,
} from "@/features/resume-studio/types";
import {
  parseResumeTemplates,
  type ResumeTemplate,
} from "@/lib/template-schema";

type TemplateSeed = {
  id: string;
  name: string;
  sourceFamily: string;
  category: ResumeTemplateCategory;
  description: string;
  layout: ResumeTemplateLayout;
  theme: ResumeTemplateTheme;
  sections: string[];
  featuredRank?: number;
};

const launchTemplateSeeds: TemplateSeed[] = [
  {
    id: "classic",
    name: "经典单页",
    sourceFamily: "Classic",
    category: "core",
    description: "传统顺序结构，适合 ATS、英文投递和保守行业。",
    layout: "single-column",
    theme: "ink",
    sections: ["教育经历", "实习经历", "项目经历", "技能证书"],
    featuredRank: 4,
  },
  {
    id: "modern",
    name: "现代清晰",
    sourceFamily: "Modern",
    category: "core",
    description: "信息层级清楚，适合产品、互联网和综合岗位。",
    layout: "two-column",
    theme: "blue",
    sections: ["核心优势", "项目经历", "实习经历", "技能"],
    featuredRank: 3,
  },
  {
    id: "professional",
    name: "专业标准",
    sourceFamily: "Professional",
    category: "core",
    description: "通用性最高，适合实习、校招和管培生。",
    layout: "single-column",
    theme: "ink",
    sections: ["教育背景", "实习经历", "项目成果", "技能证书"],
    featuredRank: 1,
  },
  {
    id: "clean",
    name: "清爽留白",
    sourceFamily: "Clean",
    category: "core",
    description: "高可读性，适合技术、数据和项目型岗位。",
    layout: "compact",
    theme: "green",
    sections: ["个人简介", "技术项目", "实践经历", "技能栏"],
    featuredRank: 5,
  },
  {
    id: "corporate",
    name: "商务标准",
    sourceFamily: "Corporate",
    category: "business",
    description: "适合金融、咨询、运营和商科岗位。",
    layout: "sidebar",
    theme: "graphite",
    sections: ["核心能力", "实习经历", "商业项目", "证书"],
    featuredRank: 2,
  },
];

const plannedTemplateSeeds: TemplateSeed[] = [
  ["minimal", "极简留白", "Minimal", "core", "减少装饰，突出教育、实习和项目内容。", "single-column", "ink"],
  ["creative", "创意分栏", "Creative", "creative", "使用不对称分栏，适合创意和内容岗位。", "two-column", "warm"],
  ["executive", "高阶管理", "Executive", "business", "强调成果与领导力，适合高年级和管理培训项目。", "sidebar", "graphite"],
  ["elegant", "优雅排版", "Elegant", "creative", "克制的标题和留白，适合品牌与内容方向。", "single-column", "warm"],
  ["academic", "学术申请", "Academic", "campus", "适合研究助理、交换申请和升学材料。", "timeline", "blue"],
  ["developer", "开发者", "Developer", "tech", "突出技术栈、项目链接和工程实践。", "sidebar", "graphite"],
  ["designer", "设计作品", "Designer", "creative", "突出作品链接、设计过程和项目成果。", "two-column", "warm"],
  ["finance", "金融求职", "Finance", "business", "突出课程、实习、证书和量化成果。", "compact", "graphite"],
  ["ats", "ATS 安全", "ATS", "core", "单栏、标准标题和清晰文本结构。", "single-column", "ink"],
  ["colorful", "活力配色", "Colorful", "creative", "少量色彩强调，适合校园与运营岗位。", "two-column", "blue"],
  ["two-column", "双栏信息", "Two-Column", "layout", "左侧技能信息，右侧展示核心经历。", "two-column", "graphite"],
  ["timeline", "时间轴", "Timeline", "layout", "按时间顺序展示教育、实习和项目成长。", "timeline", "green"],
  ["infographic", "信息图表", "Infographic", "creative", "用数据和视觉比例强调技能与成果。", "sidebar", "blue"],
  ["bold", "强调标题", "Bold", "core", "大标题和明确分区，适合经历较丰富的学生。", "single-column", "graphite"],
  ["startup", "创业团队", "Startup", "tech", "强调多角色经历、执行力和快速成长。", "two-column", "green"],
  ["gradient", "渐变视觉", "Gradient", "creative", "适合新媒体、品牌和视觉表达岗位。", "sidebar", "blue"],
  ["medical", "医疗健康", "Medical", "campus", "适合医学、药学、护理和健康研究方向。", "timeline", "green"],
  ["legal", "法律专业", "Legal", "business", "强调教育背景、实务经历和资格证书。", "single-column", "ink"],
  ["teacher", "教师求职", "Teacher", "campus", "突出教学经历、课程设计和资格证书。", "two-column", "warm"],
  ["architect", "建筑设计", "Architect", "business", "结合项目经历、软件技能和作品链接。", "sidebar", "graphite"],
  ["formal", "正式公文", "Formal", "core", "严谨稳重，适合公共部门和传统行业。", "single-column", "ink"],
  ["compact", "紧凑单页", "Compact", "core", "在一页内呈现较多课程、技能和经历。", "compact", "graphite"],
  ["euro", "欧式标准", "Euro", "core", "标准化信息结构，适合海外交换和申请。", "sidebar", "blue"],
  ["nordic", "北欧留白", "Nordic", "creative", "轻量、清晰，适合设计和品牌岗位。", "single-column", "green"],
  ["japanese", "日式极简", "Japanese", "creative", "细线与留白，适合内容、研究和设计方向。", "compact", "warm"],
  ["material", "材质卡片", "Material", "tech", "模块化展示技能、项目和成果。", "two-column", "blue"],
  ["consultant", "咨询顾问", "Consultant", "tech", "突出问题拆解、分析能力和项目影响。", "compact", "graphite"],
  ["scientist", "科研人员", "Scientist", "campus", "突出论文、实验、方法和研究技能。", "timeline", "blue"],
  ["sidebar", "侧栏结构", "Sidebar", "layout", "固定侧栏展示联系方式、技能和证书。", "sidebar", "graphite"],
  ["card", "卡片布局", "Card", "layout", "用独立模块组织教育、项目与技能。", "two-column", "blue"],
  ["zigzag", "折线分区", "Zigzag", "layout", "通过交错版式展示多个代表项目。", "timeline", "warm"],
  ["blocks", "模块拼接", "Blocks", "layout", "适合经历类型多、信息密度较高的学生。", "two-column", "graphite"],
  ["magazine", "杂志排版", "Magazine", "creative", "强调标题、项目故事和视觉节奏。", "two-column", "graphite"],
  ["artistic", "艺术视觉", "Artistic", "creative", "适合艺术、摄影、策展和创意方向。", "sidebar", "warm"],
  ["luxe", "高级质感", "Luxe", "creative", "克制的高级感，适合品牌与时尚方向。", "single-column", "graphite"],
  ["retro", "复古编辑", "Retro", "creative", "编辑式风格，适合文化和内容岗位。", "compact", "warm"],
  ["ribbon", "色带结构", "Ribbon", "layout", "使用色带组织章节和重点信息。", "sidebar", "blue"],
  ["rose", "柔和玫瑰", "Rose", "creative", "柔和配色，适合教育、内容和品牌岗位。", "two-column", "warm"],
  ["metro", "网格都市", "Metro", "tech", "规则网格和高信息密度，适合数字岗位。", "two-column", "graphite"],
  ["coder", "程序员", "Coder", "tech", "突出代码能力、开源项目和技术关键词。", "sidebar", "graphite"],
  ["engineer", "工程技术", "Engineer", "tech", "突出工程项目、实验结果和软件工具。", "timeline", "blue"],
  ["swiss", "瑞士网格", "Swiss", "core", "严格网格和清晰层级，兼顾设计与可读性。", "two-column", "ink"],
  ["neon", "霓虹创意", "Neon", "creative", "高对比视觉，适合数字创意和游戏方向。", "sidebar", "graphite"],
  ["watercolor", "水彩创意", "Watercolor", "creative", "柔和视觉表达，适合艺术和教育方向。", "single-column", "warm"],
  ["mosaic", "马赛克布局", "Mosaic", "layout", "通过拼接模块展示多种项目与成果。", "two-column", "blue"],
].map(
  ([
    id,
    name,
    sourceFamily,
    category,
    description,
    layout,
    theme,
  ]) => ({
    id,
    name,
    sourceFamily,
    category,
    description,
    layout,
    theme,
    sections: ["教育经历", "实习经历", "项目经历", "技能证书"],
  } as TemplateSeed),
);

const allSeeds = [...launchTemplateSeeds, ...plannedTemplateSeeds];

export const resumeStudioTemplates: ResumeStudioTemplate[] = allSeeds.map((template) => ({
  ...template,
  preview: `${template.layout}-${template.theme}`,
  featured: typeof template.featuredRank === "number",
  featuredRank: template.featuredRank ?? null,
  status: typeof template.featuredRank === "number" ? "live" : "planned",
}));

export const resumeTemplates: ResumeTemplate[] = parseResumeTemplates(
  resumeStudioTemplates.map(
    ({
      id,
      name,
      sourceFamily,
      category,
      description,
      preview,
      featured,
      featuredRank,
      status,
    }) => ({
      id,
      name,
      sourceFamily,
      category,
      description,
      preview,
      featured,
      featuredRank,
      status,
    }),
  ),
);

export const featuredResumeTemplates = resumeTemplates
  .filter((template) => template.featured)
  .sort(
    (left, right) =>
      (left.featuredRank ?? Number.MAX_SAFE_INTEGER) -
      (right.featuredRank ?? Number.MAX_SAFE_INTEGER),
  );

export function getResumeStudioTemplate(templateId: string | null | undefined) {
  return (
    resumeStudioTemplates.find((template) => template.id === templateId) ??
    resumeStudioTemplates.find((template) => template.id === "professional") ??
    resumeStudioTemplates[0]
  );
}

export function getLiveResumeStudioTemplates() {
  return resumeStudioTemplates.filter((template) => template.status === "live");
}
