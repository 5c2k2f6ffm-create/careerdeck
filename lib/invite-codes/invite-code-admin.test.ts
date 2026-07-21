import { describe, expect, it } from "vitest";

import {
  createInviteCodeBatch,
  summarizeInviteCodes,
  toAdminInviteCodeRow,
} from "@/lib/invite-codes/invite-code-admin";

describe("admin invite code utilities", () => {
  it("creates hashed invite code records with default three AI uses", () => {
    const batch = createInviteCodeBatch({
      count: 3,
      hashSecret: "hash-secret",
      createdBy: "admin-1",
    });

    expect(batch).toHaveLength(3);
    expect(new Set(batch.map((item) => item.plainCode)).size).toBe(3);
    expect(batch.every((item) => item.record.totalUses === 3)).toBe(true);
    expect(batch.every((item) => item.record.maxUsers === 50)).toBe(true);
    expect(batch.every((item) => item.record.usedUses === 0)).toBe(true);
    expect(batch.every((item) => item.record.status === "unused")).toBe(true);
    expect(batch.every((item) => item.record.codeHash.startsWith("sha256:"))).toBe(true);
    expect(batch.every((item) => !item.record.codeHash.includes(item.plainCode))).toBe(true);
  });

  it("exposes admin-safe rows without leaking hashes", () => {
    const row = toAdminInviteCodeRow({
      id: "code-1",
      codePreview: "CD-****-92MX",
      status: "active",
      totalUses: 3,
      usedUses: 1,
      maxUsers: 50,
      usedUsers: 1,
      assignedName: "Li Hua",
      note: "campus pilot",
      expiresAt: null,
      activatedAt: null,
      createdAt: "2026-07-11T00:00:00.000Z",
      updatedAt: "2026-07-11T00:00:00.000Z",
      createdBy: "admin-1",
    });

    expect(row.remainingUses).toBe(2);
    expect(JSON.stringify(row)).not.toContain("codeHash");
  });

  it("summarizes invite status counts for the admin dashboard", () => {
    expect(
      summarizeInviteCodes([
        { status: "unused", usedUses: 0, totalUses: 3 },
        { status: "active", usedUses: 1, totalUses: 3 },
        { status: "exhausted", usedUses: 3, totalUses: 3 },
        { status: "disabled", usedUses: 0, totalUses: 3 },
      ]),
    ).toEqual({
      total: 4,
      unused: 1,
      active: 1,
      exhausted: 1,
      disabled: 1,
    });
  });
});
