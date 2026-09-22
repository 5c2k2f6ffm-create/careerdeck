import type {
  ResumeExtraSectionId,
  ResumeField,
  ResumeStudioSectionId,
  ResumeStudioState,
  ResumeStudioTemplate,
} from "@/features/resume-studio/types";
import type { CSSProperties } from "react";

export type ResumePreviewDensity = "standard" | "compact" | "tight" | "minimum";

export const resumePreviewDensityLevels: ResumePreviewDensity[] = ["standard", "compact", "tight", "minimum"];

const densityProfiles: Record<ResumePreviewDensity, {
  maxFontSizePt: number;
  maxLineHeight: number;
  maxSectionGapPt: number;
  maxPageMarginMm: number;
  entryGapPx: number;
  listGapPx: number;
  skillGapPx: number;
  headingPaddingPx: number;
  headerPaddingMm: number;
  nameFontSizePt: number;
  sectionTitleFontSizePt: number;
}> = {
  standard: { maxFontSizePt: 11, maxLineHeight: 1.7, maxSectionGapPt: 20, maxPageMarginMm: 24, entryGapPx: 5, listGapPx: 4, skillGapPx: 8, headingPaddingPx: 6, headerPaddingMm: 3, nameFontSizePt: 14, sectionTitleFontSizePt: 11 },
  compact: { maxFontSizePt: 10, maxLineHeight: 1.25, maxSectionGapPt: 8, maxPageMarginMm: 14, entryGapPx: 4, listGapPx: 3, skillGapPx: 6, headingPaddingPx: 4, headerPaddingMm: 2.5, nameFontSizePt: 13.5, sectionTitleFontSizePt: 10.5 },
  tight: { maxFontSizePt: 9.5, maxLineHeight: 1.2, maxSectionGapPt: 6, maxPageMarginMm: 12, entryGapPx: 3, listGapPx: 2, skillGapPx: 5, headingPaddingPx: 3, headerPaddingMm: 2, nameFontSizePt: 13, sectionTitleFontSizePt: 10 },
  minimum: { maxFontSizePt: 9, maxLineHeight: 1.15, maxSectionGapPt: 4, maxPageMarginMm: 10, entryGapPx: 2, listGapPx: 1, skillGapPx: 4, headingPaddingPx: 2, headerPaddingMm: 1.6, nameFontSizePt: 12.5, sectionTitleFontSizePt: 9.5 },
};

function cap(value: number, max: number) {
  return Math.min(value, max);
}

