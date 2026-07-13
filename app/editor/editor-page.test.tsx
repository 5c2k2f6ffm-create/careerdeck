import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { notFound } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import EditorPage from "@/app/editor/[id]/page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

describe("EditorPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows the independent resume studio for a known demonstration resume", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    expect(screen.getByText("Resume Studio")).toBeInTheDocument();
    expect(screen.getByText("预览")).toBeInTheDocument();
    expect(screen.getByText("张同学")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AI 优化" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "JD 匹配" })).toBeInTheDocument();
    expect(screen.getByText(/jd_match/)).toBeInTheDocument();
    expect(screen.getByLabelText("粘贴职位 JD")).toHaveAttribute("data-ai-feature", "jd_match");
    expect(screen.getByRole("button", { name: "等待接入 JD skill" })).toBeDisabled();
    expect(screen.queryByText(/阶段 1/)).not.toBeInTheDocument();
  });

  it("lets students reorder resume modules and mirrors the order in the preview", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    const summaryModule = screen.getByRole("button", { name: "个人简介" });
    const educationModule = screen.getByRole("button", { name: "教育背景" });
    expect(summaryModule).toHaveAttribute("draggable", "true");
    const dragData = new Map<string, string>();
    const dataTransfer = {
      effectAllowed: "move",
      getData: vi.fn((type: string) => dragData.get(type) ?? ""),
      setData: vi.fn((type: string, value: string) => dragData.set(type, value)),
    };

    fireEvent.dragStart(educationModule, { dataTransfer });
    fireEvent.dragOver(summaryModule, { dataTransfer });
    fireEvent.drop(summaryModule, { dataTransfer });

    const editorPanel = screen.getByRole("region", { name: "简历编辑区" });
    const editorHeadings = within(editorPanel)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(editorHeadings.indexOf("教育背景")).toBeLessThan(editorHeadings.indexOf("个人简介"));

    const preview = screen.getByLabelText("简历实时预览");
    const previewHeadings = within(preview)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(previewHeadings.indexOf("教育经历")).toBeLessThan(previewHeadings.indexOf("个人简介"));
  });

  it("supports pointer-based dragging for real mouse interactions", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    const summaryModule = screen.getByRole("button", { name: "个人简介" });
    const educationModule = screen.getByRole("button", { name: "教育背景" });

    fireEvent.pointerDown(educationModule);
    fireEvent.pointerEnter(summaryModule);
    fireEvent.pointerUp(summaryModule);

    const editorPanel = screen.getByRole("region", { name: "简历编辑区" });
    const editorHeadings = within(editorPanel)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(editorHeadings.indexOf("教育背景")).toBeLessThan(editorHeadings.indexOf("个人简介"));
  });

  it("supports mouse-based dragging from the rendered page", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    const summaryModule = screen.getByRole("button", { name: "个人简介" });
    const educationModule = screen.getByRole("button", { name: "教育背景" });

    fireEvent.mouseDown(educationModule);
    fireEvent.mouseEnter(summaryModule);
    fireEvent.mouseUp(summaryModule);

    const editorPanel = screen.getByRole("region", { name: "简历编辑区" });
    const editorHeadings = within(editorPanel)
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent);
    expect(editorHeadings.indexOf("教育背景")).toBeLessThan(editorHeadings.indexOf("个人简介"));
  });

  it("toggles the photo shape selector from circle to one-inch photo", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    const circleButton = screen.getByRole("button", { name: "圆形" });
    const idPhotoButton = screen.getByRole("button", { name: "1寸照" });
    expect(circleButton).toHaveAttribute("aria-pressed", "true");
    expect(idPhotoButton).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(idPhotoButton);

    expect(circleButton).toHaveAttribute("aria-pressed", "false");
    expect(idPhotoButton).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("照片占位")).toHaveClass("studio-avatar-id-photo");
  });

  it("saves the current resume locally and restores it on the next editor load", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    const { unmount } = render(page);
    fireEvent.change(screen.getByLabelText("姓名"), { target: { value: "李同学" } });
    fireEvent.click(screen.getByRole("button", { name: "本地保存" }));

    expect(screen.getByText("已本地保存")).toBeInTheDocument();
    expect(window.localStorage.getItem("careerdeck.resume-studio.v1")).toContain("李同学");

    unmount();
    const restoredPage = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });
    render(restoredPage);

    await waitFor(() => expect(screen.getByLabelText("姓名")).toHaveValue("李同学"));
    expect(screen.getByText("已加载本地保存")).toBeInTheDocument();
  });

  it("exports the editable resume as JSON without leaving the browser", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });
    const exportedBlobs: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      exportedBlobs.push(blob as Blob);
      return "blob:careerdeck-export";
    });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    render(page);
    fireEvent.change(screen.getByLabelText("姓名"), { target: { value: "王同学" } });
    fireEvent.click(screen.getByRole("button", { name: "导出 JSON" }));

    const exportedBlob = exportedBlobs[0];
    expect(exportedBlob).not.toBeNull();
    if (!exportedBlob) {
      throw new Error("Expected JSON export to create a Blob");
    }
    await expect(exportedBlob.text()).resolves.toContain("王同学");
    expect(screen.getByText("JSON 已导出")).toBeInTheDocument();
  });

  it("imports a CareerDeck JSON file and updates the editor and preview", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });
    const importedSnapshot = {
      version: 1,
      savedAt: "2026-07-12T10:00:00.000Z",
      selectedTemplateId: "professional",
      photoShape: "id-photo",
      sectionOrder: ["profile", "education", "summary", "experience", "projects", "skills"],
      draft: {
        id: "imported",
        templateId: "professional",
        name: "陈同学",
        headline: "数据分析实习生",
        contact: "chen@example.com",
        summary: "导入后的个人简介。",
        education: "导入大学 · 数据科学 · 2024-2028",
        experiences: [],
        projects: [],
        skills: ["Python", "SQL"],
      },
    };

    render(page);
    const file = new File([JSON.stringify(importedSnapshot)], "resume.json", {
      type: "application/json",
    });
    const input = screen.getByLabelText("导入 CareerDeck JSON");
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(screen.getByLabelText("姓名")).toHaveValue("陈同学"));
    expect(screen.getByText("已导入 JSON")).toBeInTheDocument();
    expect(screen.getByLabelText("照片占位")).toHaveClass("studio-avatar-id-photo");
    expect(screen.getByLabelText("简历实时预览")).toHaveTextContent("导入大学");
  });

  it("sends unknown resume ids to the not-found screen", async () => {
    await expect(
      EditorPage({
        params: Promise.resolve({ id: "missing" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFound).toHaveBeenCalled();
  });
});
