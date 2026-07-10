import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TemplateFilter } from "@/components/templates/template-filter";
import type { ResumeTemplate } from "@/lib/template-schema";

const templates: ResumeTemplate[] = [
  {
    id: "core-template",
    name: "通用模板",
    sourceFamily: "Core",
    category: "core",
    description: "通用",
    preview: "paper",
    featured: true,
    featuredRank: 1,
    status: "live",
  },
  {
    id: "tech-template",
    name: "技术模板",
    sourceFamily: "Tech",
    category: "tech",
    description: "技术",
    preview: "graphite",
    featured: false,
    featuredRank: null,
    status: "planned",
  },
];

describe("TemplateFilter", () => {
  it("shows only the selected template category", () => {
    render(<TemplateFilter templates={templates} />);

    fireEvent.click(screen.getByRole("button", { name: "技术 / 产品" }));

    expect(screen.getByText("技术模板")).toBeInTheDocument();
    expect(screen.queryByText("通用模板")).not.toBeInTheDocument();
  });
});
