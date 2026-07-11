import Link from "next/link";

type ResumeCardModel = {
  id: string;
  title: string;
  updatedLabel: string;
  theme: "light" | "graphite";
};

export function ResumeCard({ resume }: { resume: ResumeCardModel }) {
  return (
    <article className="resume-card">
      <div className={`resume-card-preview resume-card-preview-${resume.theme}`}>
        <span />
        <span />
        <span />
      </div>
      <div>
        <strong>{resume.title}</strong>
        <p>{resume.updatedLabel}</p>
      </div>
      <Link
        className="text-link"
        href={`/editor/${resume.id}`}
        aria-label={`编辑${resume.title}`}
      >
        继续编辑
      </Link>
    </article>
  );
}
