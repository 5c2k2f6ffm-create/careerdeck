import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "@/app/page";
import { featuredResumeTemplates } from "@/data/resume-templates";

describe("HomePage", () => {
  it("presents CareerDeck as a free student resume tool", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        name: "免费完成简历，从模板开始",
        level: 1,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "浏览模板" })).toHaveAttribute(
      "href",
      "/templates",
    );
    expect(screen.getByRole("link", { name: "进入工作台" })).toHaveAttribute(
      "href",
      "/dashboard",
    );

    const heroImage = screen.getByRole("img", {
      name: "CareerDeck 简历工作区预览",
    });
    expect(heroImage).toHaveAttribute("width", "3840");
    expect(heroImage).toHaveAttribute("height", "2160");
    expect(heroImage).toHaveAttribute(
      "sizes",
      "(max-width: 900px) calc(100vw - 40px), 48vw",
    );

    for (const template of featuredResumeTemplates) {
      expect(
        screen.getByRole("link", {
          name: `使用${template.name}模板`,
        }),
      ).toBeInTheDocument();
    }

    expect(screen.getByText("所有简历模板永久免费")).toBeInTheDocument();
    expect(screen.getByText("简历编辑、本地保存与导出永久免费")).toBeInTheDocument();
    expect(
      screen.getByText("AI 通过邀请码开放，次数用完只提示联系管理员"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("默认不保存所有用户生成的简历资料"),
    ).toBeInTheDocument();
  });
});
