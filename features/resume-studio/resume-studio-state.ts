import { createEmptyJobRequirement } from "@/features/resume-studio/job-requirement";
import type {
  ResumeEducationEntry,
  ResumeExtraEntry,
  ResumeExtraSectionId,
  ResumeField,
  ResumeModuleInstance,
  ResumeSkillEntry,
  ResumeStudioSectionId,
  ResumeStudioAppearance,
  ResumeStudioState,
  ResumeStructuredExperienceEntry,
  ResumeStructuredProjectEntry,
} from "@/features/resume-studio/types";

const moduleTitles: Record<ResumeStudioSectionId, string> = {
  profile: "个人信息",
  summary: "个人简介",
  education: "教育背景",
  experience: "实践经历",
  projects: "项目经历",
  skills: "技能证书",
  certificates: "资格证书",
  languages: "语言能力",
  portfolio: "作品链接",
  custom: "自定义模块",
};

const initiallyInactiveModules = new Set<ResumeStudioSectionId>([
  "certificates",
  "languages",
  "portfolio",
  "custom",
]);

const field = (value = "", visible = true): ResumeField => ({ value, visible });
const id = () => crypto.randomUUID();

export const defaultResumeStudioAppearance: ResumeStudioAppearance = {
  accentColor: "#1f4ea8",
  headingColor: "#111827",
  bodyColor: "#4b5563",
  fontFamily: "microsoft-yahei",
  fontScale: "medium",
  lineHeight: 1.3,
  sectionGap: 10,
  pageMargin: 16,
  borderStyle: "hairline",
  contentWidth: "fit",
  borderRadius: "pill",
};

export function createEmptyEducationEntry(): ResumeEducationEntry {
  return {
    id: id(),
    school: field(),
    degree: field(),
    major: field(),
    gpa: field(),
    startMonth: field(),
    endMonth: field(),
    highlights: [],
  };
}

export function createEmptyExperienceEntry(): ResumeStructuredExperienceEntry {
  return {
    id: id(),
    organization: field(),
    role: field(),
    startMonth: field(),
    endMonth: field(),
    description: field(),
    highlights: [],
  };
}

export function createEmptyProjectEntry(): ResumeStructuredProjectEntry {
  return {
    id: id(),
    name: field(),
    startMonth: field(),
    endMonth: field(),
    description: field(),
    highlights: [],
  };
}

export function createEmptySkillEntry(): ResumeSkillEntry {
  return { id: id(), name: field(), supplement: field() };
}

export function createEmptyExtraEntry(): ResumeExtraEntry {
  return { id: id(), title: field(), subtitle: field(), date: field(), detail: field() };
}

export function createInitialResumeStudioState(
  selectedTemplateId = "professional",
): ResumeStudioState {
  const modules: ResumeModuleInstance[] = Object.entries(moduleTitles).map(([moduleId, title]) => ({
    id: moduleId as ResumeStudioSectionId,
    title,
    active: !initiallyInactiveModules.has(moduleId as ResumeStudioSectionId),
    visible: true,
  }));

  return {
    selectedTemplateId,
    selectedModuleId: "profile",
    photoShape: "circle",
    appearance: { ...defaultResumeStudioAppearance },
    modules,
    profile: {
      photoDataUrl: "",
      name: field("张同学"),
      headline: field("产品运营 / 数据分析方向"),
      age: field("22"),
      gender: field(),
      politicalStatus: field(),
      ethnicity: field("汉族"),
      nativePlace: field("四川成都"),
      maritalStatus: field(),
      yearsOfExperience: field("应届生"),
      highestEducation: field("本科"),
      email: field("zhang@example.com"),
      phone: field("138-0000-0000"),
      wechat: field(),
      location: field("成都"),
      website: field(),
    },
    summary: field("具备校园项目、数据分析和用户研究经验，擅长将复杂信息整理成清晰行动方案。"),
    education: [
      {
        ...createEmptyEducationEntry(),
        school: field("西南交通大学"),
        degree: field("本科"),
        major: field("计算机科学与技术"),
        gpa: field("3.7 / 4.0"),
        startMonth: field("2023-09"),
        endMonth: field("2027-06"),
        highlights: [{ id: id(), value: "专业排名前 10%，获得校级一等奖学金", visible: true }],
      },
    ],
    experience: [
      {
        ...createEmptyExperienceEntry(),
        organization: field("校园职业发展协会"),
        role: field("项目负责人"),
        startMonth: field("2025-03"),
        endMonth: field("2025-07"),
        description: field("组织简历工作坊并分析活动反馈。"),
        highlights: [{ id: id(), value: "覆盖 180+ 名学生，满意度提升至 92%", visible: true }],
      },
    ],
    projects: [
      {
        ...createEmptyProjectEntry(),
        name: field("校招岗位信息整理项目"),
        startMonth: field("2025-03"),
        endMonth: field("2025-07"),
        description: field("对互联网、咨询和金融岗位要求进行结构化整理。"),
        highlights: [{ id: id(), value: "整理 260+ 条岗位要求，归纳 8 类核心能力", visible: true }],
      },
    ],
    skills: [{ ...createEmptySkillEntry(), name: field("英语能力"), supplement: field("CET-4/6，可独立研读医疗 AI、前沿诊疗技术等英文文献与行业报告") }],
    extraSections: {
      certificates: [createEmptyExtraEntry()],
      languages: [createEmptyExtraEntry()],
      portfolio: [createEmptyExtraEntry()],
      custom: [createEmptyExtraEntry()],
    },
    jobRequirement: createEmptyJobRequirement(),
  };
}

