"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { AiPolishDialog } from "@/features/resume-studio/ai-polish-dialog";
import { AiTestDialog } from "@/features/resume-studio/ai-test-dialog";
import { JdMatchDialog } from "@/features/resume-studio/jd-match/jd-match-dialog";
import { JobRequirementDialog } from "@/features/resume-studio/job-requirement-dialog";
import { normalizeJobRequirement } from "@/features/resume-studio/job-requirement";
import { ModuleSidebar } from "@/features/resume-studio/module-sidebar";
import { PhotoCropDialog } from "@/features/resume-studio/photo-crop-dialog";
import { applyResumeImportDraft, type ResumeImportDraft } from "@/features/resume-studio/resume-import";
import { ResumeImportDialog } from "@/features/resume-studio/resume-import-dialog";
import { ResumeRenderer, resumePreviewDensityLevels, type ResumePreviewDensity } from "@/features/resume-studio/resume-renderer";
import { ThemeEditor } from "@/features/resume-studio/theme-editor";
import { createWordDocument, createWordFileName } from "@/features/resume-studio/word-export";
import {
  createLocalResumeId,
  getLocalResumeTitle,
  isLocalResumeId,
  loadLocalResume,
  saveLocalResume,
} from "@/features/resume-studio/local-resume-library";
import {
  appendEntry,
  appendExtraEntry,
  appendHighlight,
  createInitialResumeStudioState,
  deleteModule,
  removeEntry,
  removeExtraEntry,
  removeHighlight,
  renameModule,
  reorderModule,
  restoreModule,
  selectModule,
  setEntryFieldValue,
  setEntryFieldVisibility,
  setAppearance,
  setExtraFieldValue,
  setExtraFieldVisibility,
  setHighlightValue,
  setModuleVisibility,
  setPhoto,
  setProfileFieldValue,
  setProfileFieldVisibility,
  setSummaryValue,
  setSummaryVisibility,
} from "@/features/resume-studio/resume-studio-state";
import {
  createResumeStudioSnapshot,
  resumeStudioStorageKey,
  serializeResumeStudioSnapshot,
} from "@/features/resume-studio/resume-studio-storage";
import type {
  ResumeEducationEntry,
  ResumeExtraEntry,
  ResumeExtraSectionId,
  ResumeField,
  ResumeProfileFields,
  ResumeSkillEntry,
  ResumeStudioSectionId,
  ResumeStudioState,
  ResumeStudioTemplate,
  ResumeStructuredExperienceEntry,
  ResumeStructuredProjectEntry,
} from "@/features/resume-studio/types";

type EntryModuleId = "education" | "experience" | "projects" | "skills";
type HighlightModuleId = "education" | "experience" | "projects";
type AiTarget = { input: string; title: string; onApply: (value: string) => void };
type ResumeStorageMode = "demo" | "new" | "local";
type OnePageStatus = "fit" | "adjusted" | "overflow";
type OnePageFit = { density: ResumePreviewDensity; overflowMm: number; status: OnePageStatus };

const initialOnePageFit: OnePageFit = { density: "standard", overflowMm: 0, status: "fit" };

function sameOnePageFit(left: OnePageFit, right: OnePageFit) {
  return left.density === right.density && left.status === right.status && left.overflowMm === right.overflowMm;
}

function getA4Metrics(container: HTMLDivElement | null) {
  const paper = container?.querySelector<HTMLElement>(".studio-resume-paper");
  if (!paper || paper.offsetWidth <= 0) return null;
  const pageHeight = paper.offsetWidth * (297 / 210);
  return {
    contentHeight: paper.scrollHeight,
    fits: paper.scrollHeight <= pageHeight + 2,
    pageHeight,
  };
}

