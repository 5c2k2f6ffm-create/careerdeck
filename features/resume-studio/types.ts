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
  | "skills"
  | "certificates"
  | "languages"
  | "portfolio"
  | "custom";

export type ResumeExtraSectionId = "certificates" | "languages" | "portfolio" | "custom";

export type ResumeStudioPhotoShape = "circle" | "id-photo";

export type ResumeStudioAppearance = {
  accentColor: string;
  headingColor: string;
  bodyColor: string;
  fontFamily: "microsoft-yahei" | "source-han" | "inter";
  fontScale: "small" | "medium" | "large";
  lineHeight: number;
  sectionGap: number;
  pageMargin: number;
  borderStyle: "hairline" | "none";
  contentWidth: "fit" | "compact" | "full";
  borderRadius: "small" | "standard" | "pill";
};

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
  supplement: ResumeField;
};

export type ResumeExtraEntry = {
  id: string;
  title: ResumeField;
  subtitle: ResumeField;
  date: ResumeField;
  detail: ResumeField;
};

export type ResumeJobRequirementProfile = {
  title: string;
  category: string;
  industry: string;
  education: string;
  experience: string;
  skillTags: string[];
  semanticText: string;
};

export type ResumeJobRequirement = {
  text: string;
  source: "manual" | "image" | "pdf";
  fileName: string;
  updatedAt: string;
  profile: ResumeJobRequirementProfile;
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
  appearance: ResumeStudioAppearance;
  modules: ResumeModuleInstance[];
  profile: ResumeProfileFields;
  summary: ResumeField;
  education: ResumeEducationEntry[];
  experience: ResumeStructuredExperienceEntry[];
  projects: ResumeStructuredProjectEntry[];
  skills: ResumeSkillEntry[];
  extraSections: Record<ResumeExtraSectionId, ResumeExtraEntry[]>;
  jobRequirement: ResumeJobRequirement;
};
