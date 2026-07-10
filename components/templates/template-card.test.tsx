import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TemplateCard } from "@/components/templates/template-card";
import type { ResumeTemplate } from "@/lib/template-schema";

const liveTemplate: ResumeTemplate = {
  id: "professional",
  name: "专业标准",
  sourceFamily: "Professional",
  category: "core",
  description: "适合实习、校招和管培生。",
  preview: "professional",
  featured: true,
  featuredRank: 1,
  status: "live",
};

const plannedTemplate: ResumeTemplate = {
  ...liveTemplate,
  id: "planned",
  name: "规划模板",
  featured: false,
  featuredRank: null,
  status: "planned",
};

describe("TemplateCard", () => {
  it("links live templates to a new editor route", () => {
    render(<TemplateCard template={liveTemplate} />);
    expect(screen.getByRole("link", { name: "使用专业标准模板" })).toHaveAttribute(
      "href",
      "/editor/new?template=professional",
    );
  });

  it("labels planned templates without a creation link", () => {
    render(<TemplateCard template={plannedTemplate} />);
    expect(screen.getByText("规划中")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
