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
    state.appearance.borderStyle = "none";

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("professional")} />);

    expect(screen.getByLabelText("简历实时预览")).toHaveStyle({
      "--resume-accent": "#0f766e",
      "--resume-page-margin": "20mm",
      "--resume-line-height": "1.5",
      "--resume-chip-width": "max-content",
      "--resume-radius": "999px",
      "--resume-paper-border": "0",
      "--resume-section-rule": "0",
      "--resume-chip-border": "0",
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

  /* Retired two-column layout coverage was replaced by template catalog migration tests.
  it("retired two-column layout", () => {
    const state = createInitialResumeStudioState("two-column");
    const certificatesModule = state.modules.find((module) => module.id === "certificates");
    if (certificatesModule) certificatesModule.active = true;
    state.extraSections.certificates[0] = {
      id: state.extraSections.certificates[0].id,
      title: { value: "数据分析证书", visible: true },
      subtitle: { value: "职业认证", visible: true },
      date: { value: "2025-06", visible: true },
      detail: { value: "通过课程与项目考核", visible: true },
    };

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("two-column")} />);

    const preview = screen.getByLabelText("简历实时预览");
    const sidebar = preview.querySelector(".studio-resume-two-column-sidebar");
    const main = preview.querySelector(".studio-resume-two-column-main");

    expect(preview).toHaveClass("studio-resume-template-two-column");
    expect(sidebar).toHaveTextContent("英语能力");
    expect(sidebar).toHaveTextContent("数据分析证书");
    expect(sidebar).not.toHaveTextContent("校园职业发展协会");
    expect(main).toHaveTextContent("校园职业发展协会");
    expect(main).toHaveTextContent("校招岗位信息整理项目");
  });

  */
  it("uses the adapted academic type system for research-oriented resumes", () => {
    const state = createInitialResumeStudioState("academic");
    const profileIndex = state.modules.findIndex((module) => module.id === "profile");
    const [profileModule] = state.modules.splice(profileIndex, 1);
    state.modules.push(profileModule);

    render(<ResumeRenderer state={state} template={getResumeStudioTemplate("academic")} />);

    const preview = screen.getByLabelText("简历实时预览");
    expect(preview).toHaveClass("studio-resume-template-academic");
    expect(preview.firstElementChild?.tagName).toBe("HEADER");
    expect(preview.querySelector("header")).toHaveTextContent(state.profile.name.value);
    expect(preview).toHaveStyle({
      "--resume-font-family": 'Georgia, "Times New Roman", "Noto Serif CJK SC", serif',
    });
  });
});
