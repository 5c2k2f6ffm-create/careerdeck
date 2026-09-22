import type {
  ResumeExtraSectionId,
  ResumeField,
  ResumeStudioSectionId,
  ResumeStudioState,
} from "@/features/resume-studio/types";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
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

function renderHeading(title: string) {
  return `<h2>${escapeHtml(title)}</h2>`;
}

function renderEntryHeading(identity: string, dateRange: string) {
  return `<table class="entry-heading" role="presentation"><tr><td><strong>${escapeHtml(identity)}</strong></td><td class="date">${escapeHtml(dateRange)}</td></tr></table>`;
}

function renderSupplements(items: Array<{ value: string; visible: boolean }>) {
  const visibleItems = items.filter((item) => item.visible && item.value.trim());
  return visibleItems.length
    ? `<ul>${visibleItems.map((item) => `<li>${escapeHtml(item.value.trim())}</li>`).join("")}</ul>`
    : "";
}

function renderSection(state: ResumeStudioState, sectionId: ResumeStudioSectionId) {
  const moduleConfig = state.modules.find((item) => item.id === sectionId);
  if (!moduleConfig?.active || !moduleConfig.visible) return "";

  if (sectionId === "profile") {
    const name = visibleValue(state.profile.name);
    const headline = visibleValue(state.profile.headline);
    const contact = [state.profile.email, state.profile.phone, state.profile.location, state.profile.website]
      .map(visibleValue)
      .filter(Boolean)
      .join(" · ");
    const details = [
      visibleValue(state.profile.age) ? `${visibleValue(state.profile.age)}岁` : "",
      visibleValue(state.profile.gender),
      visibleValue(state.profile.politicalStatus),
      visibleValue(state.profile.ethnicity),
      visibleValue(state.profile.nativePlace) ? `籍贯 ${visibleValue(state.profile.nativePlace)}` : "",
      visibleValue(state.profile.maritalStatus),
      visibleValue(state.profile.yearsOfExperience),
      visibleValue(state.profile.highestEducation),
      visibleValue(state.profile.wechat) ? `微信 ${visibleValue(state.profile.wechat)}` : "",
    ].filter(Boolean).join(" · ");
    const photo = state.profile.photoDataUrl
      ? `<td class="photo-cell"><img class="photo photo-${state.photoShape}" src="${escapeHtml(state.profile.photoDataUrl)}" alt="简历照片"></td>`
      : "";
    return `<header><table role="presentation"><tr>${photo}<td><h1>${escapeHtml(name)}</h1>${headline ? `<p class="headline"><strong>${escapeHtml(headline)}</strong></p>` : ""}${details ? `<p class="profile-details">${escapeHtml(details)}</p>` : ""}</td><td class="contact">${escapeHtml(contact)}</td></tr></table></header>`;
  }

  if (sectionId === "summary") {
    const value = visibleValue(state.summary);
    return value ? `<section>${renderHeading(moduleConfig.title)}<p>${escapeHtml(value)}</p></section>` : "";
  }

  if (sectionId === "education") {
    const entries = state.education.map((entry) => {
      const identity = [visibleValue(entry.school), visibleValue(entry.major), visibleValue(entry.degree)].filter(Boolean).join(" · ");
      const dateRange = formatRange(entry.startMonth, entry.endMonth);
      const gpa = visibleValue(entry.gpa);
      if (!identity && !dateRange && !gpa && !entry.highlights.some((item) => item.visible && item.value.trim())) return "";
      return `<div class="entry">${renderEntryHeading(identity, dateRange)}${gpa ? `<p>GPA ${escapeHtml(gpa)}</p>` : ""}${renderSupplements(entry.highlights)}</div>`;
    }).filter(Boolean).join("");
    return entries ? `<section>${renderHeading(moduleConfig.title)}${entries}</section>` : "";
  }

  if (sectionId === "experience") {
    const entries = state.experience.map((entry) => {
      const identity = [visibleValue(entry.organization), visibleValue(entry.role)].filter(Boolean).join(" · ");
      const dateRange = formatRange(entry.startMonth, entry.endMonth);
      const description = visibleValue(entry.description);
      if (!identity && !dateRange && !description && !entry.highlights.some((item) => item.visible && item.value.trim())) return "";
      return `<div class="entry">${renderEntryHeading(identity, dateRange)}${description ? `<p>${escapeHtml(description)}</p>` : ""}${renderSupplements(entry.highlights)}</div>`;
    }).filter(Boolean).join("");
    return entries ? `<section>${renderHeading(moduleConfig.title)}${entries}</section>` : "";
  }

  if (sectionId === "projects") {
    const entries = state.projects.map((entry) => {
      const identity = visibleValue(entry.name);
      const dateRange = formatRange(entry.startMonth, entry.endMonth);
      const description = visibleValue(entry.description);
      if (!identity && !dateRange && !description && !entry.highlights.some((item) => item.visible && item.value.trim())) return "";
      return `<div class="entry">${renderEntryHeading(identity, dateRange)}${description ? `<p>${escapeHtml(description)}</p>` : ""}${renderSupplements(entry.highlights)}</div>`;
    }).filter(Boolean).join("");
    return entries ? `<section>${renderHeading(moduleConfig.title)}${entries}</section>` : "";
  }

  if (sectionId === "skills") {
    const entries = state.skills.map((entry) => {
      const name = visibleValue(entry.name);
      const supplement = visibleValue(entry.supplement);
      return name ? `<li class="skill-item">${escapeHtml(name)}${supplement ? `：${escapeHtml(supplement)}` : ""}</li>` : "";
    }).filter(Boolean).join("");
    return entries ? `<section>${renderHeading(moduleConfig.title)}<ul class="skills">${entries}</ul></section>` : "";
  }

  const entries = (state.extraSections?.[sectionId as ResumeExtraSectionId] ?? []).map((entry) => {
    const title = visibleValue(entry.title);
    const subtitle = visibleValue(entry.subtitle);
    const date = formatMonth(entry.date);
    const detail = visibleValue(entry.detail);
    if (!title && !subtitle && !date && !detail) return "";
    return `<div class="entry">${renderEntryHeading(title, date)}${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : ""}${detail ? `<p>${escapeHtml(detail)}</p>` : ""}</div>`;
  }).filter(Boolean).join("");
  return entries ? `<section>${renderHeading(moduleConfig.title)}${entries}</section>` : "";
}

