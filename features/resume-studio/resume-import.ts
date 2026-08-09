import type {
  ResumeEducationEntry,
  ResumeExtraEntry,
  ResumeExtraSectionId,
  ResumeField,
  ResumeHighlight,
  ResumeProfileFields,
  ResumeSkillEntry,
  ResumeStudioSectionId,
  ResumeStudioState,
  ResumeStructuredExperienceEntry,
  ResumeStructuredProjectEntry,
} from "@/features/resume-studio/types";

export type ResumeImportProfile = Partial<Record<keyof Omit<ResumeProfileFields, "photoDataUrl">, string>>;

export type ResumeImportEducationEntry = {
  school?: string;
  degree?: string;
  major?: string;
  gpa?: string;
  startMonth?: string;
  endMonth?: string;
  highlights?: string[];
};

export type ResumeImportExperienceEntry = {
  organization?: string;
  role?: string;
  startMonth?: string;
  endMonth?: string;
  description?: string;
  highlights?: string[];
};

export type ResumeImportProjectEntry = {
  name?: string;
  startMonth?: string;
  endMonth?: string;
  description?: string;
  highlights?: string[];
};

export type ResumeImportSkillEntry = {
  name?: string;
  supplement?: string;
};

export type ResumeImportExtraEntry = {
  title?: string;
  subtitle?: string;
  date?: string;
  detail?: string;
};

export type ResumeImportDraft = {
  profile: ResumeImportProfile;
  summary: string;
  education: ResumeImportEducationEntry[];
  experience: ResumeImportExperienceEntry[];
  projects: ResumeImportProjectEntry[];
  skills: ResumeImportSkillEntry[];
  certificates: ResumeImportExtraEntry[];
  languages: ResumeImportExtraEntry[];
  portfolio: ResumeImportExtraEntry[];
  custom: ResumeImportExtraEntry[];
  unmatchedText: string[];
};

export type ResumeImportParseResult =
  | { ok: true; draft: ResumeImportDraft }
  | { ok: false; message: string };

export type ResumeImportApplyResult = {
  state: ResumeStudioState;
  appliedSections: ResumeStudioSectionId[];
  fieldCount: number;
};

const profileKeys = [
  "name",
  "headline",
  "age",
  "gender",
  "politicalStatus",
  "ethnicity",
  "nativePlace",
  "maritalStatus",
  "yearsOfExperience",
  "highestEducation",
  "email",
  "phone",
  "wechat",
  "location",
  "website",
] as const satisfies Array<keyof ResumeImportProfile>;

const extraSectionIds = ["certificates", "languages", "portfolio", "custom"] as const satisfies ResumeExtraSectionId[];
const entrySectionIds = ["education", "experience", "projects", "skills"] as const;
const maxTextLength = 900;
const maxEntries = 12;
const maxHighlights = 8;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function field(value = "", visible = true): ResumeField {
  return { value, visible };
}

function id() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `import-${Math.random().toString(36).slice(2)}`;
}

function cleanText(value: unknown, maxLength = maxTextLength) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value)
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
}

function cleanMonth(value: unknown) {
  const text = cleanText(value, 40);
  const matched = text.match(/^(\d{4})[./年-](\d{1,2})(?:月)?$/);
  if (!matched) return text;
  return `${matched[1]}-${matched[2].padStart(2, "0")}`;
}

function cleanTextList(value: unknown, limit = maxHighlights) {
  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\n|；|;/)
      : [];
  return Array.from(new Set(items.map((item) => cleanText(item)).filter(Boolean))).slice(0, limit);
}

function hasValue(value: unknown) {
  return cleanText(value).length > 0;
}

function hasFieldValue(current: ResumeField) {
  return current.value.trim().length > 0;
}

function hasImportEntryValue(entry: Record<string, unknown>) {
  return Object.values(entry).some((value) => Array.isArray(value) ? value.some(hasValue) : hasValue(value));
}

function normalizeProfile(value: unknown): ResumeImportProfile {
  if (!isRecord(value)) return {};
  return profileKeys.reduce<ResumeImportProfile>((profile, key) => {
    const text = cleanText(value[key]);
    return text ? { ...profile, [key]: text } : profile;
  }, {});
}

