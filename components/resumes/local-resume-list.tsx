"use client";

import { useState } from "react";

import { ResumeCard } from "@/components/resumes/resume-card";
import {
  deleteLocalResume,
  listLocalResumeSummaries,
  type LocalResumeSummary,
} from "@/features/resume-studio/local-resume-library";

function formatUpdatedLabel(updatedAt: string) {
  const date = new Date(updatedAt);
  if (Number.isNaN(date.getTime())) return "本地自动保存";
  return `本地自动保存 · ${date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

export function LocalResumeList() {
  const [resumes, setResumes] = useState<LocalResumeSummary[]>(() => listLocalResumeSummaries());

  if (resumes.length === 0) {
    return (
      <p className="dashboard-empty-note">
        还没有本地自动保存的简历。点击“新建简历”并开始填写后，会自动出现在这里。
      </p>
    );
  }

  return (
    <>
      {resumes.map((resume) => (
        <ResumeCard
          key={resume.id}
          onDelete={() => {
            deleteLocalResume(resume.id);
            setResumes(listLocalResumeSummaries());
          }}
          resume={{
            id: resume.id,
            title: resume.title,
            updatedLabel: formatUpdatedLabel(resume.updatedAt),
            theme: "graphite",
          }}
        />
      ))}
    </>
  );
}
