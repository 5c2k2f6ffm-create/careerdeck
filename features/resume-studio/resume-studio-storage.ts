import { normalizeJobRequirement } from "@/features/resume-studio/job-requirement";
import { createInitialResumeStudioState } from "@/features/resume-studio/resume-studio-state";
import { normalizeResumeTemplateId } from "@/features/resume-studio/template-catalog";
import type {
  ResumeStudioDraft,
  ResumeStudioPhotoShape,
  ResumeStudioSectionId,
  ResumeStudioState,
} from "@/features/resume-studio/types";

export const resumeStudioStorageKey = "careerdeck.resume-studio.v1";

export type ResumeStudioSnapshot = {
  version: 2;
  savedAt: string;
  state: ResumeStudioState;
};

type LegacySnapshot = {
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

function isStructuredState(value: unknown): value is ResumeStudioState {
  if (!isRecord(value)) return false;
  return (
    typeof value.selectedTemplateId === "string" &&
    typeof value.selectedModuleId === "string" &&
    Array.isArray(value.modules) &&
    isRecord(value.profile) &&
    isRecord(value.summary) &&
    Array.isArray(value.education) &&
    Array.isArray(value.experience) &&
    Array.isArray(value.projects) &&
    Array.isArray(value.skills)
  );
}

function isLegacySnapshot(value: unknown): value is LegacySnapshot {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.draft)) return false;
  return (
    typeof value.savedAt === "string" &&
    typeof value.selectedTemplateId === "string" &&
    (value.photoShape === "circle" || value.photoShape === "id-photo") &&
    Array.isArray(value.sectionOrder) &&
    typeof value.draft.name === "string" &&
    typeof value.draft.education === "string"
  );
}

function migrateLegacy(snapshot: LegacySnapshot): ResumeStudioSnapshot {
  const state = createInitialResumeStudioState(normalizeResumeTemplateId(snapshot.selectedTemplateId));
  const contactParts = snapshot.draft.contact.split(/[·|]/).map((part) => part.trim()).filter(Boolean);
  const educationParts = snapshot.draft.education.split(/[·|]/).map((part) => part.trim()).filter(Boolean);

  state.photoShape = snapshot.photoShape;
  state.profile.name.value = snapshot.draft.name;
  state.profile.headline.value = snapshot.draft.headline;
  state.profile.email.value = contactParts[0] ?? "";
  state.profile.phone.value = contactParts[1] ?? "";
  state.profile.location.value = contactParts[2] ?? "";
  state.summary.value = snapshot.draft.summary;
  state.education[0].school.value = educationParts[0] ?? snapshot.draft.education;
  state.education[0].major.value = educationParts[1] ?? "";
  state.education[0].degree.value = educationParts[2] ?? "";
  state.education[0].startMonth.value = "";
  state.education[0].endMonth.value = "";
  const orderedLegacyModules = snapshot.sectionOrder
    .map((moduleId) => state.modules.find((module) => module.id === moduleId))
    .filter((module): module is ResumeStudioState["modules"][number] => Boolean(module));
  const legacyModuleIds = new Set(orderedLegacyModules.map((module) => module.id));
  state.modules = [
    ...orderedLegacyModules,
    ...state.modules.filter((module) => !legacyModuleIds.has(module.id)),
  ];

  state.experience = snapshot.draft.experiences.map((experience) => ({
    id: experience.id,
    organization: { value: experience.organization, visible: true },
    role: { value: experience.role, visible: true },
    startMonth: { value: "", visible: true },
    endMonth: { value: "", visible: true },
    description: { value: "", visible: true },
    highlights: experience.bullets.map((value, index) => ({ id: `${experience.id}-${index}`, value, visible: true })),
  }));
  state.projects = snapshot.draft.projects.map((project) => ({
    id: project.id,
    name: { value: project.name, visible: true },
    startMonth: { value: "", visible: true },
    endMonth: { value: "", visible: true },
    description: { value: project.description, visible: true },
    highlights: project.bullets.map((value, index) => ({ id: `${project.id}-${index}`, value, visible: true })),
  }));
  state.skills = snapshot.draft.skills.map((value, index) => ({
    id: `legacy-skill-${index}`,
    name: { value, visible: true },
    supplement: { value: "", visible: true },
  }));

  return { version: 2, savedAt: snapshot.savedAt, state };
}

function normalizeStructuredState(state: ResumeStudioState): ResumeStudioState {
  const selectedTemplateId = normalizeResumeTemplateId(state.selectedTemplateId);
  const defaults = createInitialResumeStudioState(selectedTemplateId);
  const existingIds = new Set(state.modules.map((module) => module.id));
  const skills = state.skills.map((entry) => {
    const legacyEntry = entry as unknown as Record<string, unknown>;
    const fallbackField = { value: "", visible: true };
    const supplement = legacyEntry.supplement ?? legacyEntry.level ?? fallbackField;
    return {
      id: typeof legacyEntry.id === "string" ? legacyEntry.id : crypto.randomUUID(),
      name: isRecord(legacyEntry.name) ? legacyEntry.name as ResumeStudioState["skills"][number]["name"] : fallbackField,
      supplement: isRecord(supplement) ? supplement as ResumeStudioState["skills"][number]["supplement"] : fallbackField,
    };
  });
  return {
    ...defaults,
    ...state,
    selectedTemplateId,
    appearance: { ...defaults.appearance, ...(state.appearance ?? {}) },
    modules: [
      ...state.modules,
      ...defaults.modules.filter((module) => !existingIds.has(module.id)),
    ],
    skills,
    extraSections: state.extraSections ?? defaults.extraSections,
    jobRequirement: normalizeJobRequirement((state as unknown as { jobRequirement?: unknown }).jobRequirement),
  };
}

export function createResumeStudioSnapshot(state: ResumeStudioState): ResumeStudioSnapshot {
  return { version: 2, savedAt: new Date().toISOString(), state };
}

export function serializeResumeStudioSnapshot(snapshot: ResumeStudioSnapshot) {
  return JSON.stringify(snapshot);
}

export function parseResumeStudioSnapshot(value: string): ResumeStudioSnapshot | null {
  try {
    const parsed = JSON.parse(value) as unknown;
    if (isRecord(parsed) && parsed.version === 2 && typeof parsed.savedAt === "string" && isStructuredState(parsed.state)) {
      return { version: 2, savedAt: parsed.savedAt, state: normalizeStructuredState(parsed.state) };
    }
    return isLegacySnapshot(parsed) ? migrateLegacy(parsed) : null;
  } catch {
    return null;
  }
}
