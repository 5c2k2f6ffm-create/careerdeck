import { describe, expect, it, vi } from "vitest";

import {
  insertInviteCodeBatch,
  listInviteCodeRows,
} from "@/lib/invite-codes/invite-code-store";

describe("invite code database store", () => {
  it("maps persisted invite codes into admin-safe rows without hashes", async () => {
    const db = {
      select: vi.fn(() => ({
        from: vi.fn(async () => [
          {
            id: "code-1",
            codeHash: "sha256:hidden",
            encryptedCode: null,
            status: "active",
            totalUses: 3,
            usedUses: 1,
            maxUsers: 50,
            usedUsers: 1,
            assignedName: "Li Hua",
            note: "pilot",
            expiresAt: null,
            activatedAt: null,
            createdAt: new Date("2026-07-11T00:00:00.000Z"),
            updatedAt: new Date("2026-07-11T00:00:00.000Z"),
            createdBy: "owner",
            userId: null,
          },
        ]),
      })),
    };

    const rows = await listInviteCodeRows(db);

    expect(rows).toEqual([
      expect.objectContaining({
        id: "code-1",
        codePreview: "CD-****",
        remainingUses: 2,
        assignedName: "Li Hua",
      }),
    ]);
    expect(JSON.stringify(rows)).not.toContain("sha256:hidden");
  });

  it("inserts hashed invite code records and audit events", async () => {
    const payloads: unknown[] = [];
    const values = vi
      .fn()
      .mockResolvedValueOnce([{ id: "code-1" }])
      .mockResolvedValueOnce(undefined);
    const db = {
      insert: vi.fn(() => ({
        values: vi.fn((payload) => {
          payloads.push(payload);

          return {
            returning: vi.fn(async () => values(payload)),
          };
        }),
      })),
    };

    await insertInviteCodeBatch(db, [
      {
        plainCode: "CD-8F4K-92MX",
        record: {
          codeHash: "sha256:hidden",
          codePreview: "CD-****-92MX",
          status: "unused",
          totalUses: 3,
          usedUses: 0,
          maxUsers: 50,
          usedUsers: 0,
          assignedName: null,
          note: null,
          expiresAt: null,
          activatedAt: null,
          createdAt: "2026-07-11T00:00:00.000Z",
          updatedAt: "2026-07-11T00:00:00.000Z",
          createdBy: "owner",
        },
      },
    ]);

    expect(db.insert).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(payloads)).toContain("sha256:hidden");
    expect(JSON.stringify(payloads)).not.toContain("CD-8F4K-92MX");
    expect(JSON.stringify(payloads)).toContain("bulk_generate");
    expect(JSON.stringify(payloads)).toContain("code-1");
    expect(JSON.stringify(payloads)).not.toContain("pending");
    expect(JSON.stringify(payloads)).not.toContain("owner");
    expect(payloads).toEqual([
      [
        expect.objectContaining({
          createdBy: null,
        }),
      ],
      [
        expect.objectContaining({
          adminUserId: null,
        }),
      ],
    ]);
  });
});
