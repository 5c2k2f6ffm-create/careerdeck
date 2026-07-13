"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { JdMatchDock } from "@/features/resume-studio/jd-match/jd-match-dock";
import { ResumeRenderer } from "@/features/resume-studio/resume-renderer";
import { createSampleResumeDraft } from "@/features/resume-studio/sample-draft";
import {
  createResumeStudioSnapshot,
  parseResumeStudioSnapshot,
  resumeStudioStorageKey,
} from "@/features/resume-studio/resume-studio-storage";
import type {
  ResumeStudioDraft,
  ResumeStudioPhotoShape,
  ResumeStudioSectionId,
  ResumeStudioTemplate,
} from "@/features/resume-studio/types";

type EditableDraftKey = keyof Pick<
  ResumeStudioDraft,
  "name" | "headline" | "contact" | "summary" | "education"
>;

type StudioModule = {
  id: ResumeStudioSectionId;
  label: string;
  tone: "active" | "ready";
};

type AddableModule = {
  id: string;
  label: string;
  tone: "planned";
};

const coreModules: StudioModule[] = [
  { id: "profile", label: "个人信息", tone: "active" },
  { id: "summary", label: "个人简介", tone: "ready" },
  { id: "education", label: "教育背景", tone: "ready" },
  { id: "experience", label: "实践经历", tone: "ready" },
  { id: "projects", label: "项目经历", tone: "ready" },
  { id: "skills", label: "技能证书", tone: "ready" },
];

const coreModuleIds = new Set<ResumeStudioSectionId>(coreModules.map((module) => module.id));

const addableModules: AddableModule[] = [
  { id: "certificates", label: "资格证书", tone: "planned" },
  { id: "languages", label: "语言能力", tone: "planned" },
  { id: "portfolio", label: "作品链接", tone: "planned" },
  { id: "custom", label: "自定义模块", tone: "planned" },
];

function updateDraftField(
  draft: ResumeStudioDraft,
  key: EditableDraftKey,
  value: string,
): ResumeStudioDraft {
  return { ...draft, [key]: value };
}

