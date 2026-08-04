import type { Metadata } from "next";
import Link from "next/link";

import { LocalResumeList } from "@/components/resumes/local-resume-list";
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
            查看公开参考简历，或从一份全新的空白简历开始。已编辑内容会优先保存在你的浏览器本地。
          </p>
        </div>
        <Link className="button button-primary" href="/editor/new">
          新建简历
        </Link>
      </div>

      <section className="dashboard-section" aria-labelledby="demo-resume-title">
        <div className="dashboard-section-heading">
          <h2 id="demo-resume-title">参考简历</h2>
          <p>别人点进来即可查看这份“校招实习简历”。</p>
        </div>
        <div className="resume-grid">
          {demoResumes.map((resume) => (
            <ResumeCard key={resume.id} resume={resume} />
          ))}
        </div>
      </section>

      <section className="dashboard-section" aria-labelledby="local-resume-title">
        <div className="dashboard-section-heading">
          <h2 id="local-resume-title">我的本地简历</h2>
          <p>新建或编辑后的简历会自动保存到这里，可继续编辑或删除。</p>
        </div>
        <div className="resume-grid">
          <LocalResumeList />
        </div>
      </section>
    </main>
  );
}
