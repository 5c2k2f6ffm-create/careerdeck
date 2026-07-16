"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { AiPolishDialog } from "@/features/resume-studio/ai-polish-dialog";
import { ModuleSidebar } from "@/features/resume-studio/module-sidebar";
import { PhotoCropDialog } from "@/features/resume-studio/photo-crop-dialog";
import { ResumeRenderer } from "@/features/resume-studio/resume-renderer";
import {
  appendEntry,
  appendHighlight,
  createInitialResumeStudioState,
  deleteModule,
  removeEntry,
  removeHighlight,
  renameModule,
  reorderModule,
  restoreModule,
  selectModule,
  setEntryFieldValue,
  setEntryFieldVisibility,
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
  parseResumeStudioSnapshot,
  resumeStudioStorageKey,
  serializeResumeStudioSnapshot,
} from "@/features/resume-studio/resume-studio-storage";
import type {
  ResumeEducationEntry,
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
  state,
  setState,
}: {
  children: ReactNode;
  moduleId: ResumeStudioSectionId;
  onAi: (moduleId: ResumeStudioSectionId) => void;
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
          <button aria-label={`AI 润色${moduleConfig.title}`} className="studio-icon-button studio-ai-button" onClick={() => onAi(moduleId)} type="button">AI</button>
          <button aria-label={`${moduleConfig.visible ? "隐藏" : "显示"}${moduleConfig.title}`} className="studio-icon-button" onClick={() => setState((current) => setModuleVisibility(current, moduleId, !moduleConfig.visible))} type="button">{moduleConfig.visible ? "◉" : "○"}</button>
          <button aria-label={`删除${moduleConfig.title}`} className="studio-icon-button" onClick={() => setState((current) => deleteModule(current, moduleId))} type="button">×</button>
        </div>
      </div>
      {children}
    </section>
  );
}

