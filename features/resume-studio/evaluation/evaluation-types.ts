import { z } from "zod";

export const evaluationCriterionKeys = [
  "positionRelevance",
  "factualConsistency",
  "expressionClarity",
  "riskWording",
  "keywordCoverage",
  "suggestionActionability",
] as const;

export type EvaluationCriterionKey = (typeof evaluationCriterionKeys)[number];

const criterionSchema = z.object({
  score: z.coerce.number().int().min(0).max(100),
  rationale: z.string().trim().min(1).max(360),
});

const riskSchema = z.object({
  level: z.enum(["low", "medium", "high"]),
  text: z.string().trim().min(1).max(300),
  evidence: z.string().trim().max(300).default(""),
});

const suggestionSchema = z.object({
  priority: z.enum(["high", "medium", "low"]),
  title: z.string().trim().min(1).max(120),
  detail: z.string().trim().min(1).max(360),
  target: z.string().trim().max(120).default(""),
});

export const evaluationModelOutputSchema = z.object({
  summary: z.string().trim().min(1).max(600),
  overallScore: z.coerce.number().int().min(0).max(100),
  criteria: z.object({
    positionRelevance: criterionSchema,
    factualConsistency: criterionSchema,
    expressionClarity: criterionSchema,
    riskWording: criterionSchema,
    keywordCoverage: criterionSchema,
    suggestionActionability: criterionSchema,
  }),
  risks: z.array(riskSchema).max(6).default([]),
  suggestions: z.array(suggestionSchema).max(6).default([]),
});

export type EvaluationModelOutput = z.infer<typeof evaluationModelOutputSchema>;

export type EvaluationReport = Omit<EvaluationModelOutput, "risks" | "suggestions"> & {
  id: string;
  resumeId: string;
  source: "jd_match";
  createdAt: string;
  contextHash: string;
  risks: Array<EvaluationModelOutput["risks"][number] & { id: string }>;
  suggestions: Array<EvaluationModelOutput["suggestions"][number] & { id: string }>;
};

export const userFeedbackActions = ["adopted", "rejected", "needs_revision"] as const;
export type UserFeedbackAction = (typeof userFeedbackActions)[number];

export type UserFeedback = {
  id: string;
  reportId: string;
  suggestionId: string;
  action: UserFeedbackAction;
  reason: string;
  createdAt: string;
};
