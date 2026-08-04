import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { notFound } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import EditorPage from "@/app/editor/[id]/page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => { throw new Error("NEXT_NOT_FOUND"); }),
}));

async function renderEditor(id = "campus-internship") {
  const page = await EditorPage({ params: Promise.resolve({ id }) });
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
    expect(screen.getByLabelText("简历实时预览")).toHaveTextContent("吴同学");
    expect(screen.getByLabelText("简历实时预览")).toHaveTextContent("AI 医疗大模型产品方向");
    expect(screen.getByRole("button", { name: "AI 润色个人信息" })).toBeInTheDocument();
  });

  it("opens a new resume as a blank draft", async () => {
    await renderEditor("new");
    expect(screen.getByRole("textbox", { name: "姓名" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "职位" })).toHaveValue("");
    expect(screen.getByLabelText("简历实时预览")).not.toHaveTextContent("张同学");
    expect(screen.getByLabelText("简历实时预览")).not.toHaveTextContent("吴同学");
  });

  it("selects modules and adds real repeated entries", async () => {
    await renderEditor("new");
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
    const source = screen.getByRole("button", { name: "拖动项目经历" });
    const target = screen.getByRole("button", { name: "拖动教育背景" }).closest(".studio-module-row");
    const dataTransfer = { effectAllowed: "move", setData: vi.fn(), getData: vi.fn() };
    fireEvent.dragStart(source, { dataTransfer });
    fireEvent.dragOver(target as Element, { dataTransfer });
    fireEvent.drop(target as Element, { dataTransfer });
    const preview = screen.getByLabelText("简历实时预览");
    const headings = within(preview).getAllByRole("heading", { level: 3 }).map((item) => item.textContent);
    expect(headings.indexOf("项目经历")).toBeLessThan(headings.indexOf("教育背景"));
  });

  it("switches the photo shape selector", async () => {
    await renderEditor();
    const circle = screen.getByRole("button", { name: "圆形" });
    const idPhoto = screen.getByRole("button", { name: "1寸照" });
    expect(circle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(idPhoto);
    expect(idPhoto).toHaveAttribute("aria-pressed", "true");
  });

  it("saves and restores a local resume from My Resumes", async () => {
    const first = await renderEditor("new");
    fireEvent.change(screen.getByRole("textbox", { name: "姓名" }), { target: { value: "李同学" } });
    fireEvent.click(screen.getByRole("button", { name: "本地保存" }));
    expect(window.localStorage.getItem("careerdeck.resume-studio.v1")).toContain("李同学");
    const library = JSON.parse(window.localStorage.getItem("careerdeck.resume-studio.library.v1") ?? "[]") as Array<{ id: string }>;
    expect(library[0]?.id).toMatch(/^local-/);
    first.unmount();

    await renderEditor(library[0].id);
    await waitFor(() => expect(screen.getByRole("textbox", { name: "姓名" })).toHaveValue("李同学"));
    expect(screen.getByText("已加载我的简历")).toBeInTheDocument();
  });

  it("offers PDF and Word export as direct toolbar buttons", async () => {
    const blobs: Blob[] = [];
    const downloads: string[] = [];
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => { blobs.push(blob as Blob); return "blob:resume"; });
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { downloads.push(this.download); });
    await renderEditor();

    fireEvent.click(screen.getByRole("button", { name: "PDF 导出" }));
    expect(print).toHaveBeenCalledOnce();
    expect(screen.getByText("PDF 打印窗口已打开")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Word 导出" }));

    expect(screen.getByRole("dialog", { name: "确认生成 Word 文件？" })).toBeInTheDocument();
    expect(screen.getByText(/可能与网页预览画面存在排版差异/)).toBeInTheDocument();
    expect(blobs).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "确认生成 Word" }));

    expect(blobs[0].type).toBe("application/msword;charset=utf-8");
    await expect(blobs[0].text()).resolves.toContain("吴同学");
    expect(downloads).toEqual(["吴同学.doc"]);
    expect(screen.queryByRole("button", { name: "导出" })).not.toBeInTheDocument();
    expect(screen.queryByText("照片已更新")).not.toBeInTheDocument();
  });

  it("sends unknown resume ids to the not-found screen", async () => {
    await expect(EditorPage({ params: Promise.resolve({ id: "missing" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });
});