function normalizeEducationEntry(value: unknown): ResumeImportEducationEntry | null {
  if (!isRecord(value)) return null;
  const entry: ResumeImportEducationEntry = {
    school: cleanText(value.school),
    degree: cleanText(value.degree),
    major: cleanText(value.major),
    gpa: cleanText(value.gpa, 80),
    startMonth: cleanMonth(value.startMonth),
    endMonth: cleanMonth(value.endMonth),
    highlights: cleanTextList(value.highlights),
  };
  return hasImportEntryValue(entry as Record<string, unknown>) ? entry : null;
}

function normalizeExperienceEntry(value: unknown): ResumeImportExperienceEntry | null {
  if (!isRecord(value)) return null;
  const entry: ResumeImportExperienceEntry = {
    organization: cleanText(value.organization),
    role: cleanText(value.role),
    startMonth: cleanMonth(value.startMonth),
    endMonth: cleanMonth(value.endMonth),
    description: cleanText(value.description),
    highlights: cleanTextList(value.highlights),
  };
  return hasImportEntryValue(entry as Record<string, unknown>) ? entry : null;
}

function normalizeProjectEntry(value: unknown): ResumeImportProjectEntry | null {
  if (!isRecord(value)) return null;
  const entry: ResumeImportProjectEntry = {
    name: cleanText(value.name),
    startMonth: cleanMonth(value.startMonth),
    endMonth: cleanMonth(value.endMonth),
    description: cleanText(value.description),
    highlights: cleanTextList(value.highlights),
  };
  return hasImportEntryValue(entry as Record<string, unknown>) ? entry : null;
}

function normalizeSkillEntry(value: unknown): ResumeImportSkillEntry | null {
  if (!isRecord(value)) return null;
  const entry: ResumeImportSkillEntry = {
    name: cleanText(value.name, 120),
    supplement: cleanText(value.supplement, 500),
  };
  return hasImportEntryValue(entry as Record<string, unknown>) ? entry : null;
}

function normalizeExtraEntry(value: unknown): ResumeImportExtraEntry | null {
  if (!isRecord(value)) return null;
  const entry: ResumeImportExtraEntry = {
    title: cleanText(value.title, 160),
    subtitle: cleanText(value.subtitle, 300),
    date: cleanMonth(value.date),
    detail: cleanText(value.detail),
  };
  return hasImportEntryValue(entry as Record<string, unknown>) ? entry : null;
}

function normalizeEntries<T>(value: unknown, normalize: (item: unknown) => T | null) {
  return (Array.isArray(value) ? value : [])
    .map(normalize)
    .filter((item): item is T => Boolean(item))
    .slice(0, maxEntries);
}

function emptyDraft(): ResumeImportDraft {
  return {
    profile: {},
    summary: "",
    education: [],
    experience: [],
    projects: [],
    skills: [],
    certificates: [],
    languages: [],
    portfolio: [],
    custom: [],
    unmatchedText: [],
  };
}

export function normalizeResumeImportDraft(value: unknown): ResumeImportDraft {
  if (!isRecord(value)) return emptyDraft();
  return {
    profile: normalizeProfile(value.profile),
    summary: cleanText(value.summary),
    education: normalizeEntries(value.education, normalizeEducationEntry),
    experience: normalizeEntries(value.experience, normalizeExperienceEntry),
    projects: normalizeEntries(value.projects, normalizeProjectEntry),
    skills: normalizeEntries(value.skills, normalizeSkillEntry),
    certificates: normalizeEntries(value.certificates, normalizeExtraEntry),
    languages: normalizeEntries(value.languages, normalizeExtraEntry),
    portfolio: normalizeEntries(value.portfolio, normalizeExtraEntry),
    custom: normalizeEntries(value.custom, normalizeExtraEntry),
    unmatchedText: cleanTextList(value.unmatchedText, 12),
  };
}

function extractJsonObject(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return text.trim();
  return text.slice(start, end + 1);
}

export function parseResumeImportResult(text: string): ResumeImportParseResult {
  try {
    const draft = normalizeResumeImportDraft(JSON.parse(extractJsonObject(text)));
    return getResumeImportDraftCount(draft) > 0
      ? { ok: true, draft }
      : { ok: false, message: "AI 没有识别出可导入的简历内容，请补充更多原文后重试。" };
  } catch {
    return { ok: false, message: "AI 返回的导入草稿格式异常，请重新识别或缩短文本。" };
  }
}

