import type {
  ResumeStudioDraft,
  ResumeStudioPhotoShape,
  ResumeStudioSectionId,
} from "@/features/resume-studio/types";

export const resumeStudioStorageKey = "careerdeck.resume-studio.v1";

const defaultSectionIds: ResumeStudioSectionId[] = [
  "profile",
  "summary",
  "education",
  "experience",
  "projects",
  "skills",
];

export type ResumeStudioSnapshot = {
  version: 1;
  savedAt: string;
  selectedTemplateId: string;
  photoShape: ResumeStudioPhotoShape;
  sectionOrder: ResumeStudioSectionId[];
  draft: ResumeStudioDraft;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSectionId(value: unknown): value is ResumeStudioSectionId {
  return typeof value === "string" && defaultSectionIds.includes(value as ResumeStudioSectionId);
}

function normalizeSectionOrder(value: unknown): ResumeStudioSectionId[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const seen = new Set<ResumeStudioSectionId>();
  const orderedSections = value.filter((sectionId): sectionId is ResumeStudioSectionId => {
    if (!isSectionId(sectionId) || seen.has(sectionId)) {
      return false;
    }

    seen.add(sectionId);
    return true;
  });

  return orderedSections.length === defaultSectionIds.length ? orderedSections : null;
}

function isDraft(value: unknown): value is ResumeStudioDraft {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.templateId === "string" &&
    typeof value.name === "string" &&
    typeof value.headline === "string" &&
    typeof value.contact === "string" &&
    typeof value.summary === "string" &&
    typeof value.education === "string" &&
    Array.isArray(value.experiences) &&
    Array.isArray(value.projects) &&
    Array.isArray(value.skills)
  );
}

export function createResumeStudioSnapshot({
  draft,
  photoShape,
  sectionOrder,
  selectedTemplateId,
}: {
  draft: ResumeStudioDraft;
  photoShape: ResumeStudioPhotoShape;
  sectionOrder: ResumeStudioSectionId[];
  selectedTemplateId: string;
}): ResumeStudioSnapshot {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    selectedTemplateId,
    photoShape,
    sectionOrder,
    draft,
  };
}

export function parseResumeStudioSnapshot(value: string): ResumeStudioSnapshot | null {
  try {
    const parsed = JSON.parse(value) as unknown;

    if (!isRecord(parsed) || parsed.version !== 1 || !isDraft(parsed.draft)) {
      return null;
    }

    const sectionOrder = normalizeSectionOrder(parsed.sectionOrder);
    const photoShape = parsed.photoShape;

    if (
      typeof parsed.savedAt !== "string" ||
      typeof parsed.selectedTemplateId !== "string" ||
      !sectionOrder ||
      (photoShape !== "circle" && photoShape !== "id-photo")
    ) {
      return null;
    }

    return {
      version: 1,
      savedAt: parsed.savedAt,
      selectedTemplateId: parsed.selectedTemplateId,
      photoShape,
      sectionOrder,
      draft: parsed.draft,
    };
  } catch {
    return null;
  }
}

