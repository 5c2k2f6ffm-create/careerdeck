import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { findDemoResume } from "@/data/demo-resumes";
import { findDemoResumeState } from "@/data/demo-resume-states";
import { isLocalResumeId } from "@/features/resume-studio/local-resume-library";
import { ResumeStudio } from "@/features/resume-studio/resume-studio";
import { createBlankResumeStudioState } from "@/features/resume-studio/resume-studio-state";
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
  const isLocalResume = isLocalResumeId(id);

  if (id !== "new" && !demoResume && !isLocalResume) {
    notFound();
  }

  const selectedTemplate = getResumeStudioTemplate(templateFromQuery ?? demoResume?.templateId);
  const initialState = id === "new"
    ? createBlankResumeStudioState(selectedTemplate.id)
    : findDemoResumeState(id) ?? undefined;
  const liveTemplates = getLiveResumeStudioTemplates();

  return (
    <main className="editor-shell editor-layout">
      <ResumeStudio
        initialState={initialState}
        resumeId={id}
        resumeTitle={id === "new" ? "新建简历" : demoResume?.title ?? "我的简历"}
        storageMode={id === "new" ? "new" : isLocalResume ? "local" : "demo"}
        template={selectedTemplate}
        templates={liveTemplates}
      />
    </main>
  );
}
