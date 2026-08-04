import type {
  ResumeJobRequirement,
  ResumeJobRequirementProfile,
} from "@/features/resume-studio/types";

export const maxJobRequirementChars = 6000;

const technicalSkills = [
  "Python",
  "SQL",
  "Excel",
  "Java",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Vue",
  "Node.js",
  "PyTorch",
  "TensorFlow",
  "Docker",
  "Linux",
  "Git",
  "数据分析",
  "机器学习",
  "深度学习",
  "自动化",
];

const productSkills = [
  "需求分析",
  "用户研究",
  "竞品分析",
  "原型设计",
  "PRD",
  "数据分析",
  "A/B测试",
  "项目管理",
  "流程优化",
  "Prompt",
  "AI产品",
];

const operationSkills = [
  "内容运营",
  "用户运营",
  "活动运营",
  "社群运营",
  "数据分析",
  "增长",
  "转化率",
  "私域",
  "投放",
  "复盘",
];

function compactText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function includesAny(text: string, values: string[]) {
  return values.some((value) => text.toLowerCase().includes(value.toLowerCase()));
}

function inferCategory(text: string) {
  if (includesAny(text, ["研发", "前端", "后端", "算法", "工程师", "开发", "测试", "数据", "机器学习", "Python", "Java", "React"])) {
    return "技术/数据岗";
  }
  if (includesAny(text, ["产品经理", "产品助理", "需求", "原型", "PRD", "用户研究", "AI产品"])) {
    return "产品岗";
  }
  if (includesAny(text, ["运营", "增长", "活动", "内容", "社群", "投放", "转化"])) {
    return "运营岗";
  }
  return "通用岗位";
}

function inferSkillTags(text: string, category: string) {
  const pool = category === "技术/数据岗"
    ? technicalSkills
    : category === "产品岗"
      ? productSkills
      : category === "运营岗"
        ? operationSkills
        : [...productSkills, ...technicalSkills, ...operationSkills];
  const uniquePool = Array.from(new Set(pool));
  return uniquePool.filter((skill) => includesAny(text, [skill])).slice(0, 10);
}

function firstMatch(text: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    const candidate = match?.[1]?.trim();
    if (candidate) return candidate.replace(/[，。；;,.]+$/u, "");
  }
  return "";
}

export function createEmptyJobRequirement(): ResumeJobRequirement {
  return {
    text: "",
    source: "manual",
    fileName: "",
    updatedAt: "",
    profile: {
      title: "",
      category: "",
      industry: "",
      education: "",
      experience: "",
      skillTags: [],
      semanticText: "",
    },
  };
}

export function createJobRequirementProfile(text: string): ResumeJobRequirementProfile {
  const normalized = compactText(text);
  const category = inferCategory(normalized);
  const title = firstMatch(normalized, [
    /(?:岗位名称|职位名称|招聘岗位|岗位|职位)[:：]\s*([^。；;\n]{2,40})/u,
    /([A-Za-z0-9+\-/\s]*?(?:产品经理|产品助理|工程师|实习生|运营|分析师|研究员|开发|算法|测试)[A-Za-z0-9+\-/\s]*)/u,
  ]);
  const education = firstMatch(normalized, [
    /(本科及以上|硕士及以上|博士|本科|硕士|大专及以上|学历不限)/u,
  ]);
  const experience = firstMatch(normalized, [
    /(\d+\s*[-~至]\s*\d+\s*年经验|\d+\s*年以上经验|经验不限|应届生|在校生|实习经验)/u,
  ]);
  const industry = firstMatch(normalized, [
    /(?:行业|领域)[:：]\s*([^。；;\n]{2,30})/u,
    /(医疗|医药|互联网|人工智能|教育|金融|制造|消费|新能源|半导体|企业服务)/u,
  ]);
  const skillTags = inferSkillTags(normalized, category);
  const semanticText = compactText([
    title,
    skillTags.join(" "),
    normalized.slice(0, 800),
    industry,
    education,
    experience,
  ].filter(Boolean).join(" "));

  return {
    title,
    category,
    industry,
    education,
    experience,
    skillTags,
    semanticText,
  };
}

export function createJobRequirement(input: {
  text: string;
  source?: ResumeJobRequirement["source"];
  fileName?: string;
  updatedAt?: string;
}): ResumeJobRequirement {
  const text = input.text.trim().slice(0, maxJobRequirementChars);
  return {
    text,
    source: input.source ?? "manual",
    fileName: input.fileName?.trim() ?? "",
    updatedAt: input.updatedAt ?? new Date().toISOString(),
    profile: createJobRequirementProfile(text),
  };
}

export function normalizeJobRequirement(value: unknown): ResumeJobRequirement {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return createEmptyJobRequirement();
  }
  const record = value as Partial<ResumeJobRequirement>;
  const source = record.source === "image" || record.source === "pdf" ? record.source : "manual";
  return createJobRequirement({
    text: typeof record.text === "string" ? record.text : "",
    source,
    fileName: typeof record.fileName === "string" ? record.fileName : "",
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : "",
  });
}

export function summarizeJobRequirementForAi(jobRequirement: ResumeJobRequirement) {
  if (!jobRequirement.text.trim()) return "";
  const profile = jobRequirement.profile;
  return [
    "目标JD要求：",
    jobRequirement.text.trim(),
    "",
    "JD画像：",
    `岗位：${profile.title || "未识别"}`,
    `类别：${profile.category || "未识别"}`,
    `技能标签：${profile.skillTags.length ? profile.skillTags.join("、") : "未识别"}`,
    `学历：${profile.education || "未识别"}`,
    `经验：${profile.experience || "未识别"}`,
  ].join("\n");
}