function highlight(value: string): ResumeHighlight {
  return { id: id(), value, visible: true };
}

function educationEntry(item: ResumeImportEducationEntry): ResumeEducationEntry {
  return {
    id: id(),
    school: field(item.school),
    degree: field(item.degree),
    major: field(item.major),
    gpa: field(item.gpa),
    startMonth: field(item.startMonth),
    endMonth: field(item.endMonth),
    highlights: (item.highlights ?? []).map(highlight),
  };
}

function experienceEntry(item: ResumeImportExperienceEntry): ResumeStructuredExperienceEntry {
  return {
    id: id(),
    organization: field(item.organization),
    role: field(item.role),
    startMonth: field(item.startMonth),
    endMonth: field(item.endMonth),
    description: field(item.description),
    highlights: (item.highlights ?? []).map(highlight),
  };
}

function projectEntry(item: ResumeImportProjectEntry): ResumeStructuredProjectEntry {
  return {
    id: id(),
    name: field(item.name),
    startMonth: field(item.startMonth),
    endMonth: field(item.endMonth),
    description: field(item.description),
    highlights: (item.highlights ?? []).map(highlight),
  };
}

function skillEntry(item: ResumeImportSkillEntry): ResumeSkillEntry {
  return { id: id(), name: field(item.name), supplement: field(item.supplement) };
}

function extraEntry(item: ResumeImportExtraEntry): ResumeExtraEntry {
  return {
    id: id(),
    title: field(item.title),
    subtitle: field(item.subtitle),
    date: field(item.date),
    detail: field(item.detail),
  };
}

function normalizeKey(value: string) {
  return value.replace(/\s+/g, "").toLowerCase();
}

function isBlankEducation(entry: ResumeEducationEntry) {
  return ![entry.school, entry.degree, entry.major, entry.gpa, entry.startMonth, entry.endMonth].some(hasFieldValue)
    && entry.highlights.every((item) => !item.value.trim());
}

function isBlankExperience(entry: ResumeStructuredExperienceEntry) {
  return ![entry.organization, entry.role, entry.startMonth, entry.endMonth, entry.description].some(hasFieldValue)
    && entry.highlights.every((item) => !item.value.trim());
}

function isBlankProject(entry: ResumeStructuredProjectEntry) {
  return ![entry.name, entry.startMonth, entry.endMonth, entry.description].some(hasFieldValue)
    && entry.highlights.every((item) => !item.value.trim());
}

function isBlankSkill(entry: ResumeSkillEntry) {
  return ![entry.name, entry.supplement].some(hasFieldValue);
}

function isBlankExtra(entry: ResumeExtraEntry) {
  return ![entry.title, entry.subtitle, entry.date, entry.detail].some(hasFieldValue);
}

