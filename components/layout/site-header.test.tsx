import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteHeader } from "@/components/layout/site-header";

describe("SiteHeader", () => {
  it("links students to the main CareerDeck routes", () => {
    render(<SiteHeader />);

    expect(screen.getByRole("link", { name: "CareerDeck 首页" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "模板库" })).toHaveAttribute("href", "/templates");
    expect(screen.getByRole("link", { name: "我的简历" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "邀请码" })).toHaveAttribute("href", "/invite");
    expect(screen.getByRole("link", { name: "反馈" })).toHaveAttribute("href", "/feedback");
    expect(screen.getByRole("link", { name: "新建简历" })).toHaveAttribute(
      "href",
      "/editor/new",
    );
  });
});