export function createWordDocument(state: ResumeStudioState) {
  const orderedModules = state.selectedTemplateId === "academic"
    ? [
        ...state.modules.filter((module) => module.id === "profile"),
        ...state.modules.filter((module) => module.id !== "profile"),
      ]
    : state.modules;
  const content = orderedModules.map((module) => renderSection(state, module.id)).join("");
  const appearance = state.appearance;
  const fontFamily = appearance.fontFamily === "source-han"
    ? '"Noto Sans CJK SC", "Source Han Sans SC", sans-serif'
    : appearance.fontFamily === "inter" ? "Inter, Arial, sans-serif" : '"Microsoft YaHei", Arial, sans-serif';
  const fontSize = appearance.fontScale === "small" ? "10pt" : appearance.fontScale === "large" ? "11pt" : "10.5pt";
  const border = appearance.borderStyle === "none" ? "0" : "0.75pt";
  const chipWidth = appearance.contentWidth === "full" ? "100%" : appearance.contentWidth === "compact" ? "220px" : "auto";
  const radius = appearance.borderRadius === "small" ? "4pt" : appearance.borderRadius === "standard" ? "8pt" : "999pt";
  return `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>简历</title><style>
@page { size: 210mm 297mm; margin: ${appearance.pageMargin}mm; }
body { margin: 0; color: ${appearance.bodyColor}; font-family: ${fontFamily}; font-size: ${fontSize}; line-height: ${appearance.lineHeight}; }
table { width: 100%; border-collapse: collapse; } td { vertical-align: top; }
header { padding: 3mm ${appearance.pageMargin}mm; border-bottom: 2pt solid ${appearance.accentColor}; }
h1 { margin: 0 0 2pt; font-size: 18pt; } .headline { margin: 0 0 4pt; font-size: 11pt; }
.profile-details, .contact { color: #4b5563; font-size: 9.5pt; } .contact { width: 38%; text-align: right; }
.photo-cell { width: 24mm; padding-right: 5mm; } .photo { object-fit: cover; } .photo-circle { width: 20mm; height: 20mm; border-radius: 50%; } .photo-id-photo { width: 18mm; height: 24mm; }
section { margin-top: ${appearance.sectionGap}pt; } h2 { margin: 0 0 6pt; padding-bottom: 4pt; border-bottom: ${border} solid ${appearance.accentColor}; color: ${appearance.headingColor}; font-size: 11pt; page-break-after: avoid; }
.entry { margin: 0 0 ${Math.max(5, appearance.sectionGap - 3)}pt; page-break-inside: avoid; } .entry-heading td { padding: 0 0 2pt; } .entry-heading .date { width: 32%; color: ${appearance.bodyColor}; text-align: right; white-space: nowrap; }
p { margin: 2pt 0; } ul { margin: 3pt 0 0; padding-left: 17pt; } li { margin: 0 0 2pt; } .skills { margin-top: 0; padding-left: 0; } .skills .skill-item { display: inline-block; width: ${chipWidth}; box-sizing: border-box; padding: 4pt 6pt; border: ${border} solid ${appearance.accentColor}; border-radius: ${radius}; text-align: center; vertical-align: middle; overflow-wrap: anywhere; }
</style></head><body>${content}</body></html>`;
}

export function createWordFileName(name: string) {
  const safeName = name.trim().replace(/[\\/:*?"<>|]+/g, "-").replace(/[. ]+$/g, "");
  return `${safeName || "careerdeck-resume"}.doc`;
}
