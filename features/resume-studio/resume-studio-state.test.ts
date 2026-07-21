import { describe, expect, it } from "vitest";

import {
  appendEntry,
  createInitialResumeStudioState,
  deleteModule,
  removeEntry,
  renameModule,
  reorderModule,
  restoreModule,
  setEntryFieldValue,
  setEntryFieldVisibility,
  setAppearance,
} from "@/features/resume-studio/resume-studio-state";

describe("resume studio structured state", () => {
  it("hides a populated GPA without deleting its value", () => {
    const state = createInitialResumeStudioState("professional");
    const entryId = state.education[0].id;
    const next = setEntryFieldVisibility(state, "education", entryId, "gpa", false);

    expect(next.education[0].gpa.value).toBe("3.7 / 4.0");
    expect(next.education[0].gpa.visible).toBe(false);
  });

  it("moves deleted modules to addable modules and restores their content", () => {
    const state = renameModule(
      createInitialResumeStudioState("professional"),
      "education",
      "学习经历",
    );
    const deleted = deleteModule(state, "education");
    const restored = restoreModule(deleted, "education");

    expect(deleted.modules.find((item) => item.id === "education")?.active).toBe(false);
    expect(restored.modules.find((item) => item.id === "education")).toMatchObject({
      active: true,
      title: "学习经历",
    });
    expect(restored.education[0].school.value).toBe("西南交通大学");
  });

  it("reorders modules without changing their data", () => {
    const state = createInitialResumeStudioState("professional");
    const next = reorderModule(state, "education", "summary");

    expect(next.modules.map((item) => item.id).slice(0, 3)).toEqual([
      "profile",
      "education",
      "summary",
    ]);
    expect(next.education[0].major.value).toBe("计算机科学与技术");
  });

  it("appends, edits, and removes a complete education entry", () => {
    const state = createInitialResumeStudioState("professional");
    const appended = appendEntry(state, "education");
    const newEntry = appended.education[1];
    const edited = setEntryFieldValue(
      appended,
      "education",
      newEntry.id,
      "major",
      "药物分析",
    );
    const removed = removeEntry(edited, "education", newEntry.id);

    expect(appended.education).toHaveLength(2);
    expect(edited.education[1].major.value).toBe("药物分析");
    expect(removed.education).toHaveLength(1);
  });

  it("updates appearance settings without changing resume content", () => {
    const state = createInitialResumeStudioState();
    const next = setAppearance(state, { accentColor: "#0f766e", lineHeight: 1.5, pageMargin: 20 });

    expect(next.appearance).toMatchObject({ accentColor: "#0f766e", lineHeight: 1.5, pageMargin: 20 });
    expect(next.profile.name.value).toBe(state.profile.name.value);
  });

});
