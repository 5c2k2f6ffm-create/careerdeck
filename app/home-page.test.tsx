import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";
import { featuredResumeTemplates } from "@/data/resume-templates";

describe("HomePage", () => {
  it("presents CareerDeck as a free student resume tool", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        name: "让你的经历，清晰地被看见。",
        level: 1,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "浏览模板" })).toHaveAttribute(
      "href",
      "/templates",
    );
    expect(screen.getByRole("link", { name: "开始制作简历" })).toHaveAttribute(
      "href",
      "/editor/new",
    );

    const heroPreview = screen.getByRole("img", {
      name: "CareerDeck 三栏简历编辑和实时预览界面示意图",
    });
    expect(heroPreview).toBeInTheDocument();

    for (const template of featuredResumeTemplates) {
      expect(
        screen.getByRole("link", {
          name: `使用${template.name}模板`,
        }),
      ).toBeInTheDocument();
    }

    expect(screen.getByRole("heading", { name: "先完成简历，需要时再使用 AI。" })).toBeInTheDocument();
    expect(screen.getByText("模板、结构化编辑与实时预览")).toBeInTheDocument();
    expect(screen.getByText("自动保存，随时继续编辑")).toBeInTheDocument();
    expect(screen.getByText("导出 PDF 或 Word 文件")).toBeInTheDocument();
    expect(screen.getByText("简历草稿默认保存在当前浏览器。")).toBeInTheDocument();
    expect(screen.queryByText(/云端保存/)).not.toBeInTheDocument();
  });
});
