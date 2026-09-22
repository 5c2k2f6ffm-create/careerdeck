import {
  createResumeStudioSnapshot,
  parseResumeStudioSnapshot,
  type ResumeStudioSnapshot,
} from "@/features/resume-studio/resume-studio-storage";
import type { ResumeStudioState } from "@/features/resume-studio/types";

export const resumeStudioLibraryStorageKey = "careerdeck.resume-studio.library.v1";
export const localResumeIdPrefix = "local-";

export type LocalResumeSummary = {
  id: string;
  title: string;
  updatedAt: string;
  templateId: string;
};

export type LocalResumeRecord = LocalResumeSummary & {
  snapshot: ResumeStudioSnapshot;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readLibrary(): LocalResumeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(resumeStudioLibraryStorageKey);
    const parsed = raw ? JSON.parse(raw) as unknown : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      if (!isRecord(item) || typeof item.id !== "string" || typeof item.title !== "string") return [];
      if (typeof item.updatedAt !== "string" || typeof item.templateId !== "string") return [];
      const snapshotRaw = JSON.stringify(item.snapshot ?? null);
      const snapshot = parseResumeStudioSnapshot(snapshotRaw);
      return snapshot ? [{ id: item.id, title: item.title, updatedAt: item.updatedAt, templateId: snapshot.state.selectedTemplateId, snapshot }] : [];
    });
  } catch {
    return [];
  }
}

function writeLibrary(records: LocalResumeRecord[]) {
  window.localStorage.setItem(resumeStudioLibraryStorageKey, JSON.stringify(records));
}

export function createLocalResumeId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${localResumeIdPrefix}${crypto.randomUUID()}`;
  }
  return `${localResumeIdPrefix}${Date.now().toString(36)}`;
}

export function isLocalResumeId(id: string) {
  return id.startsWith(localResumeIdPrefix);
}

export function getLocalResumeTitle(state: ResumeStudioState) {
  return state.profile.name.value.trim() || "未命名简历";
}

export function listLocalResumeSummaries(): LocalResumeSummary[] {
  return readLibrary()
    .map(({ id, title, updatedAt, templateId }) => ({ id, title, updatedAt, templateId }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function loadLocalResume(id: string) {
  return readLibrary().find((record) => record.id === id) ?? null;
}

export function saveLocalResume(id: string, state: ResumeStudioState) {
  const snapshot = createResumeStudioSnapshot(state);
  const updatedAt = snapshot.savedAt;
  const nextRecord: LocalResumeRecord = {
    id,
    title: getLocalResumeTitle(state),
    updatedAt,
    templateId: state.selectedTemplateId,
    snapshot,
  };
  const records = readLibrary().filter((record) => record.id !== id);
  writeLibrary([nextRecord, ...records]);
  return nextRecord;
}

export function deleteLocalResume(id: string) {
  writeLibrary(readLibrary().filter((record) => record.id !== id));
}
