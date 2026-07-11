import type { Metadata } from "next";
import Link from "next/link";

import { ResumeCard } from "@/components/resumes/resume-card";
import { demoResumes } from "@/data/demo-resumes";

export const metadata: Metadata = {
  title: "我的简历",
};

export default function DashboardPage() {
  return (
    <main className="page-shell route-page">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">我的简历</p>
          <h1>从清晰的内容结构开始</h1>
          <p>当前展示内容用于验证阶段 1 页面结构，不代表已经保存的个人数据。</p>
        </div>
        <Link className="button button-primary" href="/editor/new">
          新建简历
        </Link>
      </div>

      <div className="dashboard-toolbar">
        <label>
          <span className="sr-only">搜索简历</span>
          <input type="search" placeholder="搜索简历" disabled />
        </label>
        <span>阶段 1 演示视图</span>
      </div>

      <div className="resume-grid">
        {demoResumes.map((resume) => (
          <ResumeCard key={resume.id} resume={resume} />
        ))}
      </div>
    </main>
  );
}
