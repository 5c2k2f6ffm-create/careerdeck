import { describe, expect, it } from "vitest";

import {
  createInviteCode,
  hashInviteCode,
  normalizeInviteCode,
  safeInviteCodePreview,
  validateInviteCodeFormat,
} from "@/lib/invite-codes/invite-code-security";

describe("invite code security", () => {
  it("generates unpredictable CareerDeck invite codes", () => {
    const codes = Array.from({ length: 50 }, () => createInviteCode());

    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.every((code) => /^CD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code))).toBe(
      true,
    );
    expect(codes.some((code) => validateInviteCodeFormat(code))).toBe(true);
  });

  it("normalizes user input without accepting guessable codes", () => {
    expect(normalizeInviteCode(" cd-8f4k-92mx ")).toBe("CD-8F4K-92MX");
    expect(validateInviteCodeFormat("CD-1234-5678")).toBe(false);
    expect(validateInviteCodeFormat("CD-AAAA-BBBB")).toBe(false);
    expect(validateInviteCodeFormat("not-an-invite")).toBe(false);
  });

  it("hashes codes with a server secret and never exposes the full code preview", () => {
    const code = "CD-8F4K-92MX";
    const first = hashInviteCode(code, "server-secret");
    const second = hashInviteCode(" cd-8f4k-92mx ", "server-secret");
    const otherSecret = hashInviteCode(code, "different-secret");

    expect(first).toBe(second);
    expect(first).not.toContain(code);
    expect(first).not.toBe(otherSecret);
    expect(safeInviteCodePreview(code)).toBe("CD-****-92MX");
  });
});
