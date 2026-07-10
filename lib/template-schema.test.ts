import { describe, expect, it } from "vitest";

import { resumeTemplates } from "@/data/resume-templates";
import { parseResumeTemplates } from "@/lib/template-schema";

describe("resume template catalog", () => {
  it("parses every migrated template", () => {
    expect(() => parseResumeTemplates(resumeTemplates)).not.toThrow();
    expect(resumeTemplates).toHaveLength(50);
  });

  it("keeps exactly five launch templates with unique ranks", () => {
    const featured = resumeTemplates.filter((template) => template.featured);
    const ranks = featured.map((template) => template.featuredRank);

    expect(featured).toHaveLength(5);
    expect(new Set(ranks).size).toBe(5);
    expect(ranks.every((rank) => typeof rank === "number")).toBe(true);
  });

  it("keeps every template id unique", () => {
    const ids = resumeTemplates.map((template) => template.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
