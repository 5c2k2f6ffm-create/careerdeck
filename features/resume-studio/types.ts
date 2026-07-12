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
