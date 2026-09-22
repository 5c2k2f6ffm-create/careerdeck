export const resumeAiFeatureValues = [
  "resume_draft",
  "experience_rewrite",
  "resume_import_structured",
  "jd_match",
  "ai_output_evaluation",
] as const;

export type ResumeAiFeature = (typeof resumeAiFeatureValues)[number];

const humanResumeWritingGuidance = [
  "低 AI 味写作要求：借鉴公开优秀简历内容的共性方法，但不得复刻、仿写或引用任何平台帖子原文。",
  "优先写清楚岗位相关对象、本人动作、方法/工具、交付物或可验证结果；没有数字就不要编数字。",
  "避免空泛套话和营销腔，例如：赋能、闭环、深度参与、显著提升、全面负责、充分展现、获得一致好评。",
  "句子要像真实学生简历：短句、具体、克制，允许保留课程、实验、调研、整理、复盘等真实但不夸张的经历强度。",
  "每条经历必须经得起面试追问：如果用户无法解释来源或过程，就改成更保守的可证明表达。",
].join("\n");

type AiFeatureConfig = {
  key: ResumeAiFeature;
  label: string;
  adapter: "openai_prompt" | "reserved_skill";
  requiresQuota: boolean;
  status: "active" | "reserved";
  ownerModule: string;
  instruction: string;
  maxOutputTokens?: number;
  responseFormat?: "json_object";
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
  resume_import_structured: {
    key: "resume_import_structured",
    label: "一键导入简历",
    adapter: "openai_prompt",
    requiresQuota: true,
    status: "active",
    ownerModule: "features/resume-studio/import",
    instruction: [
      "将用户粘贴的简历、经历、项目、教育、技能、证书或作品文本抽取为结构化简历导入草稿。",
      "只抽取原文中已经出现的事实，不得新增公司、学校、岗位、时间、奖项、证书、工具、数字、结果或评价。",
      "如果某个字段没有明确证据，返回空字符串、空数组或省略该字段，不要猜测。",
      "先判断每段内容属于哪个板块：产品/研发/课程/作品/课题等成果型内容优先归入 projects；实习、社团、志愿、运营或真实组织岗位优先归入 experience。",
      "对 projects 和 experience 必须继续自行分段：description 只放项目/经历背景、目标、职责范围或一句整体介绍；highlights 放具体动作、方法、工具、产出、结果、迁移价值或可复用能力。",
      "如果用户粘贴的是一整段项目内容，应尽量抽出 name、description 和 2-4 条 highlights；不要把整段原文全部塞进 description。",
      "导入阶段只负责归类和分段，不主动美化、夸大或改成更强的成果表述；需要润色时由用户后续单独触发 AI 润色。",
      "只输出一个合法 JSON 对象，不要输出 Markdown、代码块、注释、解释、寒暄或多余文字。",
      "JSON 顶层字段只能包含：profile, summary, education, experience, projects, skills, certificates, languages, portfolio, custom, unmatchedText。",
      "profile 可包含：name, headline, age, gender, politicalStatus, ethnicity, nativePlace, maritalStatus, yearsOfExperience, highestEducation, email, phone, wechat, location, website。",
      "education 数组项可包含：school, degree, major, gpa, startMonth, endMonth, highlights。",
      "experience 数组项可包含：organization, role, startMonth, endMonth, description, highlights。",
      "projects 数组项可包含：name, startMonth, endMonth, description, highlights。",
      "skills 数组项可包含：name, supplement。",
      "certificates/languages/portfolio/custom 数组项可包含：title, subtitle, date, detail。",
      "所有时间尽量保留原文；若原文已经是 YYYY-MM 或 YYYY.MM 可转为 YYYY-MM，其余不要强行补日或猜月份。",
      "unmatchedText 用数组保留无法可靠归类但可能对简历有用的原文片段。",
    ].join("\n"),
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
  ai_output_evaluation: {
    key: "ai_output_evaluation",
    label: "AI 输出评估",
    adapter: "openai_prompt",
    requiresQuota: true,
    status: "active",
    ownerModule: "features/resume-studio/evaluation",
    instruction: "依据简历事实、JD 和指定 AI 输出，生成严格 JSON 格式的评估报告。评估只判断该输出的岗位相关性、事实一致性、清晰度、风险、关键词覆盖和建议可执行性，不得把 AI 评估写成真人招聘结论。",
    maxOutputTokens: 1400,
    responseFormat: "json_object",
  },
} satisfies Record<ResumeAiFeature, AiFeatureConfig>;

export function isResumeAiFeature(value: string): value is ResumeAiFeature {
  return resumeAiFeatureValues.includes(value as ResumeAiFeature);
}

export function getAiFeatureConfig(feature: ResumeAiFeature): AiFeatureConfig {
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
    : feature === "ai_output_evaluation"
      ? [
        "你是事实锁定的 AI 输出评估器，只能比较用户提供的简历事实、JD 和待评估 AI 输出。",
        "不得新增、猜测、扩写或认可任何未在简历事实中出现的公司、数字、技能、工具、奖项或成果。",
        "输出必须是一个合法 JSON 对象；不要输出 Markdown、代码块、解释、标题或寒暄。",
        "顶层字段必须包含 summary、overallScore、criteria、risks、suggestions；overallScore 和每个 criteria.score 必须是 0-100 的 JSON 数字，不能加引号。",
        "criteria 必须完整包含 positionRelevance、factualConsistency、expressionClarity、riskWording、keywordCoverage、suggestionActionability 六项；每项仅含 score 和 rationale。",
        "risks 和 suggestions 必须是 JSON 数组；没有风险或建议时返回 []，不得省略字段。",
        "报告是 AI 输出的辅助评估，不代表真实招聘人员、人类审核或录用概率。",
      ]
      : feature === "resume_import_structured"
      ? [
        "你是事实锁定的简历内容识别器，只能抽取用户原文中已经出现的事实。",
        "不得润色、扩写、推断、补全或新增任何经历、指标、公司、学校、证书、工具或成果。",
        "输出必须是一个合法 JSON 对象；不要输出 Markdown、代码块、解释、标题或寒暄。",
      ]
      : feature === "experience_rewrite"
        ? [
          "你是事实锁定的简历表达优化器，只能基于用户提供的事实进行重写。",
          "不得新增公司、数字、奖项、技能或成果；缺少证据时不要编造，也不要输出待补充事实占位。",
          "只输出可直接粘贴进简历的中文文本，不输出分析过程、风险提示、面试追问或 Markdown。",
          "任何强化后的表述都要能够被用户在面试中解释和举证。",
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
    feature === "resume_draft" || feature === "experience_rewrite" ? humanResumeWritingGuidance : "",
    config.instruction,
    feature === "resume_import_structured" || feature === "ai_output_evaluation" ? "Return JSON only." : "Return useful, plain text Chinese output.",
    "",
    input,
  ].join("\n");
}
