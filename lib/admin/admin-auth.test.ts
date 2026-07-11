import { describe, expect, it } from "vitest";

import {
  adminCookieName,
  canAccessAdmin,
  canBulkGenerateInviteCodes,
  canModifySystemAiSettings,
  createPasswordHash,
  safeOpenAiKeyStatus,
  verifyPassword,
} from "@/lib/admin/admin-auth";

describe("admin auth", () => {
  it("does not allow students to access admin routes", () => {
    expect(canAccessAdmin("student")).toBe(false);
    expect(canAccessAdmin("admin")).toBe(true);
    expect(canAccessAdmin("owner")).toBe(true);
    expect(adminCookieName).toBe("careerdeck_admin_session");
  });

  it("reserves sensitive operations for owners", () => {
    expect(canBulkGenerateInviteCodes("admin")).toBe(false);
    expect(canBulkGenerateInviteCodes("owner")).toBe(true);
    expect(canModifySystemAiSettings("admin")).toBe(false);
    expect(canModifySystemAiSettings("owner")).toBe(true);
  });

  it("hashes passwords and redacts OpenAI key details", async () => {
    const hash = await createPasswordHash("correct horse battery staple");

    expect(hash).not.toContain("correct horse battery staple");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong password", hash)).toBe(false);
    expect(safeOpenAiKeyStatus("sk-test-secret-value")).toEqual({
      configured: true,
    });
    expect(safeOpenAiKeyStatus(undefined)).toEqual({ configured: false });
  });
});
