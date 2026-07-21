import { describe, expect, it } from "vitest";
import { createSampleResumeDraft } from "@/features/resume-studio/sample-draft";
import { buildJdMatchRequestPayload, getJdMatchChannel, isJdMatchReadyToSubmit, jdMatchFeatureKey } from "@/features/resume-studio/jd-match/jd-match-adapter";

describe("JD match adapter", () => {
  it("keeps JD matching behind one replaceable channel", () => {
    expect(jdMatchFeatureKey).toBe("jd_match");
    expect(getJdMatchChannel()).toMatchObject({ feature: "jd_match", status: "active", adapter: "openai_prompt", endpoint: "/api/ai/resume", ownerModule: "features/resume-studio/jd-match" });
  });

  it("builds a provider-neutral API payload", () => {
    const payload = buildJdMatchRequestPayload({ draft: createSampleResumeDraft("professional"), jobDescription: "  需要 SQL、用户研究和运营分析能力。 ", resumeId: "resume-1" });
    expect(payload).toEqual({ feature: "jd_match", resumeId: "resume-1", input: expect.stringContaining("岗位 JD：\n需要 SQL、用户研究和运营分析能力。") });
    expect(payload.input).toContain("简历摘要：");
    expect(JSON.stringify(payload)).not.toContain("OPENAI_API_KEY");
    expect(JSON.stringify(payload)).not.toContain("Authorization");
  });

  it("does not allow empty or overlong JD text to be submitted", () => {
    expect(isJdMatchReadyToSubmit("")).toBe(false);
    expect(isJdMatchReadyToSubmit("   ")).toBe(false);
    expect(isJdMatchReadyToSubmit("实习岗位 JD")).toBe(true);
    expect(isJdMatchReadyToSubmit("a".repeat(6001))).toBe(false);
  });
});
