export type ResumeTemplateCategory =
  | "core"
  | "campus"
  | "tech"
  | "business"
  | "creative"
  | "layout";

export type ResumeTemplateLayout =
  | "single-column"
  | "two-column"
  | "sidebar"
  | "timeline"
  | "compact";

export type ResumeTemplateTheme =
  | "ink"
  | "blue"
  | "graphite"
  | "warm"
  | "green";

export type ResumeStudioSectionId =
  | "profile"
  | "summary"
  | "education"
  | "experience"
  | "projects"
  | "skills";

export type ResumeStudioPhotoShape = "circle" | "id-photo";

export type ResumeStudioTemplate = {
  id: string;
  name: string;
  sourceFamily: string;
  category: ResumeTemplateCategory;
  description: string;
  preview: string;
  featured: boolean;
  featuredRank: number | null;
  status: "live" | "planned";
  layout: ResumeTemplateLayout;
  theme: ResumeTemplateTheme;
  sections: string[];
};

export type ResumeStudioExperience = {
  id: string;
  role: string;
  organization: string;
  period: string;
  bullets: string[];
};

export type ResumeStudioProject = {
  id: string;
  name: string;
  description: string;
  bullets: string[];
};

export type ResumeStudioDraft = {
  id: string;
  templateId: string;
  name: string;
  headline: string;
  contact: string;
  summary: string;
  education: string;
  experiences: ResumeStudioExperience[];
  projects: ResumeStudioProject[];
  skills: string[];
};

export type ResumeField<T = string> = {
  value: T;
  visible: boolean;
};

export type ResumeModuleInstance = {
  id: ResumeStudioSectionId;
  title: string;
  active: boolean;
  visible: boolean;
};

export type ResumeHighlight = {
  id: string;
  value: string;
  visible: boolean;
};

export type ResumeEducationEntry = {
  id: string;
  school: ResumeField;
  degree: ResumeField;
  major: ResumeField;
  gpa: ResumeField;
  startMonth: ResumeField;
  endMonth: ResumeField;
  highlights: ResumeHighlight[];
};

export type ResumeStructuredExperienceEntry = {
  id: string;
  organization: ResumeField;
  role: ResumeField;
  startMonth: ResumeField;
  endMonth: ResumeField;
  description: ResumeField;
  highlights: ResumeHighlight[];
};

export type ResumeStructuredProjectEntry = {
  id: string;
  name: ResumeField;
  startMonth: ResumeField;
  endMonth: ResumeField;
  description: ResumeField;
  highlights: ResumeHighlight[];
};

export type ResumeSkillEntry = {
  id: string;
  name: ResumeField;
  level: ResumeField;
  date: ResumeField;
};

export type ResumeProfileFields = {
  photoDataUrl: string;
  name: ResumeField;
  headline: ResumeField;
  age: ResumeField;
  gender: ResumeField;
  politicalStatus: ResumeField;
  ethnicity: ResumeField;
  nativePlace: ResumeField;
  maritalStatus: ResumeField;
  yearsOfExperience: ResumeField;
  highestEducation: ResumeField;
  email: ResumeField;
  phone: ResumeField;
  wechat: ResumeField;
  location: ResumeField;
  website: ResumeField;
};

export type ResumeStudioState = {
  selectedTemplateId: string;
  selectedModuleId: ResumeStudioSectionId;
  photoShape: ResumeStudioPhotoShape;
  modules: ResumeModuleInstance[];
  profile: ResumeProfileFields;
  summary: ResumeField;
  education: ResumeEducationEntry[];
  experience: ResumeStructuredExperienceEntry[];
  projects: ResumeStructuredProjectEntry[];
  skills: ResumeSkillEntry[];
};
