import type {
  ResumeField,
  ResumeStudioSectionId,
  ResumeStudioState,
  ResumeStudioTemplate,
} from "@/features/resume-studio/types";

function visibleValue(field: ResumeField | undefined) {
  return field?.visible && field.value.trim() ? field.value.trim() : "";
}

function formatMonth(field: ResumeField | undefined) {
  const value = visibleValue(field);
  return value ? value.replace("-", ".") : "";
}

function formatRange(start: ResumeField | undefined, end: ResumeField | undefined) {
  return [formatMonth(start), formatMonth(end)].filter(Boolean).join("–");
}

export function ResumeRenderer({
  state,
  template,
}: {
  state: ResumeStudioState;
  template: ResumeStudioTemplate;
}) {
  const moduleById = new Map(state.modules.map((module) => [module.id, module]));

  function heading(sectionId: ResumeStudioSectionId) {
    return moduleById.get(sectionId)?.title ?? "";
  }

  function renderSection(sectionId: ResumeStudioSectionId, isFirst: boolean) {
    const moduleConfig = moduleById.get(sectionId);
    if (!moduleConfig?.active || !moduleConfig.visible) return null;

    if (sectionId === "profile") {
      const contact = [state.profile.email, state.profile.phone, state.profile.location]
        .map(visibleValue)
        .filter(Boolean)
        .join(" · ");
      return (
        <header className={["studio-resume-header", isFirst ? "" : "studio-resume-header-inline"].join(" ")} key={sectionId}>
          {state.profile.photoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt="简历照片"
              className={["studio-resume-photo", `studio-resume-photo-${state.photoShape}`].join(" ")}
              src={state.profile.photoDataUrl}
            />
          ) : null}
          <div>
            <h2>{visibleValue(state.profile.name)}</h2>
            <p>{visibleValue(state.profile.headline)}</p>
          </div>
          {contact ? <span>{contact}</span> : null}
        </header>
      );
    }

    if (sectionId === "summary") {
      const value = visibleValue(state.summary);
      return value ? <section key={sectionId}><h3>{heading(sectionId)}</h3><p>{value}</p></section> : null;
    }

    if (sectionId === "education") {
      const entries = state.education.filter((entry) =>
        [entry.school, entry.degree, entry.major, entry.gpa, entry.startMonth, entry.endMonth]
          .some((field) => visibleValue(field)),
      );
      return entries.length ? (
        <section key={sectionId}>
          <h3>{heading(sectionId)}</h3>
          {entries.map((entry) => {
            const identity = [visibleValue(entry.school), visibleValue(entry.major), visibleValue(entry.degree)].filter(Boolean).join(" · ");
            const dateRange = formatRange(entry.startMonth, entry.endMonth);
            const gpa = visibleValue(entry.gpa);
            const highlights = entry.highlights.filter((item) => item.visible && item.value.trim());
            return (
              <div className="studio-resume-entry" key={entry.id}>
                <div>{identity ? <strong>{identity}</strong> : null}{dateRange ? <span>{dateRange}</span> : null}</div>
                {gpa ? <p>{`GPA ${gpa}`}</p> : null}
                {highlights.length ? <ul>{highlights.map((item) => <li key={item.id}>{item.value}</li>)}</ul> : null}
              </div>
            );
          })}
        </section>
      ) : null;
    }

    if (sectionId === "experience") {
      const entries = state.experience.filter((entry) =>
        [entry.organization, entry.role, entry.description].some((field) => visibleValue(field)),
      );
      return entries.length ? <section key={sectionId}><h3>{heading(sectionId)}</h3>{entries.map((entry) => <div className="studio-resume-entry" key={entry.id}><div><strong>{[visibleValue(entry.organization), visibleValue(entry.role)].filter(Boolean).join(" · ")}</strong><span>{formatRange(entry.startMonth, entry.endMonth)}</span></div>{visibleValue(entry.description) ? <p>{visibleValue(entry.description)}</p> : null}{entry.highlights.some((item) => item.visible && item.value.trim()) ? <ul>{entry.highlights.filter((item) => item.visible && item.value.trim()).map((item) => <li key={item.id}>{item.value}</li>)}</ul> : null}</div>)}</section> : null;
    }

    if (sectionId === "projects") {
      const entries = state.projects.filter((entry) => [entry.name, entry.description].some((field) => visibleValue(field)));
      return entries.length ? <section key={sectionId}><h3>{heading(sectionId)}</h3>{entries.map((entry) => <div className="studio-resume-entry" key={entry.id}><div><strong>{visibleValue(entry.name)}</strong><span>{formatRange(entry.startMonth, entry.endMonth)}</span></div>{visibleValue(entry.description) ? <p>{visibleValue(entry.description)}</p> : null}{entry.highlights.some((item) => item.visible && item.value.trim()) ? <ul>{entry.highlights.filter((item) => item.visible && item.value.trim()).map((item) => <li key={item.id}>{item.value}</li>)}</ul> : null}</div>)}</section> : null;
    }

    const skills = state.skills.filter((entry) => visibleValue(entry.name));
    return skills.length ? <section key={sectionId}><h3>{heading(sectionId)}</h3><div className="studio-skill-list">{skills.map((entry) => <span key={entry.id}>{[visibleValue(entry.name), visibleValue(entry.level)].filter(Boolean).join(" · ")}</span>)}</div></section> : null;
  }

  const activeOrder = state.modules.filter((module) => module.active).map((module) => module.id);
  return (
    <article className={["studio-resume-paper", `studio-resume-${template.layout}`, `studio-resume-${template.theme}`].join(" ")} aria-label="简历实时预览">
      {activeOrder.map((sectionId, index) => renderSection(sectionId, index === 0))}
    </article>
  );
}
