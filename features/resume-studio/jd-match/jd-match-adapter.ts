import type { ResumeStudioDraft } from "@/features/resume-studio/types";
import {
  getAiFeatureConfig,
  type ResumeAiFeature,
} from "@/lib/ai/ai-feature-registry";

export const jdMatchFeatureKey = "jd_match" satisfies ResumeAiFeature;

const maxJobDescriptionChars = 6000;

export type JdMatchRequestPayload = {
  feature: typeof jdMatchFeatureKey;
  input: string;
  resumeId?: string;
};

export function getJdMatchChannel() {
  const config = getAiFeatureConfig(jdMatchFeatureKey);

  return {
    feature: config.key,
    label: config.label,
    status: config.status,
    adapter: config.adapter,
    endpoint: "/api/ai/resume" as const,
    ownerModule: config.ownerModule,
    requiresQuota: config.requiresQuota,
    maxJobDescriptionChars,
  };
}

export function isJdMatchReadyToSubmit(jobDescription: string) {
  const normalizedDescription = jobDescription.trim();

  return (
    normalizedDescription.length > 0 &&
    normalizedDescription.length <= maxJobDescriptionChars
  );
}

function summarizeList(label: string, values: string[]) {
  return values.length ? `${label}：${values.join("、")}` : `${label}：未填写`;
}

function summarizeResumeDraft(draft: ResumeStudioDraft) {
  return [
    `姓名：${draft.name || "未填写"}`,
    `求职方向：${draft.headline || "未填写"}`,
    `联系方式：${draft.contact || "未填写"}`,
    `个人简介：${draft.summary || "未填写"}`,
    `教育背景：${draft.education || "未填写"}`,
    "实践经历：",
    draft.experiences.length
      ? draft.experiences
          .map(
            (experience) =>
              `- ${experience.role} / ${experience.organization} / ${experience.period}\n  ${experience.bullets.join("\n  ")}`,
          )
          .join("\n")
      : "- 未填写",
    "项目经历：",
    draft.projects.length
      ? draft.projects
          .map(
            (project) =>
              `- ${project.name}：${project.description}\n  ${project.bullets.join("\n  ")}`,
          )
          .join("\n")
      : "- 未填写",
    summarizeList("技能证书", draft.skills),
  ].join("\n");
}

export function buildJdMatchRequestPayload({
  draft,
  jobDescription,
  resumeId,
}: {
  draft: ResumeStudioDraft;
  jobDescription: string;
  resumeId?: string;
}): JdMatchRequestPayload {
  const input = [
    "简历摘要：",
    summarizeResumeDraft(draft),
    "",
    "岗位 JD：",
    jobDescription.trim(),
  ].join("\n");

  return {
    feature: jdMatchFeatureKey,
    input,
    ...(resumeId ? { resumeId } : {}),
  };
}

