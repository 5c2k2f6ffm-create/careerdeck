import { describe, expect, it } from "vitest";

import { getLiveResumeStudioTemplates, getResumeStudioTemplate } from "@/features/resume-studio/template-catalog";

describe("CareerDeck launch template system", () => {
  it("ships four focused templates including the renamed medical template", () => {
    const templates = getLiveResumeStudioTemplates();
    const ids = templates.map((template) => template.id);

    expect(templates).toHaveLength(4);
    expect(ids).not.toContain("modern");
    expect(ids).not.toContain("corporate");
    expect(ids).toEqual(["classic", "clean", "academic", "pharmacy"]);
    expect(ids).not.toContain("professional");
    expect(ids).not.toContain("two-column");
    expect(templates.find((template) => template.id === "pharmacy")).toMatchObject({
      name: "医疗",
      category: "campus",
      status: "live",
    });
  });

  it("falls back from retired template identifiers to classic", () => {
    expect(getResumeStudioTemplate("professional").id).toBe("classic");
    expect(getResumeStudioTemplate("two-column").id).toBe("classic");
  });
});
