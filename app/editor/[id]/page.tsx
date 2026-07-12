import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { findDemoResume } from "@/data/demo-resumes";
import { ResumeStudio } from "@/features/resume-studio/resume-studio";
import {
  getLiveResumeStudioTemplates,
  getResumeStudioTemplate,
} from "@/features/resume-studio/template-catalog";

export const metadata: Metadata = {
  title: "制作简历",
};

type EditorPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function firstSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function EditorPage({ params, searchParams }: EditorPageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const templateFromQuery = firstSearchParam(resolvedSearchParams.template);
  const demoResume = id === "new" ? null : findDemoResume(id);

  if (id !== "new" && !demoResume) {
    notFound();
  }

  const selectedTemplate = getResumeStudioTemplate(templateFromQuery ?? demoResume?.templateId);
  const liveTemplates = getLiveResumeStudioTemplates();

  return (
    <main className="editor-shell editor-layout">
      <ResumeStudio
        resumeTitle={id === "new" ? "新建简历" : demoResume?.title ?? "新建简历"}
        template={selectedTemplate}
        templates={liveTemplates}
      />
    </main>
  );
}
