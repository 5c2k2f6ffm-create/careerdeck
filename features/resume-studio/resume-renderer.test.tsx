import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ResumeRenderer } from "@/features/resume-studio/resume-renderer";
import {
  createInitialResumeStudioState,
  setEntryFieldValue,
  setEntryFieldVisibility,
} from "@/features/resume-studio/resume-studio-state";
import { getResumeStudioTemplate } from "@/features/resume-studio/template-catalog";

describe("ResumeRenderer structured preview", () => {
  it("maps every populated visible profile field to the preview", () => {
    const state = createInitialResumeStudioState();
    state.profile.gender.value = "男";
    state.profile.politicalStatus.value = "共青团员";
    state.profile.wechat.value = "zhang-career";
    state.profile.website.value = "https://example.com";

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("professional")} />);

    const preview = screen.getByLabelText("简历实时预览");
    expect(preview).toHaveTextContent("22岁");
    expect(preview).toHaveTextContent("男");
    expect(preview).toHaveTextContent("共青团员");
    expect(preview).toHaveTextContent("汉族");
    expect(preview).toHaveTextContent("四川成都");
    expect(preview).toHaveTextContent("应届生");
    expect(preview).toHaveTextContent("本科");
    expect(preview).toHaveTextContent("zhang-career");
    expect(preview).toHaveTextContent("https://example.com");
  });

  it("renders every populated visible education field and no empty placeholders", () => {
    let state = createInitialResumeStudioState();
    const entryId = state.education[0].id;
    state = setEntryFieldValue(state, "education", entryId, "school", "珠海科技学院");
    state = setEntryFieldValue(state, "education", entryId, "major", "药物分析");
    state = setEntryFieldValue(state, "education", entryId, "gpa", "3.2 / 4.0");
    state = setEntryFieldValue(state, "education", entryId, "startMonth", "2023-02");
    state = setEntryFieldValue(state, "education", entryId, "endMonth", "2027-07");

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("professional")} />);

    expect(screen.getByText(/珠海科技学院/)).toBeInTheDocument();
    expect(screen.getByText(/药物分析/)).toBeInTheDocument();
    expect(screen.getByText("GPA 3.2 / 4.0")).toBeInTheDocument();
    expect(screen.getByText("2023.02–2027.07")).toBeInTheDocument();
    expect(screen.queryByText(/未填写/)).not.toBeInTheDocument();
  });

  it("omits a hidden GPA while retaining its value and other education fields", () => {
    const initial = createInitialResumeStudioState();
    const entryId = initial.education[0].id;
    const state = setEntryFieldVisibility(initial, "education", entryId, "gpa", false);

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("professional")} />);

    expect(screen.queryByText(/GPA/)).not.toBeInTheDocument();
    expect(screen.getByText(/计算机科学与技术/)).toBeInTheDocument();
    expect(state.education[0].gpa.value).toBe("3.7 / 4.0");
  });

  it("emphasizes the target role and renders a skill with its supplement", () => {
    const state = createInitialResumeStudioState();
    state.profile.headline.value = "AI 产品经理";
    state.skills[0] = {
      id: state.skills[0].id,
      name: { value: "英语能力", visible: true },
      supplement: { value: "CET-4/6，可独立研读英文文献与行业报告", visible: true },
    };

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("professional")} />);

    expect(screen.getByText("AI 产品经理")).toHaveClass("studio-resume-headline");
    expect(screen.getByText("英语能力：CET-4/6，可独立研读英文文献与行业报告")).toBeInTheDocument();
  });

  it("applies saved appearance settings to the live preview", () => {
    const state = createInitialResumeStudioState();
    state.appearance.accentColor = "#0f766e";
    state.appearance.pageMargin = 20;
    state.appearance.lineHeight = 1.5;
    state.appearance.contentWidth = "fit";
    state.appearance.borderRadius = "pill";

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("professional")} />);

    expect(screen.getByLabelText("简历实时预览")).toHaveStyle({
      "--resume-accent": "#0f766e",
      "--resume-page-margin": "20mm",
      "--resume-line-height": "1.5",
      "--resume-chip-width": "max-content",
      "--resume-radius": "999px",
    });
  });

  it("caps typography and spacing when preview density is compressed", () => {
    const state = createInitialResumeStudioState();
    state.appearance.fontScale = "large";
    state.appearance.pageMargin = 24;
    state.appearance.lineHeight = 1.7;
    state.appearance.sectionGap = 20;

    render(<ResumeRenderer density="minimum" state={state} template={getResumeStudioTemplate("academic")} />);

    const preview = screen.getByLabelText("简历实时预览");
    expect(preview).toHaveAttribute("data-density", "minimum");
    expect(preview).toHaveStyle({
      "--resume-font-size": "9pt",
      "--resume-page-margin": "10mm",
      "--resume-line-height": "1.15",
      "--resume-section-gap": "4pt",
    });
  });
});