function splitLines(value: string) {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function StudioField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function ModuleList({
  draggingModuleId,
  modules,
  onDragEnd,
  onDragMove,
  onDragOverModule,
  onDragStartModule,
  title,
}: {
  draggingModuleId?: ResumeStudioSectionId | null;
  modules: (StudioModule | AddableModule)[];
  onDragEnd?: () => void;
  onDragMove?: (clientX: number, clientY: number) => void;
  onDragOverModule?: (
    targetModuleId: ResumeStudioSectionId,
    sourceModuleId?: ResumeStudioSectionId,
  ) => void;
  onDragStartModule?: (moduleId: ResumeStudioSectionId) => void;
  title: string;
}) {
  return (
    <div className="studio-module-group">
      <p>{title}</p>
      <div>
        {modules.map((module) => {
          const canDrag = Boolean(onDragStartModule);

          return (
            <button
              data-module-id={canDrag ? module.id : undefined}
              data-reorderable={canDrag ? "true" : undefined}
              className={[
                "studio-module",
                `studio-module-${module.tone}`,
                draggingModuleId === module.id ? "studio-module-dragging" : "",
              ].join(" ")}
              draggable={canDrag}
              aria-grabbed={draggingModuleId === module.id}
              key={module.id}
              onDrag={(event) => {
                if (!canDrag || (event.clientX === 0 && event.clientY === 0)) {
                  return;
                }

                onDragMove?.(event.clientX, event.clientY);
              }}
              onDragEnd={onDragEnd}
              onDragOver={(event) => {
                if (!onDragOverModule || !canDrag) {
                  return;
                }

                event.preventDefault();
                onDragOverModule(module.id as ResumeStudioSectionId);
              }}
              onDrop={(event) => {
                if (!onDragOverModule || !canDrag) {
                  return;
                }

                event.preventDefault();
                const sourceModuleId = event.dataTransfer?.getData("text/plain") as
                  | ResumeStudioSectionId
                  | undefined;
                onDragOverModule(module.id as ResumeStudioSectionId, sourceModuleId);
                onDragEnd?.();
              }}
              onDragStart={(event) => {
                if (!canDrag) {
                  return;
                }

                if (event.dataTransfer) {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", module.id);
                }
                onDragStartModule?.(module.id as ResumeStudioSectionId);
              }}
              onMouseDown={() => {
                if (!canDrag) {
                  return;
                }

                onDragStartModule?.(module.id as ResumeStudioSectionId);
              }}
              onMouseMove={(event) => {
                if (!canDrag) {
                  return;
                }

                onDragMove?.(event.clientX, event.clientY);
              }}
              onMouseEnter={() => {
                if (!canDrag) {
                  return;
                }

                onDragOverModule?.(module.id as ResumeStudioSectionId);
              }}
              onMouseUp={onDragEnd}
              onPointerDown={() => {
                if (!canDrag) {
                  return;
                }

                onDragStartModule?.(module.id as ResumeStudioSectionId);
              }}
              onPointerMove={(event) => {
                if (!canDrag) {
                  return;
                }

                onDragMove?.(event.clientX, event.clientY);
              }}
              onPointerEnter={() => {
                if (!canDrag) {
                  return;
                }

                onDragOverModule?.(module.id as ResumeStudioSectionId);
              }}
              onPointerUp={onDragEnd}
              type="button"
            >
              <span aria-hidden="true">{module.tone === "planned" ? "+" : "·"}</span>
              {module.label}
            </button>
          );
        })}
      </div>
    </div>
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
  const [selectedTemplateId, setSelectedTemplateId] = useState(template.id);
  const [draft, setDraft] = useState(() => createSampleResumeDraft(template.id));
  const [saveMessage, setSaveMessage] = useState("本地编辑中");
  const draggingModuleRef = useRef<ResumeStudioSectionId | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [draggingModuleId, setDraggingModuleId] = useState<ResumeStudioSectionId | null>(null);
  const moveModuleRef = useRef<(targetModuleId: ResumeStudioSectionId) => void>(() => {});
  const [moduleOrder, setModuleOrder] = useState<ResumeStudioSectionId[]>(() =>
    coreModules.map((module) => module.id),
  );
  const [photoShape, setPhotoShape] = useState<ResumeStudioPhotoShape>("circle");
  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === selectedTemplateId) ?? template,
    [selectedTemplateId, template, templates],
  );
  const orderedCoreModules = useMemo(
    () =>
      moduleOrder
        .map((moduleId) => coreModules.find((module) => module.id === moduleId))
        .filter((module): module is StudioModule => Boolean(module)),
    [moduleOrder],
  );

  useEffect(() => {
    const restoreTimer = window.setTimeout(() => {
      const savedSnapshot = window.localStorage.getItem(resumeStudioStorageKey);

      if (!savedSnapshot) {
        return;
      }

      const parsedSnapshot = parseResumeStudioSnapshot(savedSnapshot);

      if (!parsedSnapshot) {
        setSaveMessage("本地保存无法读取");
        return;
      }

      setDraft(parsedSnapshot.draft);
      setSelectedTemplateId(parsedSnapshot.selectedTemplateId);
      setModuleOrder(parsedSnapshot.sectionOrder);
      setPhotoShape(parsedSnapshot.photoShape);
      setSaveMessage("已加载本地保存");
    }, 0);

    return () => window.clearTimeout(restoreTimer);
  }, []);

  const currentSnapshot = useCallback(
    () =>
      createResumeStudioSnapshot({
        draft,
        photoShape,
        sectionOrder: moduleOrder,
        selectedTemplateId,
      }),
    [draft, moduleOrder, photoShape, selectedTemplateId],
  );

  function handleTemplateChange(templateId: string) {
    setSelectedTemplateId(templateId);
    setDraft((current) => ({ ...current, templateId }));
    setSaveMessage("本地编辑中");
  }

  function handleLocalSave() {
    const snapshot = currentSnapshot();
    window.localStorage.setItem(resumeStudioStorageKey, JSON.stringify(snapshot));
    setSaveMessage("已本地保存");
  }

  function handleExportJson() {
    const snapshot = currentSnapshot();
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${draft.name || "careerdeck-resume"}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setSaveMessage("JSON 已导出");
  }

  async function handleImportJson(file: File | undefined) {
    if (!file) {
      return;
    }

    const snapshot = parseResumeStudioSnapshot(await file.text());

    if (!snapshot) {
      setSaveMessage("JSON 格式无效");
      return;
    }

    setDraft(snapshot.draft);
    setSelectedTemplateId(snapshot.selectedTemplateId);
    setModuleOrder(snapshot.sectionOrder);
    setPhotoShape(snapshot.photoShape);
    setSaveMessage("已导入 JSON");
  }

  function startModuleDrag(moduleId: ResumeStudioSectionId) {
    draggingModuleRef.current = moduleId;
    setDraggingModuleId(moduleId);
  }

  function clearModuleDrag() {
    draggingModuleRef.current = null;
    setDraggingModuleId(null);
  }

  const moveModule = useCallback((
    targetModuleId: ResumeStudioSectionId,
    explicitSourceModuleId?: ResumeStudioSectionId,
  ) => {
    const sourceModuleId = explicitSourceModuleId ?? draggingModuleRef.current ?? draggingModuleId;
    if (!sourceModuleId || sourceModuleId === targetModuleId) {
      return;
    }

    setModuleOrder((currentOrder) => {
      const sourceIndex = currentOrder.indexOf(sourceModuleId);
      const originalTargetIndex = currentOrder.indexOf(targetModuleId);
      if (sourceIndex < 0 || originalTargetIndex < 0) {
        return currentOrder;
      }

      const nextOrder = [...currentOrder];
      const [movedModule] = nextOrder.splice(sourceIndex, 1);
      const targetIndex = nextOrder.indexOf(targetModuleId);
      nextOrder.splice(targetIndex, 0, movedModule);
      return nextOrder;
    });
  }, [draggingModuleId]);

  useEffect(() => {
    moveModuleRef.current = moveModule;
  }, [moveModule]);

  const moveModuleAtPoint = useCallback((clientX: number, clientY: number) => {
    const hoveredModule = Array.from(
      document.querySelectorAll<HTMLButtonElement>("button[data-module-id]"),
    ).find((moduleButton) => {
      const rect = moduleButton.getBoundingClientRect();
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      );
    });
    const hoveredModuleId = hoveredModule?.dataset.moduleId as ResumeStudioSectionId | undefined;

    if (hoveredModuleId && coreModuleIds.has(hoveredModuleId)) {
      moveModuleRef.current(hoveredModuleId);
    }
  }, []);

  useEffect(() => {
    if (!draggingModuleId) {
      return;
    }

    function handleDragMove(event: MouseEvent | PointerEvent | DragEvent) {
      moveModuleAtPoint(event.clientX, event.clientY);
    }

    function handleDragEnd() {
      draggingModuleRef.current = null;
      setDraggingModuleId(null);
    }

    function handleDrop(event: DragEvent) {
      moveModuleAtPoint(event.clientX, event.clientY);
      handleDragEnd();
    }

    window.addEventListener("dragover", handleDragMove);
    window.addEventListener("drop", handleDrop);
    window.addEventListener("dragend", handleDragEnd);
    window.addEventListener("mousemove", handleDragMove);
    window.addEventListener("pointermove", handleDragMove);
    window.addEventListener("mouseup", handleDragEnd);
    window.addEventListener("pointerup", handleDragEnd);

    return () => {
      window.removeEventListener("dragover", handleDragMove);
      window.removeEventListener("drop", handleDrop);
      window.removeEventListener("dragend", handleDragEnd);
      window.removeEventListener("mousemove", handleDragMove);
      window.removeEventListener("pointermove", handleDragMove);
      window.removeEventListener("mouseup", handleDragEnd);
      window.removeEventListener("pointerup", handleDragEnd);
    };
  }, [draggingModuleId, moveModuleAtPoint]);

  function renderEditorModule(moduleId: ResumeStudioSectionId) {
    switch (moduleId) {
      case "profile":
        return (
          <section className="studio-card studio-card-profile" aria-labelledby="studio-editor-title" key={moduleId}>
            <div className="studio-card-heading">
              <div>
                <p className="studio-card-kicker">当前模块</p>
                <h2 id="studio-editor-title">个人信息</h2>
              </div>
              <span className="studio-card-action">可编辑</span>
            </div>

            <div className="studio-avatar-row">
              <div
                aria-label="照片占位"
                className={[
                  "studio-avatar-placeholder",
                  photoShape === "id-photo" ? "studio-avatar-id-photo" : "",
                ].join(" ")}
              >
                <span>照片</span>
              </div>
              <div className="studio-segmented" aria-label="照片形状">
                <button
                  aria-pressed={photoShape === "circle"}
                  onClick={() => setPhotoShape("circle")}
                  type="button"
                >
                  圆形
                </button>
                <button
                  aria-pressed={photoShape === "id-photo"}
                  onClick={() => setPhotoShape("id-photo")}
                  type="button"
                >
                  1寸照
                </button>
              </div>
            </div>

            <div className="studio-form-grid">
              <StudioField label="姓名">
                <input
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((current) => updateDraftField(current, "name", event.target.value))
                  }
                />
              </StudioField>
              <StudioField label="职位">
                <input
                  value={draft.headline}
                  onChange={(event) =>
                    setDraft((current) =>
                      updateDraftField(current, "headline", event.target.value),
                    )
                  }
                />
              </StudioField>
              <StudioField label="联系方式">
                <input
                  value={draft.contact}
                  onChange={(event) =>
                    setDraft((current) =>
                      updateDraftField(current, "contact", event.target.value),
                    )
                  }
                />
              </StudioField>
              <StudioField label="模板">
                <select
                  value={selectedTemplateId}
                  onChange={(event) => handleTemplateChange(event.target.value)}
                >
                  {templates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </StudioField>
            </div>
          </section>
        );
      case "summary":
        return (
          <section className="studio-card" aria-labelledby="studio-summary-title" key={moduleId}>
            <div className="studio-card-heading">
              <h3 id="studio-summary-title">个人简介</h3>
              <button className="studio-icon-button" type="button" aria-label="优化个人简介">
                AI
              </button>
            </div>
            <StudioField label="描述">
              <textarea
                rows={5}
                value={draft.summary}
                onChange={(event) =>
                  setDraft((current) => updateDraftField(current, "summary", event.target.value))
                }
              />
            </StudioField>
          </section>
        );
      case "education":
        return (
          <section className="studio-card" aria-labelledby="studio-education-title" key={moduleId}>
            <div className="studio-card-heading">
              <h3 id="studio-education-title">教育背景</h3>
              <span className="studio-card-action">1 条</span>
            </div>
            <StudioField label="学校、专业和时间">
              <textarea
                rows={3}
                value={draft.education}
                onChange={(event) =>
                  setDraft((current) => updateDraftField(current, "education", event.target.value))
                }
              />
            </StudioField>
          </section>
        );
      case "experience":
        return (
          <section className="studio-card" aria-labelledby="studio-experience-title" key={moduleId}>
            <div className="studio-card-heading">
              <h3 id="studio-experience-title">实践经历</h3>
              <button className="studio-icon-button" type="button" aria-label="添加实践经历">
                +
              </button>
            </div>
            <div className="studio-form-grid">
              <StudioField label="角色">
                <input value={draft.experiences[0]?.role ?? ""} readOnly />
              </StudioField>
              <StudioField label="组织">
                <input value={draft.experiences[0]?.organization ?? ""} readOnly />
              </StudioField>
            </div>
            <StudioField label="经历要点">
              <textarea
                rows={6}
                value={draft.experiences[0]?.bullets.join("\n") ?? ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    experiences: current.experiences.map((experience, index) =>
                      index === 0
                        ? { ...experience, bullets: splitLines(event.target.value) }
                        : experience,
                    ),
                  }))
                }
              />
            </StudioField>
          </section>
        );
      case "projects":
        return (
          <section className="studio-card" aria-labelledby="studio-projects-title" key={moduleId}>
            <div className="studio-card-heading">
              <h3 id="studio-projects-title">项目经历</h3>
              <span className="studio-card-action">1 条</span>
            </div>
            <StudioField label="项目名称">
              <input value={draft.projects[0]?.name ?? ""} readOnly />
            </StudioField>
            <StudioField label="项目描述">
              <textarea rows={3} value={draft.projects[0]?.description ?? ""} readOnly />
            </StudioField>
          </section>
        );
      case "skills":
        return (
          <section className="studio-card" aria-labelledby="studio-skills-title" key={moduleId}>
            <div className="studio-card-heading">
              <h3 id="studio-skills-title">技能证书</h3>
              <span className="studio-card-action">{draft.skills.length} 项</span>
            </div>
            <div className="studio-skill-editor">
              {draft.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
          </section>
        );
      default:
        return null;
    }
  }

  return (
    <div className="studio-workbench">
      <header className="studio-topbar">
        <div className="studio-titlebar">
          <Link className="studio-back-link" href="/dashboard" aria-label="返回工作台">
            ←
          </Link>
          <div>
            <p>Resume Studio</p>
            <h1>{resumeTitle}</h1>
          </div>
          <span className="studio-save-state">{saveMessage}</span>
        </div>

        <div className="studio-toolbar" aria-label="简历制作工具栏">
          <button type="button" aria-label="撤销">
            ↶
          </button>
          <button type="button" aria-label="重做">
            ↷
          </button>
          <button type="button" onClick={handleLocalSave}>
            本地保存
          </button>
          <button type="button" onClick={handleExportJson}>
            导出 JSON
          </button>
          <button type="button" onClick={() => importInputRef.current?.click()}>
            导入 JSON
          </button>
          <button type="button">AI 优化</button>
          <button type="button">JD 匹配</button>
          <button type="button">主题</button>
          <button type="button">中文</button>
          <input
            ref={importInputRef}
            aria-label="导入 CareerDeck JSON"
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => {
              void handleImportJson(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
      </header>

      <div className="studio-body editor-layout">
        <aside className="studio-sidebar" aria-label="简历模块">
          <div className="studio-sidebar-brand">
            <span className="brand-mark" aria-hidden="true">
              C
            </span>
            <strong>CareerDeck</strong>
          </div>
          <ModuleList
            draggingModuleId={draggingModuleId}
            modules={orderedCoreModules}
            onDragEnd={clearModuleDrag}
            onDragMove={moveModuleAtPoint}
            onDragOverModule={moveModule}
            onDragStartModule={startModuleDrag}
            title="简历模块"
          />
          <ModuleList title="添加模块" modules={addableModules} />
        </aside>

        <section className="studio-editor-panel" aria-label="简历编辑区">
          <div className="studio-editor-scroll">
            {moduleOrder.map((moduleId) => renderEditorModule(moduleId))}

            <JdMatchDock />
          </div>
        </section>

        <section className="studio-preview-panel" aria-labelledby="studio-preview-title">
          <div className="studio-preview-heading">
            <div>
              <p>预览</p>
              <h2 id="studio-preview-title">{selectedTemplate.name}</h2>
            </div>
            <div className="studio-zoom-control" aria-label="预览缩放">
              <button type="button" aria-label="缩小预览">
                −
              </button>
              <span>80%</span>
              <button type="button" aria-label="放大预览">
                +
              </button>
            </div>
          </div>
          <div className="studio-paper-stage">
            <ResumeRenderer draft={draft} sectionOrder={moduleOrder} template={selectedTemplate} />
          </div>
        </section>
      </div>
    </div>
  );
}
