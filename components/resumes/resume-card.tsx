import Link from "next/link";

type ResumeCardModel = {
  id: string;
  title: string;
  updatedLabel: string;
  theme: "light" | "graphite";
};

export function ResumeCard({
  resume,
  onDelete,
}: {
  resume: ResumeCardModel;
  onDelete?: () => void;
}) {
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
      <div className="resume-card-actions">
        <Link
          className="text-link"
          href={`/editor/${resume.id}`}
          aria-label={`编辑${resume.title}`}
        >
          继续编辑
        </Link>
        {onDelete ? (
          <button
            aria-label={`删除${resume.title}`}
            className="resume-delete-button"
            onClick={onDelete}
            type="button"
          >
            删除
          </button>
        ) : null}
      </div>
    </article>
  );
}