function mergeEntries<T>(
  current: T[],
  imported: T[],
  isBlank: (entry: T) => boolean,
  fingerprint: (entry: T) => string,
) {
  if (!imported.length) return current;
  const base = current.length === 1 && isBlank(current[0]) ? [] : current;
  const seen = new Set(base.map(fingerprint).filter(Boolean));
  const additions = imported.filter((entry) => {
    const key = fingerprint(entry);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return additions.length ? [...base, ...additions] : current;
}

function activateImportedModules(state: ResumeStudioState, sections: Set<ResumeStudioSectionId>) {
  return {
    ...state,
    modules: state.modules.map((module) =>
      sections.has(module.id) ? { ...module, active: true, visible: true } : module,
    ),
  };
}

export function applyResumeImportDraft(state: ResumeStudioState, draft: ResumeImportDraft): ResumeImportApplyResult {
  let next = state;
  let fieldCount = 0;
  const appliedSections = new Set<ResumeStudioSectionId>();

  const profile = profileKeys.reduce<ResumeProfileFields>((currentProfile, key) => {
    const imported = draft.profile[key];
    if (!imported || hasFieldValue(currentProfile[key])) return currentProfile;
    fieldCount += 1;
    appliedSections.add("profile");
    return { ...currentProfile, [key]: { ...currentProfile[key], value: imported } };
  }, next.profile);
  next = { ...next, profile };

  if (draft.summary && !hasFieldValue(next.summary)) {
    next = { ...next, summary: { ...next.summary, value: draft.summary } };
    fieldCount += 1;
    appliedSections.add("summary");
  }

  const education = mergeEntries(next.education, draft.education.map(educationEntry), isBlankEducation, (entry) => normalizeKey([entry.school.value, entry.major.value, entry.degree.value, entry.startMonth.value, entry.endMonth.value].join("|")));
  if (education !== next.education) {
    fieldCount += education.length - (next.education.length === 1 && isBlankEducation(next.education[0]) ? 0 : next.education.length);
    next = { ...next, education };
    appliedSections.add("education");
  }

  const experience = mergeEntries(next.experience, draft.experience.map(experienceEntry), isBlankExperience, (entry) => normalizeKey([entry.organization.value, entry.role.value, entry.startMonth.value, entry.endMonth.value].join("|")));
  if (experience !== next.experience) {
    fieldCount += experience.length - (next.experience.length === 1 && isBlankExperience(next.experience[0]) ? 0 : next.experience.length);
    next = { ...next, experience };
    appliedSections.add("experience");
  }

  const projects = mergeEntries(next.projects, draft.projects.map(projectEntry), isBlankProject, (entry) => normalizeKey([entry.name.value, entry.startMonth.value, entry.endMonth.value].join("|")));
  if (projects !== next.projects) {
    fieldCount += projects.length - (next.projects.length === 1 && isBlankProject(next.projects[0]) ? 0 : next.projects.length);
    next = { ...next, projects };
    appliedSections.add("projects");
  }

  const skills = mergeEntries(next.skills, draft.skills.map(skillEntry), isBlankSkill, (entry) => normalizeKey(entry.name.value || entry.supplement.value));
  if (skills !== next.skills) {
    fieldCount += skills.length - (next.skills.length === 1 && isBlankSkill(next.skills[0]) ? 0 : next.skills.length);
    next = { ...next, skills };
    appliedSections.add("skills");
  }

  const extraSections = { ...next.extraSections };
  for (const sectionId of extraSectionIds) {
    const imported = draft[sectionId].map(extraEntry);
    const merged = mergeEntries(extraSections[sectionId], imported, isBlankExtra, (entry) => normalizeKey([entry.title.value, entry.subtitle.value, entry.date.value].join("|")));
    if (merged !== extraSections[sectionId]) {
      fieldCount += merged.length - (extraSections[sectionId].length === 1 && isBlankExtra(extraSections[sectionId][0]) ? 0 : extraSections[sectionId].length);
      extraSections[sectionId] = merged;
      appliedSections.add(sectionId);
    }
  }
  next = { ...next, extraSections };
  next = activateImportedModules(next, appliedSections);

  return { state: next, appliedSections: Array.from(appliedSections), fieldCount };
}

export function getResumeImportDraftCount(draft: ResumeImportDraft) {
  const profileCount = Object.values(draft.profile).filter(Boolean).length;
  return profileCount
    + (draft.summary ? 1 : 0)
    + entrySectionIds.reduce((total, sectionId) => total + draft[sectionId].length, 0)
    + extraSectionIds.reduce((total, sectionId) => total + draft[sectionId].length, 0)
    + draft.unmatchedText.length;
}

export function summarizeResumeImportDraft(draft: ResumeImportDraft) {
  const summaries: string[] = [];
  const profileCount = Object.values(draft.profile).filter(Boolean).length;
  if (profileCount) summaries.push(`个人信息 ${profileCount} 项`);
  if (draft.summary) summaries.push("个人简介 1 段");
  if (draft.education.length) summaries.push(`教育背景 ${draft.education.length} 条`);
  if (draft.experience.length) summaries.push(`实践经历 ${draft.experience.length} 条`);
  if (draft.projects.length) summaries.push(`项目经历 ${draft.projects.length} 条`);
  if (draft.skills.length) summaries.push(`技能证书 ${draft.skills.length} 条`);
  if (draft.certificates.length) summaries.push(`资格证书 ${draft.certificates.length} 条`);
  if (draft.languages.length) summaries.push(`语言能力 ${draft.languages.length} 条`);
  if (draft.portfolio.length) summaries.push(`作品链接 ${draft.portfolio.length} 条`);
  if (draft.custom.length) summaries.push(`自定义内容 ${draft.custom.length} 条`);
  if (draft.unmatchedText.length) summaries.push(`待人工确认 ${draft.unmatchedText.length} 条`);
  return summaries;
}