export function createBlankResumeStudioState(
  selectedTemplateId = "professional",
): ResumeStudioState {
  const state = createInitialResumeStudioState(selectedTemplateId);

  return {
    ...state,
    profile: {
      photoDataUrl: "",
      name: field(),
      headline: field(),
      age: field(),
      gender: field(),
      politicalStatus: field(),
      ethnicity: field(),
      nativePlace: field(),
      maritalStatus: field(),
      yearsOfExperience: field(),
      highestEducation: field(),
      email: field(),
      phone: field(),
      wechat: field(),
      location: field(),
      website: field(),
    },
    summary: field(),
    education: [createEmptyEducationEntry()],
    experience: [createEmptyExperienceEntry()],
    projects: [createEmptyProjectEntry()],
    skills: [createEmptySkillEntry()],
    extraSections: {
      certificates: [createEmptyExtraEntry()],
      languages: [createEmptyExtraEntry()],
      portfolio: [createEmptyExtraEntry()],
      custom: [createEmptyExtraEntry()],
    },
    jobRequirement: createEmptyJobRequirement(),
  };
}

export function setAppearance(
  state: ResumeStudioState,
  patch: Partial<ResumeStudioAppearance>,
): ResumeStudioState {
  return { ...state, appearance: { ...state.appearance, ...patch } };
}

export function renameModule(
  state: ResumeStudioState,
  moduleId: ResumeStudioSectionId,
  title: string,
): ResumeStudioState {
  return {
    ...state,
    modules: state.modules.map((module) =>
      module.id === moduleId ? { ...module, title: title.trim() || module.title } : module,
    ),
  };
}

export function deleteModule(
  state: ResumeStudioState,
  moduleId: ResumeStudioSectionId,
): ResumeStudioState {
  const modules = state.modules.map((module) =>
    module.id === moduleId ? { ...module, active: false } : module,
  );
  const nextSelected = modules.find((module) => module.active)?.id ?? state.selectedModuleId;
  return { ...state, modules, selectedModuleId: nextSelected };
}

export function restoreModule(
  state: ResumeStudioState,
  moduleId: ResumeStudioSectionId,
): ResumeStudioState {
  return {
    ...state,
    selectedModuleId: moduleId,
    modules: state.modules.map((module) =>
      module.id === moduleId ? { ...module, active: true } : module,
    ),
  };
}

export function selectModule(
  state: ResumeStudioState,
  moduleId: ResumeStudioSectionId,
): ResumeStudioState {
  return { ...state, selectedModuleId: moduleId };
}

export function setModuleVisibility(
  state: ResumeStudioState,
  moduleId: ResumeStudioSectionId,
  visible: boolean,
): ResumeStudioState {
  return {
    ...state,
    modules: state.modules.map((module) =>
      module.id === moduleId ? { ...module, visible } : module,
    ),
  };
}

export function setProfileFieldValue(
  state: ResumeStudioState,
  fieldKey: keyof Omit<ResumeStudioState["profile"], "photoDataUrl">,
  value: string,
): ResumeStudioState {
  return {
    ...state,
    profile: { ...state.profile, [fieldKey]: { ...state.profile[fieldKey], value } },
  };
}

export function setProfileFieldVisibility(
  state: ResumeStudioState,
  fieldKey: keyof Omit<ResumeStudioState["profile"], "photoDataUrl">,
  visible: boolean,
): ResumeStudioState {
  return {
    ...state,
    profile: { ...state.profile, [fieldKey]: { ...state.profile[fieldKey], visible } },
  };
}

export function setSummaryValue(state: ResumeStudioState, value: string): ResumeStudioState {
  return { ...state, summary: { ...state.summary, value } };
}

export function setSummaryVisibility(state: ResumeStudioState, visible: boolean): ResumeStudioState {
  return { ...state, summary: { ...state.summary, visible } };
}

export function setPhoto(
  state: ResumeStudioState,
  photoDataUrl: string,
  photoShape = state.photoShape,
): ResumeStudioState {
  return { ...state, photoShape, profile: { ...state.profile, photoDataUrl } };
}

export function reorderModule(
  state: ResumeStudioState,
  sourceId: ResumeStudioSectionId,
  targetId: ResumeStudioSectionId,
): ResumeStudioState {
  if (sourceId === targetId) return state;
  const modules = [...state.modules];
  const sourceIndex = modules.findIndex((module) => module.id === sourceId);
  const [source] = modules.splice(sourceIndex, 1);
  modules.splice(modules.findIndex((module) => module.id === targetId), 0, source);
  return { ...state, modules };
}

type EntryModuleId = "education" | "experience" | "projects" | "skills";

