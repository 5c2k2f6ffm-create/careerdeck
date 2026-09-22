import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { resumeThemePresets, ThemeEditor } from "@/features/resume-studio/theme-editor";
import { createInitialResumeStudioState } from "@/features/resume-studio/resume-studio-state";
import { getLiveResumeStudioTemplates } from "@/features/resume-studio/template-catalog";

describe("ThemeEditor", () => {
  it("exposes templates and appearance controls", () => {
    const state = createInitialResumeStudioState();
    const onAppearanceChange = vi.fn();
    const onTemplateChange = vi.fn();

    const liveTemplates = getLiveResumeStudioTemplates();
    const liveTemplateIds = liveTemplates.map((template) => template.id);

    render(<ThemeEditor appearance={state.appearance} onAppearanceChange={onAppearanceChange} onClose={vi.fn()} onTemplateChange={onTemplateChange} selectedTemplateId="classic" templates={liveTemplates} />);

    expect(liveTemplateIds).not.toContain("modern");
    expect(liveTemplateIds).not.toContain("corporate");

    expect(screen.getByRole("heading", { name: "主题编辑" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "医疗" })).toBeInTheDocument();
    expect(screen.getByLabelText("主色")).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "行间距" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "页边距" })).toBeInTheDocument();
    expect(screen.getByLabelText("内容框宽度")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "胶囊" })).toBeInTheDocument();

    expect(resumeThemePresets).toHaveLength(8);
    fireEvent.click(screen.getByRole("button", { name: "应用医疗青绿主题" }));
    expect(onAppearanceChange).toHaveBeenCalledWith(expect.objectContaining({ accentColor: "#0f766e" }));
  });
});
