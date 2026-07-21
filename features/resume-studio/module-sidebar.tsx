"use client";

import { useState } from "react";

import type { ResumeModuleInstance, ResumeStudioSectionId } from "@/features/resume-studio/types";

export function ModuleSidebar({
  modules,
  onDelete,
  onRename,
  onReorder,
  onRestore,
  onSelect,
  selectedModuleId,
}: {
  modules: ResumeModuleInstance[];
  onDelete: (moduleId: ResumeStudioSectionId) => void;
  onRename: (moduleId: ResumeStudioSectionId, title: string) => void;
  onReorder: (sourceId: ResumeStudioSectionId, targetId: ResumeStudioSectionId) => void;
  onRestore: (moduleId: ResumeStudioSectionId) => void;
  onSelect: (moduleId: ResumeStudioSectionId) => void;
  selectedModuleId: ResumeStudioSectionId;
}) {
  const [draggedId, setDraggedId] = useState<ResumeStudioSectionId | null>(null);
  const [renamingId, setRenamingId] = useState<ResumeStudioSectionId | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const activeModules = modules.filter((module) => module.active);
  const inactiveModules = modules.filter((module) => !module.active);

  function startRename(module: ResumeModuleInstance) {
    setRenamingId(module.id);
    setRenameValue(module.title);
  }

  function saveRename() {
    if (!renamingId || !renameValue.trim()) return;
    onRename(renamingId, renameValue.trim());
    setRenamingId(null);
  }

  return (
    <aside className="studio-sidebar" aria-label="简历模块">
      <div className="studio-sidebar-brand">
        <span className="brand-mark" aria-hidden="true">C</span>
        <strong className="brand-wordmark">CAREERDECK</strong>
      </div>

      <div className="studio-module-group">
        <p>简历模块</p>
        <div>
          {activeModules.map((module) => (
            <div
              className={[
                "studio-module-row",
                selectedModuleId === module.id ? "studio-module-row-active" : "",
              ].join(" ")}
              key={module.id}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (draggedId) onReorder(draggedId, module.id);
                setDraggedId(null);
              }}
            >
              <button
                aria-label={`拖动${module.title}`}
                className="studio-module-handle"
                draggable
                onDragEnd={() => setDraggedId(null)}
                onDragStart={() => setDraggedId(module.id)}
                type="button"
              >
                ⋮
              </button>
              <button
                aria-label={`选择${module.title}`}
                className="studio-module-select"
                onClick={() => onSelect(module.id)}
                type="button"
              >
                {module.title}
              </button>
              <span className="studio-module-actions">
                <button aria-label={`重命名${module.title}`} onClick={() => startRename(module)} type="button">✎</button>
                <button aria-label={`删除${module.title}`} onClick={() => onDelete(module.id)} type="button">×</button>
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="studio-module-group">
        <p>添加模块</p>
        <div>
          {inactiveModules.map((module) => (
            <button
              aria-label={`添加${module.title}`}
              className="studio-add-module"
              key={module.id}
              onClick={() => onRestore(module.id)}
              type="button"
            >
              <span aria-hidden="true">+</span>
              {module.title}
            </button>
          ))}
        </div>
      </div>

      {renamingId ? (
        <div className="studio-rename-popover" role="dialog" aria-label="重命名模块">
          <label>
            <span>模块名称</span>
            <input
              aria-label="模块名称"
              autoFocus
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") saveRename();
                if (event.key === "Escape") setRenamingId(null);
              }}
            />
          </label>
          <div>
            <button onClick={() => setRenamingId(null)} type="button">取消</button>
            <button aria-label="保存模块名称" onClick={saveRename} type="button">保存</button>
          </div>
        </div>
      ) : null}
    </aside>
  );
}
