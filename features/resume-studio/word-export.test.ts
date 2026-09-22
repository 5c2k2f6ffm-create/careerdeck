import { describe, expect, it } from "vitest";

import { createInitialResumeStudioState } from "@/features/resume-studio/resume-studio-state";
import { createWordDocument, createWordFileName } from "@/features/resume-studio/word-export";

describe("Word resume export", () => {
  it("creates editable Word HTML from the same visible structured resume data", () => {
    const state = createInitialResumeStudioState();
    state.profile.headline.value = "AI 产品经理";
    state.skills[0] = {
      id: state.skills[0].id,
      name: { value: "英语能力", visible: true },
      supplement: {
        value: "CET-4/6，可独立研读医疗 AI、前沿诊疗技术等英文文献与行业报告",
        visible: true,
      },
    };

    const document = createWordDocument(state);

    expect(document).toContain("xmlns:w=\"urn:schemas-microsoft-com:office:word\"");
    expect(document).toContain('<p class="headline"><strong>AI 产品经理</strong></p>');
    expect(document).toContain("2023.09–2027.06");
    expect(document).toContain("专业排名前 10%，获得校级一等奖学金");
    expect(document).toContain("英语能力：CET-4/6，可独立研读医疗 AI、前沿诊疗技术等英文文献与行业报告");
    expect(document.indexOf("教育背景")).toBeLessThan(document.indexOf("项目经历"));
  });

  it("uses the saved appearance settings in Word CSS", () => {
    const state = createInitialResumeStudioState();
    state.appearance.accentColor = "#0f766e";
    state.appearance.fontFamily = "inter";
    state.appearance.fontScale = "large";
    state.appearance.lineHeight = 1.5;
    state.appearance.pageMargin = 20;
    state.appearance.contentWidth = "fit";
    state.appearance.borderRadius = "pill";
    state.appearance.borderStyle = "none";

    const document = createWordDocument(state);

    expect(document).toContain("margin: 20mm");
    expect(document).toContain("Inter, Arial, sans-serif");
    expect(document).toContain("font-size: 11pt");
    expect(document).toContain("line-height: 1.5");
    expect(document).toContain("#0f766e");
    expect(document).toContain(".skills .skill-item");
    expect(document).toContain("width: auto");
    expect(document).toContain("border-radius: 999pt");
    expect(document).toContain("border: 0 solid");
  });

  it("omits hidden fields and escapes user-entered markup", () => {
    const state = createInitialResumeStudioState();
    state.profile.name.value = "<张同学>";
    state.education[0].gpa.visible = false;

    const document = createWordDocument(state);

    expect(document).toContain("&lt;张同学&gt;");
    expect(document).not.toContain("GPA 3.7 / 4.0");
  });

  it("creates a safe editable doc file name", () => {
    expect(createWordFileName("张同学/求职:简历")).toBe("张同学-求职-简历.doc");
    expect(createWordFileName("   ")).toBe("careerdeck-resume.doc");
  });

  it("uses the same A4 typography and page-break rules as the preview", () => {
    const document = createWordDocument(createInitialResumeStudioState());

    expect(document).toContain("@page { size: 210mm 297mm; margin: 16mm; }");
    expect(document).toContain('font-family: "Microsoft YaHei", Arial, sans-serif');
    expect(document).toContain("font-size: 10.5pt; line-height: 1.3");
    expect(document).toContain("page-break-inside: avoid");
  });

  it("puts academic personal information before user-reordered sections", () => {
    const state = createInitialResumeStudioState("academic");
    state.modules = [
      ...state.modules.filter((module) => module.id !== "profile"),
      state.modules.find((module) => module.id === "profile")!,
    ];

    const document = createWordDocument(state);

    expect(document.indexOf("<header>")).toBeLessThan(document.indexOf("<section>"));
  });
});
