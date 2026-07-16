import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ResumeStudio } from "@/features/resume-studio/resume-studio";
import { getLiveResumeStudioTemplates, getResumeStudioTemplate } from "@/features/resume-studio/template-catalog";

describe("ResumeStudio structured editor", () => {
  beforeEach(() => window.localStorage.clear());

  it("adds a real education form and maps each field to preview", () => {
    render(
      <ResumeStudio
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("professional")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "选择教育背景" }));
    fireEvent.click(screen.getByRole("button", { name: "添加教育经历" }));

    expect(screen.getAllByText(/教育经历条目/)).toHaveLength(2);
    fireEvent.change(screen.getAllByRole("textbox", { name: "专业" })[1], { target: { value: "药物分析" } });
    fireEvent.change(screen.getAllByRole("textbox", { name: "GPA" })[1], { target: { value: "3.2 / 4.0" } });
    fireEvent.change(screen.getAllByLabelText("开始时间", { selector: "input" })[1], { target: { value: "2023-02" } });
    fireEvent.change(screen.getAllByLabelText("结束时间", { selector: "input" })[1], { target: { value: "2027-07" } });

    const preview = screen.getByLabelText("简历实时预览");
    expect(preview).toHaveTextContent("药物分析");
    expect(preview).toHaveTextContent("GPA 3.2 / 4.0");
    expect(preview).toHaveTextContent("2023.02–2027.07");
    expect(preview).not.toHaveTextContent("未填写");
  });

  it("hides a fixed field from preview without clearing its input", () => {
    render(
      <ResumeStudio
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("professional")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "选择教育背景" }));

    const gpaInput = screen.getAllByRole("textbox", { name: "GPA" })[0];
    expect(gpaInput).toHaveValue("3.7 / 4.0");
    fireEvent.click(screen.getAllByRole("button", { name: "在预览中隐藏GPA" })[0]);

    expect(gpaInput).toHaveValue("3.7 / 4.0");
    expect(within(screen.getByLabelText("简历实时预览")).queryByText(/GPA/)).not.toBeInTheDocument();
  });
});
