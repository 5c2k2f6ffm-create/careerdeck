import { describe, expect, it } from "vitest";

import { getLiveResumeStudioTemplates } from "@/features/resume-studio/template-catalog";

describe("CareerDeck launch template system", () => {
  it("ships five focused templates including a pharmacy and life-science template", () => {
    const templates = getLiveResumeStudioTemplates();
    const ids = templates.map((template) => template.id);

    expect(templates).toHaveLength(5);
    expect(ids).not.toContain("modern");
    expect(ids).not.toContain("corporate");
    expect(ids).toContain("pharmacy");
    expect(templates.find((template) => template.id === "pharmacy")).toMatchObject({
      category: "campus",
      status: "live",
    });
  });
});