function A4Preview({ state, template }: { state: ResumeStudioState; template: ResumeStudioTemplate }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const paperRef = useRef<HTMLDivElement | null>(null);
  const measureRefs = useRef<Record<ResumePreviewDensity, HTMLDivElement | null>>({ standard: null, compact: null, tight: null, minimum: null });
  const [onePageFit, setOnePageFit] = useState<OnePageFit>(initialOnePageFit);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => {
    const update = () => {
      const stage = stageRef.current;
      const visibleMetrics = getA4Metrics(paperRef.current);
      if (!stage || !visibleMetrics) return;
      const measureResults = resumePreviewDensityLevels
        .map((density) => ({ density, metrics: getA4Metrics(measureRefs.current[density]) }))
        .filter((item): item is { density: ResumePreviewDensity; metrics: NonNullable<ReturnType<typeof getA4Metrics>> } => Boolean(item.metrics));
      const firstFit = measureResults.find((item) => item.metrics.fits);
      const minimumResult = measureResults[measureResults.length - 1];
      const selectedDensity = firstFit?.density ?? "minimum";
      const selectedMetrics = firstFit?.metrics ?? minimumResult?.metrics ?? visibleMetrics;
      const overflowMm = selectedMetrics.fits ? 0 : Math.ceil(((selectedMetrics.contentHeight - selectedMetrics.pageHeight) / selectedMetrics.pageHeight) * 297);
      const nextFit: OnePageFit = {
        density: selectedDensity,
        overflowMm,
        status: firstFit ? (selectedDensity === "standard" ? "fit" : "adjusted") : "overflow",
      };
      const paperWidth = paperRef.current?.querySelector<HTMLElement>(".studio-resume-paper")?.offsetWidth ?? stage.clientWidth;
      const nextScale = Math.min(1, Math.max(0.45, (stage.clientWidth - 32) / paperWidth));
      setOnePageFit((current) => sameOnePageFit(current, nextFit) ? current : nextFit);
      setScale(nextScale);
      setHeight(selectedMetrics.contentHeight * nextScale);
    };
    const observer = new ResizeObserver(update);
    if (stageRef.current) observer.observe(stageRef.current);
    if (paperRef.current) observer.observe(paperRef.current);
    resumePreviewDensityLevels.forEach((density) => {
      const node = measureRefs.current[density];
      if (node) observer.observe(node);
    });
    update();
    return () => observer.disconnect();
  }, [state, template]);

  const onePageMessage = onePageFit.status === "overflow"
    ? `当前内容已压缩到最紧凑仍超出一页约 ${onePageFit.overflowMm}mm。导出不受限制，建议精简低优先级条目。`
    : onePageFit.status === "adjusted"
      ? "已自动压缩预览密度以适配一页纸，导出时会使用当前预览排版。"
      : "";

  return (
    <div className="studio-paper-stage" ref={stageRef}>
      {onePageMessage ? (
        <div className={["studio-one-page-alert", onePageFit.status === "adjusted" ? "studio-one-page-alert-ok" : ""].join(" ")} role="status">
          {onePageMessage}
        </div>
      ) : null}
      <div className="studio-paper-preview-frame" style={{ height: String(height) + "px" }}>
        <div className="studio-paper-preview-canvas" style={{ transform: "translateX(-50%) scale(" + scale + ")" }}>
          <div ref={paperRef}><ResumeRenderer density={onePageFit.density} state={state} template={template} /></div>
        </div>
      </div>
      <div className="studio-paper-measure-stack" aria-hidden="true">
        {resumePreviewDensityLevels.map((density) => (
          <div key={density} ref={(node) => { measureRefs.current[density] = node; }}>
            <ResumeRenderer ariaHidden density={density} state={state} template={template} />
          </div>
        ))}
      </div>
    </div>
  );
}

function StudioField({
  children,
  field,
  label,
  onToggle,
}: {
  children: ReactNode;
  field?: ResumeField;
  label: string;
  onToggle?: () => void;
}) {
  return (
    <label className={["studio-field", field && !field.visible ? "studio-field-hidden" : ""].join(" ")}>
      <span className="studio-field-label">
        <span>{label}</span>
        {field && onToggle ? (
          <button
            aria-label={`${field.visible ? "在预览中隐藏" : "在预览中显示"}${label}`}
            className="studio-field-visibility"
            onClick={(event) => {
              event.preventDefault();
              onToggle();
            }}
            title={field.visible ? "从预览隐藏" : "在预览显示"}
            type="button"
          >
            {field.visible ? "◉" : "○"}
          </button>
        ) : null}
      </span>
      {children}
    </label>
  );
}

function TextControl({
  field,
  label,
  onChange,
  onToggle,
  type = "text",
}: {
  field: ResumeField;
  label: string;
  onChange: (value: string) => void;
  onToggle: () => void;
  type?: string;
}) {
  return (
    <StudioField field={field} label={label} onToggle={onToggle}>
      <input aria-label={label} type={type} value={field.value} onChange={(event) => onChange(event.target.value)} />
    </StudioField>
  );
}

