import { describe, expect, it } from "vitest";

import { createInitialResumeStudioState } from "@/features/resume-studio/resume-studio-state";
import {
  createResumeStudioSnapshot,
  parseResumeStudioSnapshot,
  serializeResumeStudioSnapshot,
} from "@/features/resume-studio/resume-studio-storage";

describe("resume studio version 2 storage", () => {
  it("round trips structured state including field visibility", () => {
    const state = createInitialResumeStudioState();
    state.education[0].gpa.visible = false;
    const parsed = parseResumeStudioSnapshot(
      serializeResumeStudioSnapshot(createResumeStudioSnapshot(state)),
    );

    expect(parsed?.version).toBe(2);
    expect(parsed?.state.education[0].gpa).toEqual({ value: "3.7 / 4.0", visible: false });
  });

  it("migrates a version 1 snapshot without discarding legacy education", () => {
    const parsed = parseResumeStudioSnapshot(JSON.stringify({
      version: 1,
      savedAt: "2026-07-12T10:00:00.000Z",
      selectedTemplateId: "professional",
      photoShape: "id-photo",
      sectionOrder: ["profile", "education", "summary", "experience", "projects", "skills"],
      draft: {
        id: "legacy",
        templateId: "professional",
        name: "陈同学",
        headline: "数据分析实习生",
        contact: "chen@example.com · 138-0000-0000 · 成都",
        summary: "旧版个人简介",
        education: "珠海科技学院 · 药物分析 · 本科 · 2023-2027",
        experiences: [],
        projects: [],
        skills: ["Excel"],
      },
    }));

    expect(parsed?.version).toBe(2);
    expect(parsed?.state.selectedTemplateId).toBe("classic");
    expect(parsed?.state.profile.name.value).toBe("陈同学");
    expect(parsed?.state.education[0].school.value).toContain("珠海科技学院");
    expect(parsed?.state.modules.map((item) => item.id).slice(0, 3)).toEqual([
      "profile", "education", "summary",
    ]);
    expect(parsed?.state.modules.find((item) => item.id === "certificates")).toMatchObject({
      active: false,
      title: "资格证书",
    });
    expect(parsed?.state.skills[0]).toMatchObject({
      name: { value: "Excel", visible: true },
      supplement: { value: "", visible: true },
    });
  });

  it("migrates version 2 skill level into the new supplement field", () => {
    const state = createInitialResumeStudioState() as unknown as Record<string, unknown>;
    state.skills = [{
      id: "old-skill",
      name: { value: "英语能力", visible: true },
      level: { value: "CET-6", visible: true },
      date: { value: "2025-06", visible: true },
    }];

    const parsed = parseResumeStudioSnapshot(JSON.stringify({
      version: 2,
      savedAt: "2026-07-12T10:00:00.000Z",
      state,
    }));

    expect(parsed?.state.skills).toEqual([{
      id: "old-skill",
      name: { value: "英语能力", visible: true },
      supplement: { value: "CET-6", visible: true },
    }]);
  });

  it("migrates a retired two-column selection to classic", () => {
    const state = createInitialResumeStudioState("two-column");
    const parsed = parseResumeStudioSnapshot(JSON.stringify({
      version: 2,
      savedAt: "2026-08-10T10:00:00.000Z",
      state,
    }));

    expect(parsed?.state.selectedTemplateId).toBe("classic");
  });
});
