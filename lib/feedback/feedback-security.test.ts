import { describe, expect, it } from "vitest";

import {
  createFeedbackLookupToken,
  createTicketNumber,
  hashFeedbackLookupToken,
  sanitizeFeedbackText,
} from "@/lib/feedback/feedback-security";

describe("feedback security helpers", () => {
  it("creates student-safe ticket numbers and lookup credentials", () => {
    expect(createTicketNumber(new Date("2026-07-10T08:00:00.000Z"), 12)).toBe(
      "FB-20260710-0012",
    );
    expect(createFeedbackLookupToken()).toMatch(/^[A-Z0-9]{12}$/);
    expect(hashFeedbackLookupToken("lookup-token", "secret")).toMatch(/^sha256:[a-f0-9]{64}$/);
  });

  it("trims content and removes script tags before persistence", () => {
    expect(sanitizeFeedbackText("  <script>alert(1)</script> 页面错误  ")).toBe("页面错误");
  });
});