function ModuleCard({
  children,
  moduleId,
  onAi,
  showAi = true,
  state,
  setState,
}: {
  children: ReactNode;
  moduleId: ResumeStudioSectionId;
  onAi: (moduleId: ResumeStudioSectionId) => void;
  showAi?: boolean;
  state: ResumeStudioState;
  setState: Dispatch<SetStateAction<ResumeStudioState>>;
}) {
  const moduleConfig = state.modules.find((item) => item.id === moduleId);
  if (!moduleConfig) return null;
  return (
    <section className="studio-card studio-card-active" aria-labelledby={`studio-${moduleId}-title`}>
      <div className="studio-card-heading studio-structured-heading">
        <div className="studio-card-title"><span aria-hidden="true">⠿</span><h2 id={`studio-${moduleId}-title`}>{moduleConfig.title}</h2></div>
        <div className="studio-card-tools">
          {showAi ? <button aria-label={`AI 润色${moduleConfig.title}`} className="studio-icon-button studio-ai-button" onClick={() => onAi(moduleId)} type="button">AI</button> : null}
          <button aria-label={`${moduleConfig.visible ? "隐藏" : "显示"}${moduleConfig.title}`} className="studio-icon-button" onClick={() => setState((current) => setModuleVisibility(current, moduleId, !moduleConfig.visible))} type="button">{moduleConfig.visible ? "◉" : "○"}</button>
          <button aria-label={`删除${moduleConfig.title}`} className="studio-icon-button" onClick={() => setState((current) => deleteModule(current, moduleId))} type="button">×</button>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ResumeStudio({
  initialState,
  resumeId = "demo",
  resumeTitle,
  storageMode = "demo",
  template,
  templates,
}: {
  initialState?: ResumeStudioState;
  resumeId?: string;
  resumeTitle: string;
  storageMode?: ResumeStorageMode;
  template: ResumeStudioTemplate;
  templates: ResumeStudioTemplate[];
}) {
  const [state, setState] = useState(() => sanitizePersistedState(initialState ?? createInitialResumeStudioState(template.id)));
  const [displayTitle, setDisplayTitle] = useState(resumeTitle);
  const [saveMessage, setSaveMessage] = useState("本地编辑中");
  const [pendingPhotoSource, setPendingPhotoSource] = useState("");
  const [aiModuleId, setAiModuleId] = useState<ResumeStudioSectionId | null>(null);
  const [aiTarget, setAiTarget] = useState<AiTarget | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const [aiTestOpen, setAiTestOpen] = useState(false);
  const [jdMatchOpen, setJdMatchOpen] = useState(false);
  const [resumeImportOpen, setResumeImportOpen] = useState(false);
  const [jobRequirementOpen, setJobRequirementOpen] = useState(false);
  const [wordExportConfirmOpen, setWordExportConfirmOpen] = useState(false);
  const historyRef = useRef<ResumeStudioState[]>([state]);
  const historyIndexRef = useRef(0);
  const skipHistoryRef = useRef(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const localResumeIdRef = useRef<string | null>(
    storageMode === "local" && isLocalResumeId(resumeId) ? resumeId : storageMode === "new" ? createLocalResumeId() : null,
  );
  const lastAutoSavedStateRef = useRef(JSON.stringify(state));

  useEffect(() => {
    if (historyRef.current[historyIndexRef.current] === state) return;
    if (skipHistoryRef.current) {
      skipHistoryRef.current = false;
      return;
    }
    const history = historyRef.current.slice(0, historyIndexRef.current + 1);
    history.push(state);
    historyRef.current = history;
    historyIndexRef.current = history.length - 1;
  }, [state]);

  function undo() {
    if (historyIndexRef.current === 0) return;
    historyIndexRef.current -= 1;
    skipHistoryRef.current = true;
    setState(historyRef.current[historyIndexRef.current]);
  }

  function redo() {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    skipHistoryRef.current = true;
    setState(historyRef.current[historyIndexRef.current]);
  }
  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === state.selectedTemplateId) ?? template,
    [state.selectedTemplateId, template, templates],
  );

  useEffect(() => {
    if (storageMode !== "local" || !isLocalResumeId(resumeId)) return;
    const timer = window.setTimeout(() => {
      const record = loadLocalResume(resumeId);
      if (!record) {
        setSaveMessage("未找到本地保存，正在使用空白草稿");
        return;
      }
      const nextState = sanitizePersistedState(record.snapshot.state);
      lastAutoSavedStateRef.current = JSON.stringify(nextState);
      setState(nextState);
      setDisplayTitle(record.title);
      setSaveMessage("已加载我的简历");
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId, storageMode]);

  useEffect(() => {
    const serializedState = JSON.stringify(state);
    if (serializedState === lastAutoSavedStateRef.current) return;
    const timer = window.setTimeout(() => {
      const localId = localResumeIdRef.current ?? createLocalResumeId();
      localResumeIdRef.current = localId;
      const record = saveLocalResume(localId, state);
      lastAutoSavedStateRef.current = serializedState;
      setDisplayTitle(getLocalResumeTitle(state));
      setSaveMessage("已自动保存到我的简历");
      if (storageMode === "new" && window.location.pathname.endsWith("/editor/new")) {
        window.history.replaceState(null, "", `/editor/${record.id}`);
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [state, storageMode]);

  function handleLocalSave() {
    const localId = localResumeIdRef.current ?? createLocalResumeId();
    localResumeIdRef.current = localId;
    const record = saveLocalResume(localId, state);
    window.localStorage.setItem(
      resumeStudioStorageKey,
      serializeResumeStudioSnapshot(createResumeStudioSnapshot(state)),
    );
    lastAutoSavedStateRef.current = JSON.stringify(state);
    setDisplayTitle(record.title);
    setSaveMessage("已保存到我的简历");
  }

  function handleExportWord() {
    setWordExportConfirmOpen(true);
  }

  function confirmExportWord() {
    const blob = new Blob([`\ufeff${createWordDocument(state)}`], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = createWordFileName(state.profile.name.value);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setWordExportConfirmOpen(false);
    setSaveMessage("Word 已导出");
  }

  function handleExportPdf() {
    setSaveMessage("PDF 打印窗口已打开");
    window.print();
  }

  function handleResumeImportApply(draft: ResumeImportDraft) {
    let nextMessage = "识别内容已存在，未覆盖已有字段";
    setState((current) => {
      const result = applyResumeImportDraft(current, draft);
      if (result.fieldCount > 0) {
        nextMessage = `已导入 ${result.fieldCount} 项内容`;
      }
      return result.state;
    });
    setResumeImportOpen(false);
    setSaveMessage(nextMessage);
  }

  function updateProfile(key: keyof Omit<ResumeProfileFields, "photoDataUrl">, value: string) {
    setState((current) => setProfileFieldValue(current, key, value));
  }

  function toggleProfile(key: keyof Omit<ResumeProfileFields, "photoDataUrl">) {
    setState((current) => setProfileFieldVisibility(current, key, !current.profile[key].visible));
  }

  function handlePhotoFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) {
      setSaveMessage("请选择 8MB 以内的图片");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPendingPhotoSource(String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  function getAiInput(moduleId: ResumeStudioSectionId) {
    if (moduleId === "profile") return [state.profile.name.value, state.profile.headline.value].filter(Boolean).join("：");
    if (moduleId === "summary") return state.summary.value;
    if (moduleId === "education") return state.education.flatMap((entry) => entry.highlights.map((item) => item.value)).filter(Boolean).join("\n");
    if (moduleId === "experience") return state.experience.map((entry) => [entry.description.value, ...entry.highlights.map((item) => item.value)].filter(Boolean).join("\n")).join("\n");
    if (moduleId === "projects") return state.projects.map((entry) => [entry.description.value, ...entry.highlights.map((item) => item.value)].filter(Boolean).join("\n")).join("\n");
    if (moduleId === "skills") return state.skills.map((entry) => [entry.name.value, entry.supplement.value].filter(Boolean).join("：")).join("\n");
    return (state.extraSections?.[moduleId as ResumeExtraSectionId] ?? [])
      .map((entry) => [entry.title.value, entry.subtitle.value, entry.detail.value].filter(Boolean).join("\n"))
      .join("\n");
  }

  function applyAiResult(moduleId: ResumeStudioSectionId, value: string) {
    const cleanedValue = cleanAiResult(value, moduleId);
    setState((current) => {
      if (moduleId === "profile") return setProfileFieldValue(current, "headline", cleanedValue);
      if (moduleId === "summary") return setSummaryValue(current, cleanedValue);
      if (moduleId === "education") {
        let next = current;
        const entry = next.education[0];
        if (!entry) return next;
        if (!entry.highlights[0]) next = appendHighlight(next, "education", entry.id);
        return setHighlightValue(next, "education", entry.id, next.education[0].highlights[0].id, cleanedValue);
      }
      if (moduleId === "experience" && current.experience[0]) return setEntryFieldValue(current, "experience", current.experience[0].id, "description", cleanedValue);
      if (moduleId === "projects" && current.projects[0]) return setEntryFieldValue(current, "projects", current.projects[0].id, "description", cleanedValue);
      if (moduleId === "skills" && current.skills[0]) return setEntryFieldValue(current, "skills", current.skills[0].id, "supplement", cleanedValue);
      if (["certificates", "languages", "portfolio", "custom"].includes(moduleId)) {
        const extraId = moduleId as ResumeExtraSectionId;
        const entry = current.extraSections[extraId][0];
        return entry ? setExtraFieldValue(current, extraId, entry.id, "detail", cleanedValue) : current;
      }
      return current;
    });
    setAiModuleId(null);
    setSaveMessage("已采用 AI 优化稿");
  }

  function cleanAiResult(value: string, moduleId: ResumeStudioSectionId) {
    const usable = value.split(/(?:待补充事实|风险表达|面试追问|追问建议|风险提示)/i)[0];
    const lines = usable.split(/\r?\n/).map((line) => line.replace(/^\s*(?:#{1,6}|[-*•])\s*/, "").replace(/^(?:可直接使用|优化稿|优化建议)\s*[:：]?\s*/i, "").trim()).filter(Boolean);
    if (["education", "experience", "projects", "skills"].includes(moduleId)) return lines.slice(0, 4).join("\n");
    return lines.join(" ").replace(/\s+/g, " ").trim();
  }

  function openFieldAi(title: string, input: string, onApply: (value: string) => void) {
    setAiModuleId(null);
    setAiTarget({ title, input, onApply });
  }

  function sanitizePersistedState(current: ResumeStudioState) {
    const sanitize = (value: string, moduleId: ResumeStudioSectionId) => /###|待补充事实|面试追问|风险表达/.test(value) ? cleanAiResult(value, moduleId) : value;
    return {
      ...current,
      summary: { ...current.summary, value: sanitize(current.summary.value, "summary") },
      education: current.education.map((entry) => ({ ...entry, highlights: entry.highlights.map((item) => ({ ...item, value: sanitize(item.value, "education") })) })),
      experience: current.experience.map((entry) => ({ ...entry, description: { ...entry.description, value: sanitize(entry.description.value, "experience") }, highlights: entry.highlights.map((item) => ({ ...item, value: sanitize(item.value, "experience") })) })),
      projects: current.projects.map((entry) => ({ ...entry, description: { ...entry.description, value: sanitize(entry.description.value, "projects") }, highlights: entry.highlights.map((item) => ({ ...item, value: sanitize(item.value, "projects") })) })),
      jobRequirement: normalizeJobRequirement((current as unknown as { jobRequirement?: unknown }).jobRequirement),
    };
  }

  function renderProfile() {
    const fields: Array<[keyof Omit<ResumeProfileFields, "photoDataUrl">, string, string?]> = [
      ["name", "姓名"], ["headline", "职位"], ["age", "年龄", "number"], ["gender", "性别"],
      ["politicalStatus", "政治面貌"], ["ethnicity", "民族"], ["nativePlace", "籍贯"],
      ["maritalStatus", "婚姻状况"], ["yearsOfExperience", "工作年限"], ["highestEducation", "最高学历"],
      ["email", "邮箱", "email"], ["phone", "电话", "tel"], ["wechat", "微信"], ["location", "所在地"], ["website", "个人网站", "url"],
    ];
    return (
      <ModuleCard moduleId="profile" onAi={setAiModuleId} state={state} setState={setState}>
        <div className="studio-card-content">
          <div className="studio-avatar-row">
            <button className={["studio-avatar-placeholder", state.photoShape === "id-photo" ? "studio-avatar-id-photo" : ""].join(" ")} onClick={() => photoInputRef.current?.click()} type="button">
              {state.profile.photoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="已上传照片" src={state.profile.photoDataUrl} />
              ) : <span>上传照片</span>}
            </button>
            <div className="studio-segmented" aria-label="照片形状">
              <button aria-pressed={state.photoShape === "circle"} onClick={() => setState({ ...state, photoShape: "circle" })} type="button">圆形</button>
              <button aria-pressed={state.photoShape === "id-photo"} onClick={() => setState({ ...state, photoShape: "id-photo" })} type="button">1寸照</button>
            </div>
            <input ref={photoInputRef} aria-label="上传简历照片" className="sr-only" accept="image/*" type="file" onChange={(event) => { handlePhotoFile(event.target.files?.[0]); event.target.value = ""; }} />
          </div>
          <div className="studio-form-grid">
            {fields.map(([key, label, type]) => <TextControl field={state.profile[key]} key={key} label={label} type={type} onChange={(value) => updateProfile(key, value)} onToggle={() => toggleProfile(key)} />)}
            <StudioField label="模板"><select aria-label="模板" value={state.selectedTemplateId} onChange={(event) => setState({ ...state, selectedTemplateId: event.target.value })}>{templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></StudioField>
          </div>
        </div>
      </ModuleCard>
    );
  }

  function renderSummary() {
    return <ModuleCard moduleId="summary" onAi={setAiModuleId} state={state} setState={setState}><div className="studio-card-content"><StudioField field={state.summary} label="描述" onToggle={() => setState((current) => setSummaryVisibility(current, !current.summary.visible))}><textarea aria-label="描述" rows={6} value={state.summary.value} onChange={(event) => setState((current) => setSummaryValue(current, event.target.value))} /></StudioField></div></ModuleCard>;
  }

  function entryField(moduleId: EntryModuleId, entryId: string, key: string, label: string, field: ResumeField, type = "text", ai = false) {
    const control = type === "textarea" ? <textarea aria-label={label} rows={3} value={field.value} onChange={(event) => setState((current) => setEntryFieldValue(current, moduleId, entryId, key, event.target.value))} /> : <input aria-label={label} type={type} value={field.value} onChange={(event) => setState((current) => setEntryFieldValue(current, moduleId, entryId, key, event.target.value))} />;
    return <StudioField field={field} key={key} label={label} onToggle={() => setState((current) => setEntryFieldVisibility(current, moduleId, entryId, key, !field.visible))}>{ai ? <div className="studio-ai-field-control">{control}<button aria-label={`AI 润色${label}`} className="studio-field-ai-button" disabled={!field.value.trim()} onClick={() => openFieldAi(`润色${label}`, field.value, (value) => setState((current) => setEntryFieldValue(current, moduleId, entryId, key, value)))} type="button">AI 润色</button></div> : control}</StudioField>;
  }

  function renderHighlights(moduleId: HighlightModuleId, entry: ResumeStudioState[HighlightModuleId][number]) {
    return <div className="studio-entry-highlights"><span>补充</span>{entry.highlights.map((highlight) => <div className="studio-highlight-row" key={highlight.id}><input aria-label="补充" value={highlight.value} onChange={(event) => setState((current) => setHighlightValue(current, moduleId, entry.id, highlight.id, event.target.value))} /><button aria-label={`AI 润色补充 ${highlight.id}`} className="studio-field-ai-button" disabled={!highlight.value.trim()} onClick={() => openFieldAi("润色补充", highlight.value, (value) => setState((current) => setHighlightValue(current, moduleId, entry.id, highlight.id, value)))} type="button">AI</button><button aria-label="删除补充" onClick={() => setState((current) => removeHighlight(current, moduleId, entry.id, highlight.id))} type="button">×</button></div>)}<button aria-label="添加补充" className="studio-add-detail" onClick={() => setState((current) => appendHighlight(current, moduleId, entry.id))} type="button">+ 添加补充</button></div>;
  }

  function renderEntryFields(
    moduleId: EntryModuleId,
    entry: ResumeEducationEntry | ResumeStructuredExperienceEntry | ResumeStructuredProjectEntry | ResumeSkillEntry,
  ) {
    if (moduleId === "education") {
      const item = entry as ResumeEducationEntry;
      return <>{entryField(moduleId, item.id, "school", "学校", item.school)}{entryField(moduleId, item.id, "degree", "学位", item.degree)}{entryField(moduleId, item.id, "major", "专业", item.major)}{entryField(moduleId, item.id, "gpa", "GPA", item.gpa)}{entryField(moduleId, item.id, "startMonth", "开始时间", item.startMonth, "month")}{entryField(moduleId, item.id, "endMonth", "结束时间", item.endMonth, "month")}</>;
    }
    if (moduleId === "experience") {
      const item = entry as ResumeStructuredExperienceEntry;
      return <>{entryField(moduleId, item.id, "organization", "组织", item.organization)}{entryField(moduleId, item.id, "role", "角色", item.role)}{entryField(moduleId, item.id, "startMonth", "开始时间", item.startMonth, "month")}{entryField(moduleId, item.id, "endMonth", "结束时间", item.endMonth, "month")}{entryField(moduleId, item.id, "description", "经历描述", item.description, "textarea", true)}</>;
    }
    if (moduleId === "projects") {
      const item = entry as ResumeStructuredProjectEntry;
      return <>{entryField(moduleId, item.id, "name", "项目名称", item.name)}{entryField(moduleId, item.id, "startMonth", "开始时间", item.startMonth, "month")}{entryField(moduleId, item.id, "endMonth", "结束时间", item.endMonth, "month")}{entryField(moduleId, item.id, "description", "项目描述", item.description, "textarea", true)}</>;
    }
    const item = entry as ResumeSkillEntry;
    return <>{entryField(moduleId, item.id, "name", "技能或证书名称", item.name)}{entryField(moduleId, item.id, "supplement", "补充", item.supplement)}</>;
  }

  function renderEntryModule(moduleId: EntryModuleId) {
    const entries = state[moduleId];
    const labels = { education: "教育经历", experience: "实践经历", projects: "项目经历", skills: "技能或证书" };
    return (
      <ModuleCard moduleId={moduleId} onAi={setAiModuleId} showAi={false} state={state} setState={setState}>
        <div className="studio-card-content studio-entry-list">
          {entries.map((entry, index) => (
            <div className="studio-entry-editor" key={entry.id}>
              <div className="studio-entry-heading"><span>{labels[moduleId]}条目 {index + 1}</span><button aria-label={`删除${labels[moduleId]}条目 ${index + 1}`} onClick={() => setState((current) => removeEntry(current, moduleId, entry.id))} type="button">×</button></div>
              <div className="studio-form-grid">
                {renderEntryFields(moduleId, entry)}
              </div>
              {moduleId !== "skills" ? renderHighlights(moduleId, entry as ResumeStudioState[HighlightModuleId][number]) : null}
            </div>
          ))}
          <button aria-label={`添加${labels[moduleId]}`} className="studio-add-entry" onClick={() => setState((current) => appendEntry(current, moduleId))} type="button">+ 添加{labels[moduleId]}</button>
        </div>
      </ModuleCard>
    );
  }

  function getResumeFactSummary() {
    return [
      `求职方向：${state.profile.headline.value || "未填写"}`,
      `个人简介：${state.summary.value || "未填写"}`,
      `教育背景：${state.education.map((item) => [item.school.value, item.major.value, item.degree.value, item.gpa.value].filter(Boolean).join(" / ")).filter(Boolean).join("；") || "未填写"}`,
      `实践经历：${state.experience.map((item) => [item.organization.value, item.role.value, item.description.value, ...item.highlights.map((highlight) => highlight.value)].filter(Boolean).join("；")).join("\n") || "未填写"}`,
      `项目经历：${state.projects.map((item) => [item.name.value, item.description.value, ...item.highlights.map((highlight) => highlight.value)].filter(Boolean).join("；")).join("\n") || "未填写"}`,
      `技能或证书：${state.skills.map((item) => [item.name.value, item.supplement.value].filter(Boolean).join("：")).join("；") || "未填写"}`,
    ].join("\n");
  }

  function renderExtraModule(moduleId: ResumeExtraSectionId) {
    const entries = state.extraSections[moduleId];
    const configs: Record<ResumeExtraSectionId, {
      addLabel: string;
      fields: Array<[keyof Omit<ResumeExtraEntry, "id">, string, string?]>;
    }> = {
      certificates: { addLabel: "资格证书", fields: [["title", "证书名称"], ["subtitle", "颁发机构"], ["date", "获得时间", "month"], ["detail", "说明", "textarea"]] },
      languages: { addLabel: "语言能力", fields: [["title", "语言"], ["subtitle", "能力等级"], ["date", "认证时间", "month"], ["detail", "说明", "textarea"]] },
      portfolio: { addLabel: "作品链接", fields: [["title", "作品名称"], ["subtitle", "链接", "url"], ["date", "日期", "month"], ["detail", "作品说明", "textarea"]] },
      custom: { addLabel: "自定义条目", fields: [["title", "条目名称"], ["subtitle", "副标题"], ["date", "日期", "month"], ["detail", "详细内容", "textarea"]] },
    };
    const config = configs[moduleId];
    return (
      <ModuleCard moduleId={moduleId} onAi={setAiModuleId} showAi={false} state={state} setState={setState}>
        <div className="studio-card-content studio-entry-list">
          {entries.map((entry, index) => (
            <div className="studio-entry-editor" key={entry.id}>
              <div className="studio-entry-heading"><span>{config.addLabel}条目 {index + 1}</span><button aria-label={`删除${config.addLabel}条目 ${index + 1}`} onClick={() => setState((current) => removeExtraEntry(current, moduleId, entry.id))} type="button">×</button></div>
              <div className="studio-form-grid">
                {config.fields.map(([key, label, type = "text"]) => {
                  const field = entry[key];
                  const control = type === "textarea"
                    ? <textarea aria-label={label} rows={3} value={field.value} onChange={(event) => setState((current) => setExtraFieldValue(current, moduleId, entry.id, key, event.target.value))} />
                    : <input aria-label={label} type={type} value={field.value} onChange={(event) => setState((current) => setExtraFieldValue(current, moduleId, entry.id, key, event.target.value))} />;
                  return <StudioField field={field} key={key} label={label} onToggle={() => setState((current) => setExtraFieldVisibility(current, moduleId, entry.id, key, !field.visible))}>{control}</StudioField>;
                })}
              </div>
            </div>
          ))}
          <button aria-label={`添加${config.addLabel}`} className="studio-add-entry" onClick={() => setState((current) => appendExtraEntry(current, moduleId))} type="button">+ 添加{config.addLabel}</button>
        </div>
      </ModuleCard>
    );
  }

  function renderSelectedModule() {
    if (state.selectedModuleId === "profile") return renderProfile();
    if (state.selectedModuleId === "summary") return renderSummary();
    if (["education", "experience", "projects", "skills"].includes(state.selectedModuleId)) {
      return renderEntryModule(state.selectedModuleId as EntryModuleId);
    }
    return renderExtraModule(state.selectedModuleId as ResumeExtraSectionId);
  }

  return (
    <div className="studio-workbench">
      <header className="studio-topbar">
        <div className="studio-titlebar"><Link className="studio-back-link" href="/dashboard" aria-label="返回工作台">←</Link><div><p>Resume Studio</p><h1>{displayTitle}</h1></div><span className="studio-save-state">{saveMessage}</span></div>
        <div className="studio-toolbar" aria-label="简历制作工具栏">
          <button aria-label="撤销" type="button">↶</button>
          <button aria-label="重做" type="button">↷</button>
          <button onClick={() => setResumeImportOpen(true)} type="button">AI 导入</button>
          <button onClick={() => setJobRequirementOpen(true)} type="button">JD 要求</button>
          <button onClick={handleLocalSave} type="button">本地保存</button>
          <button aria-label="PDF 导出" onClick={handleExportPdf} type="button">PDF 导出</button>
          <button aria-label="Word 导出" onClick={handleExportWord} type="button">Word 导出</button>
          <button className="studio-toolbar-ai-button" onClick={() => setAiTestOpen(true)} type="button">AI 优化</button>
          <button onClick={() => setJdMatchOpen(true)} type="button">JD 匹配</button>
          <button aria-expanded={themeOpen} onClick={() => setThemeOpen((open) => !open)} type="button">主题</button>
        </div>
        <div className="studio-history-controls" aria-label="编辑历史"><button aria-label="撤回" disabled={historyIndexRef.current === 0} onClick={undo} type="button">↶</button><button aria-label="重做" disabled={historyIndexRef.current >= historyRef.current.length - 1} onClick={redo} type="button">↷</button></div>
      </header>
      {themeOpen ? <ThemeEditor appearance={state.appearance} onAppearanceChange={(patch) => setState((current) => setAppearance(current, patch))} onClose={() => setThemeOpen(false)} onTemplateChange={(templateId) => setState((current) => ({ ...current, selectedTemplateId: templateId }))} selectedTemplateId={state.selectedTemplateId} templates={templates} /> : null}
      <div className="studio-body">
        <ModuleSidebar modules={state.modules} selectedModuleId={state.selectedModuleId} onDelete={(id) => setState((current) => deleteModule(current, id))} onRename={(id, title) => setState((current) => renameModule(current, id, title))} onReorder={(source, target) => setState((current) => reorderModule(current, source, target))} onRestore={(id) => setState((current) => restoreModule(current, id))} onSelect={(id) => setState((current) => selectModule(current, id))} />
        <main className="studio-editor-panel" aria-label="简历编辑区"><div className="studio-editor-scroll">{renderSelectedModule()}</div></main>
        <aside className="studio-preview-panel"><div className="studio-preview-heading"><div><p>实时预览</p><h2>{selectedTemplate.name}</h2></div></div><A4Preview state={state} template={selectedTemplate} /></aside>
      </div>
      {pendingPhotoSource ? (
        <PhotoCropDialog
          imageSource={pendingPhotoSource}
          initialShape={state.photoShape}
          onCancel={() => setPendingPhotoSource("")}
          onConfirm={(dataUrl, shape) => {
            setState((current) => setPhoto(current, dataUrl, shape));
            setPendingPhotoSource("");
          }}
        />
      ) : null}
      {resumeImportOpen ? (
        <ResumeImportDialog
          onApply={handleResumeImportApply}
          onClose={() => setResumeImportOpen(false)}
          resumeId={resumeTitle}
        />
      ) : null}
      {aiModuleId ? (
        <AiPolishDialog
          input={getAiInput(aiModuleId)}
          jobRequirement={state.jobRequirement}
          onApply={(value) => applyAiResult(aiModuleId, value)}
          onClose={() => setAiModuleId(null)}
          resumeId={resumeTitle}
        />
      ) : null}
      {aiTarget ? <AiPolishDialog input={aiTarget.input} jobRequirement={state.jobRequirement} title={aiTarget.title} onApply={(value) => { aiTarget.onApply(cleanAiResult(value, "projects")); setAiTarget(null); setSaveMessage("已采用 AI 优化稿"); }} onClose={() => setAiTarget(null)} resumeId={resumeTitle} /> : null}
      {jobRequirementOpen ? (
        <JobRequirementDialog
          jobRequirement={state.jobRequirement}
          onCancel={() => setJobRequirementOpen(false)}
          onSave={(jobRequirement) => {
            setState((current) => ({ ...current, jobRequirement }));
            setJobRequirementOpen(false);
            setSaveMessage("保存成功");
          }}
          resumeId={resumeTitle}
        />
      ) : null}
      {aiTestOpen ? <AiTestDialog onClose={() => setAiTestOpen(false)} resumeId={resumeTitle} /> : null}
      {jdMatchOpen ? <JdMatchDialog jobRequirement={state.jobRequirement} onClose={() => setJdMatchOpen(false)} resumeId={resumeTitle} resumeInput={getResumeFactSummary()} /> : null}
      {wordExportConfirmOpen ? (
        <div className="studio-dialog-backdrop" role="presentation">
          <section className="studio-dialog studio-export-dialog" role="dialog" aria-modal="true" aria-labelledby="word-export-title">
            <div className="studio-dialog-heading">
              <div>
                <p>导出提醒</p>
                <h2 id="word-export-title">确认生成 Word 文件？</h2>
              </div>
              <button aria-label="关闭 Word 导出提醒" onClick={() => setWordExportConfirmOpen(false)} type="button">×</button>
            </div>
            <p className="studio-export-note">
              Word 文件会尽量保留当前内容与样式，但不同版本的 Word / WPS 可能与网页预览画面存在排版差异。
            </p>
            <div className="studio-dialog-actions">
              <button onClick={() => setWordExportConfirmOpen(false)} type="button">取消</button>
              <button className="button button-primary" onClick={confirmExportWord} type="button">确认生成 Word</button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
