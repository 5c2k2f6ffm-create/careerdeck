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
    instruction: "将学生提供的经历改写为更清晰、有结果导向的简历要点。",
  },
  jd_match: {
    key: "jd_match",
    label: "JD 匹配",
    adapter: "reserved_skill",
    requiresQuota: true,
    status: "reserved",
    ownerModule: "features/resume-studio/jd-match",
    instruction:
      "只输出岗位匹配分析，包括匹配亮点、缺口、关键词建议和可优化的简历段落方向。",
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

  return [
    "You are CareerDeck, a free student resume assistant.",
    "Do not mention paid plans, memberships, purchases, watermarks, or upgrades.",
    `功能：${config.label}`,
    config.instruction,
    "Return useful, plain text Chinese output.",
    "",
    input,
  ].join("\n");
}
