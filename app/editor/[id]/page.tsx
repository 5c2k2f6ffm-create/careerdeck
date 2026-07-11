import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { findDemoResume } from "@/data/demo-resumes";

export const metadata: Metadata = {
  title: "简历结构预览",
};

export default async function EditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const resume =
    id === "new"
      ? {
          id: "new",
          title: "新简历",
          templateId: "professional",
          updatedLabel: "阶段 1 页面框架",
          theme: "light" as const,
          summary: "选择模板后将在后续阶段进入实际编辑流程。",
        }
      : findDemoResume(id);

  if (!resume) {
    notFound();
  }

  return (
    <main className="editor-shell">
      <header className="editor-toolbar">
        <div>
          <p className="eyebrow">只读结构预览</p>
          <h1>{resume.title}</h1>
        </div>
        <Link className="button button-secondary" href="/dashboard">
          返回工作台
        </Link>
      </header>

      <div className="editor-layout">
        <section className="editor-panel" aria-labelledby="content-structure-title">
          <h2 id="content-structure-title">内容结构</h2>
          <p>{resume.summary}</p>
          <div className="editor-section-list">
            <span>基本信息</span>
            <span>教育经历</span>
            <span>实习经历</span>
            <span>项目经历</span>
            <span>技能与证书</span>
          </div>
          <p className="editor-note">
            阶段 1 不提供内容编辑、保存、导出或 AI 操作。
          </p>
        </section>

        <section className="editor-preview" aria-labelledby="resume-preview-title">
          <h2 id="resume-preview-title">简历预览</h2>
          <article className="resume-paper">
            <strong>{resume.title}</strong>
            <span />
            <span />
            <span />
            <span />
          </article>
        </section>
      </div>
    </main>
  );
}