const emptyEntryFactories = {
  education: createEmptyEducationEntry,
  experience: createEmptyExperienceEntry,
  projects: createEmptyProjectEntry,
  skills: createEmptySkillEntry,
};

export function appendEntry(state: ResumeStudioState, moduleId: EntryModuleId): ResumeStudioState {
  return { ...state, [moduleId]: [...state[moduleId], emptyEntryFactories[moduleId]()] } as ResumeStudioState;
}

export function removeEntry(
  state: ResumeStudioState,
  moduleId: EntryModuleId,
  entryId: string,
): ResumeStudioState {
  return {
    ...state,
    [moduleId]: state[moduleId].filter((entry) => entry.id !== entryId),
  } as ResumeStudioState;
}

function updateEntryField(
  state: ResumeStudioState,
  moduleId: EntryModuleId,
  entryId: string,
  fieldKey: string,
  update: (current: ResumeField) => ResumeField,
) {
  const entries = state[moduleId].map((entry) => {
    if (entry.id !== entryId) return entry;
    const current = (entry as unknown as Record<string, unknown>)[fieldKey];
    if (!current || typeof current !== "object" || !("value" in current)) return entry;
    return { ...entry, [fieldKey]: update(current as ResumeField) };
  });
  return { ...state, [moduleId]: entries } as ResumeStudioState;
}

export function setEntryFieldValue(
  state: ResumeStudioState,
  moduleId: EntryModuleId,
  entryId: string,
  fieldKey: string,
  value: string,
) {
  return updateEntryField(state, moduleId, entryId, fieldKey, (current) => ({ ...current, value }));
}

export function setEntryFieldVisibility(
  state: ResumeStudioState,
  moduleId: EntryModuleId,
  entryId: string,
  fieldKey: string,
  visible: boolean,
) {
  return updateEntryField(state, moduleId, entryId, fieldKey, (current) => ({
    ...current,
    visible,
  }));
}

type HighlightModuleId = "education" | "experience" | "projects";

export function appendHighlight(
  state: ResumeStudioState,
  moduleId: HighlightModuleId,
  entryId: string,
): ResumeStudioState {
  return {
    ...state,
    [moduleId]: state[moduleId].map((entry) =>
      entry.id === entryId
        ? { ...entry, highlights: [...entry.highlights, { id: id(), value: "", visible: true }] }
        : entry,
    ),
  } as ResumeStudioState;
}

export function setHighlightValue(
  state: ResumeStudioState,
  moduleId: HighlightModuleId,
  entryId: string,
  highlightId: string,
  value: string,
): ResumeStudioState {
  return {
    ...state,
    [moduleId]: state[moduleId].map((entry) =>
      entry.id === entryId
        ? {
            ...entry,
            highlights: entry.highlights.map((item) =>
              item.id === highlightId ? { ...item, value } : item,
            ),
          }
        : entry,
    ),
  } as ResumeStudioState;
}

export function removeHighlight(
  state: ResumeStudioState,
  moduleId: HighlightModuleId,
  entryId: string,
  highlightId: string,
): ResumeStudioState {
  return {
    ...state,
    [moduleId]: state[moduleId].map((entry) =>
      entry.id === entryId
        ? { ...entry, highlights: entry.highlights.filter((item) => item.id !== highlightId) }
        : entry,
    ),
  } as ResumeStudioState;
}

export function appendExtraEntry(
  state: ResumeStudioState,
  moduleId: ResumeExtraSectionId,
): ResumeStudioState {
  return {
    ...state,
    extraSections: {
      ...state.extraSections,
      [moduleId]: [...state.extraSections[moduleId], createEmptyExtraEntry()],
    },
  };
}

export function removeExtraEntry(
  state: ResumeStudioState,
  moduleId: ResumeExtraSectionId,
  entryId: string,
): ResumeStudioState {
  return {
    ...state,
    extraSections: {
      ...state.extraSections,
      [moduleId]: state.extraSections[moduleId].filter((entry) => entry.id !== entryId),
    },
  };
}

export function setExtraFieldValue(
  state: ResumeStudioState,
  moduleId: ResumeExtraSectionId,
  entryId: string,
  fieldKey: keyof Omit<ResumeExtraEntry, "id">,
  value: string,
): ResumeStudioState {
  return {
    ...state,
    extraSections: {
      ...state.extraSections,
      [moduleId]: state.extraSections[moduleId].map((entry) =>
        entry.id === entryId
          ? { ...entry, [fieldKey]: { ...entry[fieldKey], value } }
          : entry,
      ),
    },
  };
}

export function setExtraFieldVisibility(
  state: ResumeStudioState,
  moduleId: ResumeExtraSectionId,
  entryId: string,
  fieldKey: keyof Omit<ResumeExtraEntry, "id">,
  visible: boolean,
): ResumeStudioState {
  return {
    ...state,
    extraSections: {
      ...state.extraSections,
      [moduleId]: state.extraSections[moduleId].map((entry) =>
        entry.id === entryId
          ? { ...entry, [fieldKey]: { ...entry[fieldKey], visible } }
          : entry,
      ),
    },
  };
}
