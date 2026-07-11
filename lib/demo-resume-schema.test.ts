import { describe, expect, it } from "vitest";

import { demoResumes, findDemoResume } from "@/data/demo-resumes";
import { parseDemoResumes } from "@/lib/demo-resume-schema";

describe("demonstration resumes", () => {
  it("validates the dashboard data", () => {
    expect(() => parseDemoResumes(demoResumes)).not.toThrow();
  });

  it("finds a resume by id", () => {
    expect(findDemoResume("campus-internship")?.title).toBe("校招实习简历");
  });

  it("returns undefined for an unknown resume", () => {
    expect(findDemoResume("missing")).toBeUndefined();
  });
});
