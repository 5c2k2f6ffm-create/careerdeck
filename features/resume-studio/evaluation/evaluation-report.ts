import {
  evaluationModelOutputSchema,
  type EvaluationModelOutput,
  type EvaluationReport,
} from "@/features/resume-studio/evaluation/evaluation-types";

const maxResumeContextChars = 1800;
const maxJdContextChars = 1200;
const maxOutputContextChars = 1400;

function clip(value: string, limit: number) {
  const normalized = value.trim();
  return normalized.length > limit ? `${normalized.slice(0, limit)}...` : normalized;
}

function createId(prefix: string) {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${Date.now().toString(36)}`;
}

export function createEvaluationContextHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function buildJdOutputEvaluationInput(input: {
  resumeInput: string;
  jobRequirement: string;
  jdMatchOutput: string;
}) {
  const resumeInput = clip(input.resumeInput, maxResumeContextChars);
  const jobRequirement = clip(input.jobRequirement, maxJdContextChars);
  const jdMatchOutput = clip(input.jdMatchOutput, maxOutputContextChars);

  return [
    "请评估下方 CareerDeck AI JD 匹配输出的质量。只能依据提供的简历事实、JD 与 AI 输出判断，不得补充或猜测经历。",
    "返回一个合法 JSON 对象，不要 Markdown、代码块、标题或额外说明。",
    "JSON 顶层字段必须且只能为：summary, overallScore, criteria, risks, suggestions。",
    "criteria 必须包含 positionRelevance, factualConsistency, expressionClarity, riskWording, keywordCoverage, suggestionActionability；每项均为 { score: 0-100 整数, rationale: 字符串 }。",
    "risks 是最多 6 项的数组，每项为 { level: low|medium|high, text: 字符串, evidence: 字符串 }；没有风险时返回 []。",
    "suggestions 是 1-6 项的数组，每项为 { priority: high|medium|low, title: 字符串, detail: 字符串, target: 字符串 }。建议必须具体、可由学生执行，不得建议编造事实或关键词堆砌。",
    "评分含义：事实一致性和风险措辞分数越高，表示越安全；报告是 AI 输出评估，不是人工招聘结论。",
    "",
    "简历事实：",
    resumeInput,
    "",
    "岗位 JD：",
    jobRequirement,
    "",
    "待评估的 AI JD 匹配输出：",
    jdMatchOutput,
  ].join("\n");
}

function extractJson(value: string) {
  const trimmed = value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return start >= 0 && end >= start ? trimmed.slice(start, end + 1) : "";
}

export function parseEvaluationModelOutput(value: string): EvaluationModelOutput | null {
  try {
    const parsed = JSON.parse(extractJson(value)) as unknown;
    const result = evaluationModelOutputSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function createEvaluationReport(input: {
  output: EvaluationModelOutput;
  resumeId: string;
  contextHash: string;
  createdAt?: string;
}): EvaluationReport {
  return {
    ...input.output,
    id: createId("evaluation"),
    resumeId: input.resumeId,
    source: "jd_match",
    createdAt: input.createdAt ?? new Date().toISOString(),
    contextHash: input.contextHash,
    risks: input.output.risks.map((risk) => ({ ...risk, id: createId("risk") })),
    suggestions: input.output.suggestions.map((suggestion) => ({ ...suggestion, id: createId("suggestion") })),
  };
}
