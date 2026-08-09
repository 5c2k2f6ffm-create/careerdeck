import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ResumeStudio } from "@/features/resume-studio/resume-studio";
import { createBlankResumeStudioState } from "@/features/resume-studio/resume-studio-state";
import { getLiveResumeStudioTemplates, getResumeStudioTemplate } from "@/features/resume-studio/template-catalog";

describe("ResumeStudio structured editor", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps the original addable modules and restores them with the leading plus", () => {
    render(
      <ResumeStudio
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("professional")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );

    expect(screen.getByRole("button", { name: "添加资格证书" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "添加语言能力" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "添加作品链接" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "添加自定义模块" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "添加资格证书" }));
    expect(screen.getByRole("button", { name: "选择资格证书" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "资格证书" })).toBeInTheDocument();
  });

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

  it("uses supplement fields for skills and uses supplement wording everywhere", () => {
    render(
      <ResumeStudio
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("professional")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "选择技能证书" }));
    expect(screen.getByRole("textbox", { name: "技能或证书名称" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "补充" })).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "熟练程度或等级" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("获得时间")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "选择教育背景" }));
    expect(screen.getByText("补充")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "添加补充" })).toBeInTheDocument();
    expect(screen.queryByText("亮点")).not.toBeInTheDocument();
  });

  it("opens the theme editor from the upper-right toolbar", () => {
    render(
      <ResumeStudio
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("professional")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "主题" }));
    expect(screen.getByRole("complementary", { name: "主题编辑" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "应用药学主题" }));
    expect(screen.getByLabelText("主题编辑")).toBeInTheDocument();
  });

  it("auto-adjusts preview density to make one-page fit executable", () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("studio-resume-paper") ? 794 : 900;
    });
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (this: HTMLElement) {
      return this.classList.contains("studio-paper-stage") ? 900 : 794;
    });
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(function (this: HTMLElement) {
      if (!this.classList.contains("studio-resume-paper")) return 1123;
      const density = this.getAttribute("data-density");
      return density === "standard" ? 1180 : 1120;
    });

    render(
      <ResumeStudio
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("academic")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("已自动压缩预览密度");
    expect(screen.getByLabelText("简历实时预览")).toHaveAttribute("data-density", "compact");
  });

  it("imports pasted resume text through an AI-reviewed draft before writing to the preview", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      result: JSON.stringify({
        profile: { name: "李同学", headline: "AI 医疗产品方向", email: "li@example.com" },
        education: [{ school: "四川大学", major: "药学", degree: "硕士", startMonth: "2023.09", endMonth: "2026.06" }],
        projects: [{
          name: "药品数据清洗项目",
          description: "围绕药品说明书字段整理搭建数据清洗项目。",
          highlights: ["整理药品说明书字段", "完成字段标准化"],
        }],
        skills: [{ name: "Python", supplement: "pandas 数据清洗" }],
      }),
    }), { status: 200, headers: { "Content-Type": "application/json" } })));

    render(
      <ResumeStudio
        initialState={createBlankResumeStudioState("professional")}
        resumeTitle="测试简历"
        template={getResumeStudioTemplate("professional")}
        templates={getLiveResumeStudioTemplates()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "AI 导入" }));
    fireEvent.change(screen.getByRole("textbox", { name: "粘贴要导入的简历文本" }), {
      target: { value: "李同学 四川大学 药学硕士 项目：药品数据清洗项目 技能：Python" },
    });
    fireEvent.click(screen.getByRole("button", { name: "AI 识别" }));

    expect(await screen.findByText("项目经历 1 条")).toBeInTheDocument();
    expect(screen.getByText("识别完成。请先确认板块，再导入到当前简历。")).toBeInTheDocument();
    expect(screen.getByText("分段归位预览")).toBeInTheDocument();
    expect(screen.getByText("项目介绍：")).toBeInTheDocument();
    expect(screen.getByText("围绕药品说明书字段整理搭建数据清洗项目。")).toBeInTheDocument();
    expect(screen.getByText("补充要点")).toBeInTheDocument();
    expect(screen.getByText("完成字段标准化")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "确认导入" }));

    const preview = screen.getByLabelText("简历实时预览");
    expect(within(preview).getByText("李同学")).toBeInTheDocument();
    expect(preview).toHaveTextContent("四川大学 · 药学 · 硕士");
    expect(preview).toHaveTextContent("2023.09–2026.06");
    expect(preview).toHaveTextContent("药品数据清洗项目");
    expect(preview).toHaveTextContent("围绕药品说明书字段整理搭建数据清洗项目。");
    expect(preview).toHaveTextContent("完成字段标准化");
    expect(preview).toHaveTextContent("Python：pandas 数据清洗");
  });
});
