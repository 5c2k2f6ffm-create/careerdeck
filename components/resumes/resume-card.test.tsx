import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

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
      screen.getByRole("link", { name: "编辑校招实习简历" }),
    ).toHaveAttribute("href", "/editor/campus-internship");
    expect(
      screen.getByRole("link", { name: "编辑产品项目简历" }),
    ).toHaveAttribute("href", "/editor/product-portfolio");
  });

  it("shows an optional delete action for saved local resumes", () => {
    const onDelete = vi.fn();
    render(<ResumeCard onDelete={onDelete} resume={resumes[0]} />);

    fireEvent.click(screen.getByRole("button", { name: "删除校招实习简历" }));
    expect(onDelete).toHaveBeenCalledOnce();
  });
});
