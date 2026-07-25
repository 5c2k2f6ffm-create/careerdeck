export const resumeAiFeatureValues = [
  "resume_draft",
  "experience_rewrite",
  "jd_match",
] as const;

export type ResumeAiFeature = (typeof resumeAiFeatureValues)[number];

type AiFeatureConfig = {
  key: ResumeAiFeature;
  label: string;
  adapter: "openai_prompt" | "reserved_skill";
  requiresQuota: boolean;
  status: "active" | "reserved";
  ownerModule: string;
  instruction: string;
};

const aiFeatureConfigs = {
  resume_draft: {
    key: "resume_draft",
    label: "生成简历初稿",
    adapter: "openai_prompt",
    requiresQuota: true,
    status: "active",
    ownerModule: "features/resume-studio",
    instruction: "根据学生提供的经历信息，生成一份简洁、可投递的中文简历初稿。",
  },
  experience_rewrite: {
    key: "experience_rewrite",
    label: "优化经历表达",
    adapter: "openai_prompt",
    requiresQuota: true,
    status: "active",
    ownerModule: "features/resume-studio",
    instruction: "将学生提供的经历或单条简历字段直接改写为更清晰、有结果导向的简历要点。即使输入很短，也必须直接返回改写后的中文文本，不能反问、拒绝或要求用户补充信息。只输出 1-4 条可直接粘贴的文本，每条一行；不要输出标题、Markdown、分析过程、待补充事实、风险表达或面试追问。",
  },
  jd_match: {
    key: "jd_match",
    label: "JD 匹配",
    adapter: "openai_prompt",
    requiresQuota: true,
    status: "active",
    ownerModule: "features/resume-studio/jd-match",
    instruction: [
      "只输出岗位匹配分析，严格按照以下五个板块和固定顺序输出：",
      "匹配度：按百分制给出 N/100，并用一句话解释。",
      "匹配亮点：列出 2-4 条简历与 JD 已经匹配的事实。",
      "能力缺口：列出 2-4 条需要补齐的能力、工具、场景或证据。",
      "关键词建议：列出可补充到简历中的岗位关键词，用顿号分隔。",
      "可优化的简历段落方向：指出应优先优化的简历模块和改写方向。",
      "每个板块标题必须独占一行，标题只能是上述五个名称，不得写成 ※匹配度※、### 匹配度 或 **匹配度**。",
      "不要输出 Markdown 标题、加粗符号、※、###、---、表格、代码块或开场寒暄。",
    ].join("\n"),
  },
} satisfies Record<ResumeAiFeature, AiFeatureConfig>;

export function isResumeAiFeature(value: string): value is ResumeAiFeature {
  return resumeAiFeatureValues.includes(value as ResumeAiFeature);
}

export function getAiFeatureConfig(feature: ResumeAiFeature) {
  return aiFeatureConfigs[feature];
}

export function buildAiPrompt(feature: ResumeAiFeature, input: string) {
  const config = getAiFeatureConfig(feature);
  const policyLines = feature === "jd_match"
    ? [
      "你是事实锁定的 JD 匹配分析器，只能基于用户提供的简历事实和岗位 JD 判断。",
      "不得新增公司、数字、奖项、工具、技能或成果；缺少证据时写入能力缺口或可优化方向。",
      "输出必须是纯文本，不使用 Markdown，不出现 ※、###、**、表格或代码块。",
    ]
    : [
      "你是事实锁定的简历表达优化器，只能基于用户提供的事实进行重写。",
      "不得新增公司、数字、奖项、技能或成果；缺少证据时必须标记为：待补充事实。",
      "输出中请区分：可直接使用、待补充事实、风险表达、面试追问。",
      "任何强化后的表述都要能够被用户在面试中解释和举证。",
    ];

  return [
    "You are CareerDeck, a free student resume assistant.",
    "Do not mention paid plans, memberships, purchases, watermarks, or upgrades.",
    ...policyLines,
    `功能：${config.label}`,
    config.instruction,
    "Return useful, plain text Chinese output.",
    "",
    input,
  ].join("\n");
}
