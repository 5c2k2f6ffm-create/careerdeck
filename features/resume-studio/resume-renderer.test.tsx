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
});
