import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ModuleSidebar } from "@/features/resume-studio/module-sidebar";
import { createInitialResumeStudioState } from "@/features/resume-studio/resume-studio-state";

describe("ModuleSidebar", () => {
  it("selects, renames, deletes, and restores real modules", () => {
    const state = createInitialResumeStudioState();
    const onSelect = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();
    const onRestore = vi.fn();
    const { rerender } = render(
      <ModuleSidebar
        modules={state.modules}
        selectedModuleId="profile"
        onDelete={onDelete}
        onRename={onRename}
        onReorder={vi.fn()}
        onRestore={onRestore}
        onSelect={onSelect}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "选择教育背景" }));
    expect(onSelect).toHaveBeenCalledWith("education");

    fireEvent.click(screen.getByRole("button", { name: "重命名教育背景" }));
    fireEvent.change(screen.getByLabelText("模块名称"), { target: { value: "学习经历" } });
    fireEvent.click(screen.getByRole("button", { name: "保存模块名称" }));
    expect(onRename).toHaveBeenCalledWith("education", "学习经历");

    fireEvent.click(screen.getByRole("button", { name: "删除教育背景" }));
    expect(onDelete).toHaveBeenCalledWith("education");

    rerender(
      <ModuleSidebar
        modules={state.modules.map((item) =>
          item.id === "education" ? { ...item, active: false } : item,
        )}
        selectedModuleId="profile"
        onDelete={onDelete}
        onRename={onRename}
        onReorder={vi.fn()}
        onRestore={onRestore}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "添加教育背景" }));
    expect(onRestore).toHaveBeenCalledWith("education");
  });
});