export function ResumeStudio({
  resumeTitle,
  template,
  templates,
}: {
  resumeTitle: string;
  template: ResumeStudioTemplate;
  templates: ResumeStudioTemplate[];
}) {
  const [state, setState] = useState(() => createInitialResumeStudioState(template.id));
  const [saveMessage, setSaveMessage] = useState("本地编辑中");
  const [pendingPhotoSource, setPendingPhotoSource] = useState("");
  const [aiModuleId, setAiModuleId] = useState<ResumeStudioSectionId | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === state.selectedTemplateId) ?? template,
    [state.selectedTemplateId, template, templates],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const raw = window.localStorage.getItem(resumeStudioStorageKey);
      if (!raw) return;
      const parsed = parseResumeStudioSnapshot(raw);
      if (parsed) {
        setState(parsed.state);
        setSaveMessage("已加载本地保存");
      } else {
        setSaveMessage("本地保存无法读取");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function handleLocalSave() {
    window.localStorage.setItem(
      resumeStudioStorageKey,
      serializeResumeStudioSnapshot(createResumeStudioSnapshot(state)),
    );
    setSaveMessage("已本地保存");
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(createResumeStudioSnapshot(state), null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${state.profile.name.value || "careerdeck-resume"}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setSaveMessage("JSON 已导出");
  }

  async function handleImportJson(file?: File) {
    if (!file) return;
    try {
      const parsed = parseResumeStudioSnapshot(await file.text());
      if (!parsed) throw new Error("invalid");
      setState(parsed.state);
      setSaveMessage("已导入 JSON");
    } catch {
      setSaveMessage("JSON 格式无效");
    }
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
    return state.skills.map((entry) => [entry.name.value, entry.level.value].filter(Boolean).join(" · ")).join("\n");
  }

  function applyAiResult(moduleId: ResumeStudioSectionId, value: string) {
    setState((current) => {
      if (moduleId === "profile") return setProfileFieldValue(current, "headline", value);
      if (moduleId === "summary") return setSummaryValue(current, value);
      if (moduleId === "education") {
        let next = current;
        const entry = next.education[0];
        if (!entry) return next;
        if (!entry.highlights[0]) next = appendHighlight(next, "education", entry.id);
        return setHighlightValue(next, "education", entry.id, next.education[0].highlights[0].id, value);
      }
      if (moduleId === "experience" && current.experience[0]) return setEntryFieldValue(current, "experience", current.experience[0].id, "description", value);
      if (moduleId === "projects" && current.projects[0]) return setEntryFieldValue(current, "projects", current.projects[0].id, "description", value);
      if (moduleId === "skills" && current.skills[0]) return setEntryFieldValue(current, "skills", current.skills[0].id, "name", value);
      return current;
    });
    setAiModuleId(null);
    setSaveMessage("已采用 AI 优化稿");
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

  function entryField(moduleId: EntryModuleId, entryId: string, key: string, label: string, field: ResumeField, type = "text") {
    const control = type === "textarea" ? <textarea aria-label={label} rows={3} value={field.value} onChange={(event) => setState((current) => setEntryFieldValue(current, moduleId, entryId, key, event.target.value))} /> : <input aria-label={label} type={type} value={field.value} onChange={(event) => setState((current) => setEntryFieldValue(current, moduleId, entryId, key, event.target.value))} />;
    return <StudioField field={field} key={key} label={label} onToggle={() => setState((current) => setEntryFieldVisibility(current, moduleId, entryId, key, !field.visible))}>{control}</StudioField>;
  }

  function renderHighlights(moduleId: HighlightModuleId, entry: ResumeStudioState[HighlightModuleId][number]) {
    return <div className="studio-entry-highlights"><span>亮点</span>{entry.highlights.map((highlight) => <div className="studio-highlight-row" key={highlight.id}><input aria-label="亮点" value={highlight.value} onChange={(event) => setState((current) => setHighlightValue(current, moduleId, entry.id, highlight.id, event.target.value))} /><button aria-label="删除亮点" onClick={() => setState((current) => removeHighlight(current, moduleId, entry.id, highlight.id))} type="button">×</button></div>)}<button className="studio-add-detail" onClick={() => setState((current) => appendHighlight(current, moduleId, entry.id))} type="button">+ 添加亮点</button></div>;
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
      return <>{entryField(moduleId, item.id, "organization", "组织", item.organization)}{entryField(moduleId, item.id, "role", "角色", item.role)}{entryField(moduleId, item.id, "startMonth", "开始时间", item.startMonth, "month")}{entryField(moduleId, item.id, "endMonth", "结束时间", item.endMonth, "month")}{entryField(moduleId, item.id, "description", "经历描述", item.description, "textarea")}</>;
    }
    if (moduleId === "projects") {
      const item = entry as ResumeStructuredProjectEntry;
      return <>{entryField(moduleId, item.id, "name", "项目名称", item.name)}{entryField(moduleId, item.id, "startMonth", "开始时间", item.startMonth, "month")}{entryField(moduleId, item.id, "endMonth", "结束时间", item.endMonth, "month")}{entryField(moduleId, item.id, "description", "项目描述", item.description, "textarea")}</>;
    }
    const item = entry as ResumeSkillEntry;
    return <>{entryField(moduleId, item.id, "name", "技能或证书名称", item.name)}{entryField(moduleId, item.id, "level", "熟练程度或等级", item.level)}{entryField(moduleId, item.id, "date", "获得时间", item.date, "month")}</>;
  }

  function renderEntryModule(moduleId: EntryModuleId) {
    const entries = state[moduleId];
    const labels = { education: "教育经历", experience: "实践经历", projects: "项目经历", skills: "技能或证书" };
    return (
      <ModuleCard moduleId={moduleId} onAi={setAiModuleId} state={state} setState={setState}>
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

  function renderSelectedModule() {
    if (state.selectedModuleId === "profile") return renderProfile();
    if (state.selectedModuleId === "summary") return renderSummary();
    return renderEntryModule(state.selectedModuleId);
  }

  return (
    <div className="studio-workbench">
      <header className="studio-topbar">
        <div className="studio-titlebar"><Link className="studio-back-link" href="/dashboard" aria-label="返回工作台">←</Link><div><p>Resume Studio</p><h1>{resumeTitle}</h1></div><span className="studio-save-state">{saveMessage}</span></div>
        <div className="studio-toolbar" aria-label="简历制作工具栏"><button aria-label="撤销" type="button">↶</button><button aria-label="重做" type="button">↷</button><button onClick={handleLocalSave} type="button">本地保存</button><button onClick={handleExportJson} type="button">导出 JSON</button><button onClick={() => importInputRef.current?.click()} type="button">导入 JSON</button><button type="button">AI 优化</button><input ref={importInputRef} aria-label="导入 CareerDeck JSON" className="sr-only" type="file" accept="application/json,.json" onChange={(event) => { void handleImportJson(event.target.files?.[0]); event.target.value = ""; }} /></div>
      </header>
      <div className="studio-body">
        <ModuleSidebar modules={state.modules} selectedModuleId={state.selectedModuleId} onDelete={(id) => setState((current) => deleteModule(current, id))} onRename={(id, title) => setState((current) => renameModule(current, id, title))} onReorder={(source, target) => setState((current) => reorderModule(current, source, target))} onRestore={(id) => setState((current) => restoreModule(current, id))} onSelect={(id) => setState((current) => selectModule(current, id))} />
        <main className="studio-editor-panel" aria-label="简历编辑区"><div className="studio-editor-scroll">{renderSelectedModule()}</div></main>
        <aside className="studio-preview-panel"><div className="studio-preview-heading"><div><p>实时预览</p><h2>{selectedTemplate.name}</h2></div></div><div className="studio-paper-stage"><ResumeRenderer state={state} template={selectedTemplate} /></div></aside>
      </div>
      {pendingPhotoSource ? (
        <PhotoCropDialog
          imageSource={pendingPhotoSource}
          initialShape={state.photoShape}
          onCancel={() => setPendingPhotoSource("")}
          onConfirm={(dataUrl, shape) => {
            setState((current) => setPhoto(current, dataUrl, shape));
            setPendingPhotoSource("");
            setSaveMessage("照片已更新");
          }}
        />
      ) : null}
      {aiModuleId ? (
        <AiPolishDialog
          input={getAiInput(aiModuleId)}
          onApply={(value) => applyAiResult(aiModuleId, value)}
          onClose={() => setAiModuleId(null)}
          resumeId={resumeTitle}
        />
      ) : null}
    </div>
  );
}
