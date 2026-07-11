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
          <h1>从可编辑的简历草稿开始。</h1>
          <p>
            当前展示演示草稿和本地制作入口。CareerDeck 默认不保存所有用户生成的简历资料，后续云端保存会由用户主动触发。
          </p>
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
        <span>本地优先 · 可编辑预览</span>
      </div>

      <div className="resume-grid">
        {demoResumes.map((resume) => (
          <ResumeCard key={resume.id} resume={resume} />
        ))}
      </div>
    </main>
  );
}
