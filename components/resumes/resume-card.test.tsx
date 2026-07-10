import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResumeCard } from "@/components/resumes/resume-card";

const resumes = [
  {
    id: "campus-internship",
    title: "校招实习简历",
    updatedLabel: "演示内容 · 专业标准模板",
    theme: "light" as const,
  },
  {
    id: "product-portfolio",
    title: "产品项目简历",
    updatedLabel: "演示内容 · 清爽留白模板",
    theme: "graphite" as const,
  },
];

describe("ResumeCard", () => {
  it("gives each resume link a unique accessible name", () => {
    render(
      <>
        {resumes.map((resume) => (
          <ResumeCard key={resume.id} resume={resume} />
        ))}
      </>,
    );

    expect(
      screen.getByRole("link", { name: "查看校招实习简历结构" }),
    ).toHaveAttribute("href", "/editor/campus-internship");
    expect(
      screen.getByRole("link", { name: "查看产品项目简历结构" }),
    ).toHaveAttribute("href", "/editor/product-portfolio");
  });
});