function formatPt(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}pt`;
}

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

function readableHeaderText(hex: string) {
  const value = hex.replace("#", "");
  if (value.length !== 6) return "#ffffff";
  const channels = [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255);
  const [r, g, b] = channels.map((channel) => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.52 ? "#111827" : "#ffffff";
}

export function ResumeRenderer({
  ariaHidden = false,
  density = "standard",
  state,
  template,
}: {
  ariaHidden?: boolean;
  density?: ResumePreviewDensity;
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
      const contact = [state.profile.email, state.profile.phone, state.profile.location, state.profile.website]
        .map(visibleValue)
        .filter(Boolean)
        .join(" · ");
      const profileDetails = [
        visibleValue(state.profile.age) ? `${visibleValue(state.profile.age)}岁` : "",
        visibleValue(state.profile.gender),
        visibleValue(state.profile.politicalStatus),
        visibleValue(state.profile.ethnicity),
        visibleValue(state.profile.nativePlace) ? `籍贯 ${visibleValue(state.profile.nativePlace)}` : "",
        visibleValue(state.profile.maritalStatus),
        visibleValue(state.profile.yearsOfExperience),
        visibleValue(state.profile.highestEducation),
        visibleValue(state.profile.wechat) ? `微信 ${visibleValue(state.profile.wechat)}` : "",
      ].filter(Boolean);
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
            <p className="studio-resume-headline">{visibleValue(state.profile.headline)}</p>
            {profileDetails.length ? (
              <ul className="studio-resume-profile-meta">
                {profileDetails.map((value) => <li key={value}>{value}</li>)}
              </ul>
            ) : null}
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

    if (sectionId === "skills") {
      const skills = state.skills.filter((entry) => visibleValue(entry.name));
      return skills.length ? <section key={sectionId}><h3>{heading(sectionId)}</h3><div className="studio-skill-list">{skills.map((entry) => { const supplement = visibleValue(entry.supplement); return <span key={entry.id}>{visibleValue(entry.name)}{supplement ? `：${supplement}` : ""}</span>; })}</div></section> : null;
    }

    const entries = state.extraSections?.[sectionId as ResumeExtraSectionId] ?? [];
    const visibleEntries = entries.filter((entry) =>
      [entry.title, entry.subtitle, entry.date, entry.detail].some((item) => visibleValue(item)),
    );
    return visibleEntries.length ? (
      <section key={sectionId}>
        <h3>{heading(sectionId)}</h3>
        {visibleEntries.map((entry) => (
          <div className="studio-resume-entry" key={entry.id}>
            <div>
              {visibleValue(entry.title) ? <strong>{visibleValue(entry.title)}</strong> : null}
              {visibleValue(entry.date) ? <span>{formatMonth(entry.date)}</span> : null}
            </div>
            {visibleValue(entry.subtitle) ? <p>{visibleValue(entry.subtitle)}</p> : null}
            {visibleValue(entry.detail) ? <p>{visibleValue(entry.detail)}</p> : null}
          </div>
        ))}
      </section>
    ) : null;
  }

  const activeOrder = state.modules.filter((module) => module.active).map((module) => module.id);
  const densityProfile = densityProfiles[density];
  const baseFontSize = state.appearance.fontScale === "small" ? 10 : state.appearance.fontScale === "large" ? 11 : 10.5;
  const isAcademicTemplate = template.id === "academic";
  const style = {
    "--resume-accent": state.appearance.accentColor,
    "--resume-header-text": readableHeaderText(state.appearance.accentColor),
    "--resume-heading": state.appearance.headingColor,
    "--resume-body": state.appearance.bodyColor,
    "--resume-font-family": isAcademicTemplate
      ? 'Georgia, "Times New Roman", "Noto Serif CJK SC", serif'
      : state.appearance.fontFamily === "source-han"
      ? '"Noto Sans CJK SC", "Source Han Sans SC", sans-serif'
      : state.appearance.fontFamily === "inter"
        ? 'Inter, Arial, sans-serif'
        : '"Microsoft YaHei", "Noto Sans CJK SC", Arial, sans-serif',
    "--resume-font-size": formatPt(cap(baseFontSize, densityProfile.maxFontSizePt)),
    "--resume-line-height": cap(state.appearance.lineHeight, densityProfile.maxLineHeight),
    "--resume-section-gap": `${cap(state.appearance.sectionGap, densityProfile.maxSectionGapPt)}pt`,
    "--resume-page-margin": `${cap(state.appearance.pageMargin, densityProfile.maxPageMarginMm)}mm`,
    "--resume-entry-gap": `${densityProfile.entryGapPx}px`,
    "--resume-list-gap": `${densityProfile.listGapPx}px`,
    "--resume-skill-gap": `${densityProfile.skillGapPx}px`,
    "--resume-heading-padding": `${densityProfile.headingPaddingPx}px`,
    "--resume-header-padding-y": `${densityProfile.headerPaddingMm}mm`,
    "--resume-name-font-size": formatPt(densityProfile.nameFontSizePt),
    "--resume-section-title-font-size": formatPt(densityProfile.sectionTitleFontSizePt),
    "--resume-paper-border": state.appearance.borderStyle === "none" ? "0" : "1px solid #dfe3ea",
    "--resume-section-rule": state.appearance.borderStyle === "none" ? "0" : "1px solid #dfe3ea",
    "--resume-chip-border": state.appearance.borderStyle === "none" ? "0" : "1px solid #dfe3ea",
    "--resume-chip-width": state.appearance.contentWidth === "full" ? "100%" : state.appearance.contentWidth === "compact" ? "min(100%, 220px)" : "max-content",
    "--resume-radius": state.appearance.borderRadius === "small" ? "4px" : state.appearance.borderRadius === "standard" ? "8px" : "999px",
  } as CSSProperties;
  const articleClassName = [
    "studio-resume-paper",
    `studio-resume-${template.layout}`,
    `studio-resume-${template.theme}`,
    `studio-resume-template-${template.id}`,
  ].join(" ");

  const orderedSections = isAcademicTemplate
    ? activeOrder.filter((sectionId) => sectionId !== "profile")
    : activeOrder;

  return (
    <article aria-hidden={ariaHidden || undefined} aria-label={ariaHidden ? undefined : "简历实时预览"} className={articleClassName} data-density={density} style={style}>
      {isAcademicTemplate ? renderSection("profile", true) : null}
      {orderedSections.map((sectionId, index) => renderSection(sectionId, !isAcademicTemplate && index === 0))}
    </article>
  );
}
