import { describe, expect, it } from "vitest";

import {
  feedbackAttachmentMaxBytes,
  createFeedbackLookupToken,
  createTicketNumber,
  hashFeedbackLookupToken,
  sanitizeFeedbackText,
  validateFeedbackAttachment,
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

  it("accepts only bounded screenshot image metadata", () => {
    expect(
      validateFeedbackAttachment({
        fileName: "issue.png",
        fileType: "image/png",
        fileSize: feedbackAttachmentMaxBytes,
      }),
    ).toEqual({ ok: true });

    expect(
      validateFeedbackAttachment({
        fileName: "issue.pdf",
        fileType: "application/pdf",
        fileSize: 20_000,
      }),
    ).toEqual({ ok: false, error: "unsupported_file_type" });

    expect(
      validateFeedbackAttachment({
        fileName: "issue.jpg",
        fileType: "image/jpeg",
        fileSize: feedbackAttachmentMaxBytes + 1,
      }),
    ).toEqual({ ok: false, error: "file_too_large" });
  });
});
