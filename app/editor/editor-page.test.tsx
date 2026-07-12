import { fireEvent, render, screen, within } from "@testing-library/react";
import { notFound } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import EditorPage from "@/app/editor/[id]/page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

describe("EditorPage", () => {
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

  it("sends unknown resume ids to the not-found screen", async () => {
    await expect(
      EditorPage({
        params: Promise.resolve({ id: "missing" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFound).toHaveBeenCalled();
  });
});
