import type {
  EvaluationReport,
  UserFeedback,
  UserFeedbackAction,
} from "@/features/resume-studio/evaluation/evaluation-types";

export const evaluationStorageKey = "careerdeck.resume-studio.evaluation.v1";

type EvaluationStorage = {
  version: 1;
  reports: EvaluationReport[];
  feedback: UserFeedback[];
};

const emptyStorage = (): EvaluationStorage => ({ version: 1, reports: [], feedback: [] });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readStorage(): EvaluationStorage {
  if (typeof window === "undefined") return emptyStorage();
  try {
    const parsed = JSON.parse(window.localStorage.getItem(evaluationStorageKey) ?? "null") as unknown;
    if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.reports) || !Array.isArray(parsed.feedback)) {
      return emptyStorage();
    }
    return parsed as EvaluationStorage;
  } catch {
    return emptyStorage();
  }
}

function writeStorage(value: EvaluationStorage) {
  window.localStorage.setItem(evaluationStorageKey, JSON.stringify(value));
}

export function saveEvaluationReport(report: EvaluationReport) {
  const current = readStorage();
  const reports = [report, ...current.reports.filter((item) => item.id !== report.id)]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 36);
  writeStorage({ ...current, reports });
  return report;
}

export function listUserFeedback(reportId: string) {
  return readStorage().feedback
    .filter((item) => item.reportId === reportId)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export function saveUserFeedback(input: {
  reportId: string;
  suggestionId: string;
  action: UserFeedbackAction;
  reason?: string;
}) {
  const current = readStorage();
  const feedback: UserFeedback = {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? `feedback-${crypto.randomUUID()}` : `feedback-${Date.now().toString(36)}`,
    reportId: input.reportId,
    suggestionId: input.suggestionId,
    action: input.action,
    reason: input.reason?.trim() ?? "",
    createdAt: new Date().toISOString(),
  };
  const entries = [
    feedback,
    ...current.feedback.filter((item) => !(item.reportId === input.reportId && item.suggestionId === input.suggestionId)),
  ].slice(0, 180);
  writeStorage({ ...current, feedback: entries });
  return feedback;
}
