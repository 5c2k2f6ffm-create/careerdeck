import type {
  ResumeStudioDraft,
  ResumeStudioTemplate,
} from "@/features/resume-studio/types";

export function ResumeRenderer({
  draft,
  template,
}: {
  draft: ResumeStudioDraft;
  template: ResumeStudioTemplate;
}) {
  return (
    <article
      className={[
        "studio-resume-paper",
        `studio-resume-${template.layout}`,
        `studio-resume-${template.theme}`,
      ].join(" ")}
      aria-label="简历实时预览"
    >
      <header className="studio-resume-header">
        <div>
          <h2>{draft.name}</h2>
          <p>{draft.headline}</p>
        </div>
        <span>{draft.contact}</span>
      </header>

      <section>
        <h3>个人简介</h3>
        <p>{draft.summary}</p>
      </section>

      <section>
        <h3>教育经历</h3>
        <p>{draft.education}</p>
      </section>

      <section>
        <h3>实践经历</h3>
        {draft.experiences.map((experience) => (
          <div key={experience.id} className="studio-resume-entry">
            <div>
              <strong>{experience.role}</strong>
              <span>{experience.period}</span>
            </div>
            <p>{experience.organization}</p>
            <ul>
              {experience.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section>
        <h3>项目经历</h3>
        {draft.projects.map((project) => (
          <div key={project.id} className="studio-resume-entry">
            <strong>{project.name}</strong>
            <p>{project.description}</p>
            <ul>
              {project.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section>
        <h3>技能证书</h3>
        <div className="studio-skill-list">
          {draft.skills.map((skill) => (
            <span key={skill}>{skill}</span>
          ))}
        </div>
      </section>
    </article>
  );
}
