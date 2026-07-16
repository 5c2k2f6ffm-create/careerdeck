import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { notFound } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import EditorPage from "@/app/editor/[id]/page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => { throw new Error("NEXT_NOT_FOUND"); }),
}));

async function renderEditor() {
  const page = await EditorPage({ params: Promise.resolve({ id: "campus-internship" }) });
  return render(page);
}

describe("EditorPage", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows the structured three-column resume studio", async () => {
    await renderEditor();
    expect(screen.getByText("Resume Studio")).toBeInTheDocument();
    expect(screen.getByLabelText("简历模块")).toBeInTheDocument();
    expect(screen.getByRole("main", { name: "简历编辑区" })).toBeInTheDocument();
    expect(screen.getByLabelText("简历实时预览")).toHaveTextContent("张同学");
    expect(screen.getByRole("button", { name: "AI 润色个人信息" })).toBeInTheDocument();
  });

  it("selects modules and adds real repeated entries", async () => {
    await renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "选择项目经历" }));
    fireEvent.click(screen.getByRole("button", { name: "添加项目经历" }));
    expect(screen.getAllByText(/项目经历条目/)).toHaveLength(2);
  });

  it("renames, deletes, and restores a module with its title", async () => {
    await renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "重命名教育背景" }));
    fireEvent.change(screen.getByLabelText("模块名称"), { target: { value: "学习经历" } });
    fireEvent.click(screen.getByRole("button", { name: "保存模块名称" }));
    expect(screen.getByRole("button", { name: "选择学习经历" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "删除学习经历" }));
    expect(screen.queryByRole("button", { name: "选择学习经历" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "添加学习经历" }));
    expect(screen.getByRole("button", { name: "选择学习经历" })).toBeInTheDocument();
  });

  it("reorders modules by dragging the dedicated handle", async () => {
    await renderEditor();
    const source = screen.getByRole("button", { name: "拖动教育背景" });
    const target = screen.getByRole("button", { name: "拖动个人简介" }).closest(".studio-module-row");
    const dataTransfer = { effectAllowed: "move", setData: vi.fn(), getData: vi.fn() };
    fireEvent.dragStart(source, { dataTransfer });
    fireEvent.dragOver(target as Element, { dataTransfer });
    fireEvent.drop(target as Element, { dataTransfer });
    const preview = screen.getByLabelText("简历实时预览");
    const headings = within(preview).getAllByRole("heading", { level: 3 }).map((item) => item.textContent);
    expect(headings.indexOf("教育背景")).toBeLessThan(headings.indexOf("个人简介"));
  });

  it("switches the photo shape selector", async () => {
    await renderEditor();
    const circle = screen.getByRole("button", { name: "圆形" });
    const idPhoto = screen.getByRole("button", { name: "1寸照" });
    expect(circle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(idPhoto);
    expect(idPhoto).toHaveAttribute("aria-pressed", "true");
  });

  it("saves and restores structured local state", async () => {
    const first = await renderEditor();
    fireEvent.change(screen.getByRole("textbox", { name: "姓名" }), { target: { value: "李同学" } });
    fireEvent.click(screen.getByRole("button", { name: "本地保存" }));
    expect(window.localStorage.getItem("careerdeck.resume-studio.v1")).toContain("李同学");
    first.unmount();

    await renderEditor();
    await waitFor(() => expect(screen.getByRole("textbox", { name: "姓名" })).toHaveValue("李同学"));
    expect(screen.getByText("已加载本地保存")).toBeInTheDocument();
  });

  it("exports structured JSON in the browser", async () => {
    const blobs: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => { blobs.push(blob as Blob); return "blob:resume"; });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
    await renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "导出 JSON" }));
    await expect(blobs[0].text()).resolves.toContain('"version": 2');
  });

  it("imports and migrates a version 1 JSON file", async () => {
    await renderEditor();
    const file = new File([JSON.stringify({
      version: 1,
      savedAt: "2026-07-12T10:00:00.000Z",
      selectedTemplateId: "professional",
      photoShape: "id-photo",
      sectionOrder: ["profile", "education", "summary", "experience", "projects", "skills"],
      draft: {
        id: "imported", templateId: "professional", name: "陈同学", headline: "数据分析实习生",
        contact: "chen@example.com · 138-0000-0000 · 成都", summary: "导入后的简介",
        education: "珠海科技学院 · 药物分析 · 本科", experiences: [], projects: [], skills: ["Python"],
      },
    })], "resume.json", { type: "application/json" });
    fireEvent.change(screen.getByLabelText("导入 CareerDeck JSON"), { target: { files: [file] } });
    await waitFor(() => expect(screen.getByRole("textbox", { name: "姓名" })).toHaveValue("陈同学"));
    expect(screen.getByLabelText("简历实时预览")).toHaveTextContent("药物分析");
  });

  it("sends unknown resume ids to the not-found screen", async () => {
    await expect(EditorPage({ params: Promise.resolve({ id: "missing" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });
});
