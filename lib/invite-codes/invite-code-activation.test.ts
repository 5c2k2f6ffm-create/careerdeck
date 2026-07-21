import { describe, expect, it } from "vitest";

import {
  getStudentInviteStatus,
  resolveInviteActivation,
} from "@/lib/invite-codes/invite-code-activation";

const activeInvite = {
  id: "invite-1",
  status: "active" as const,
  totalUses: 3,
  usedUses: 1,
  userId: "student-1",
  assignedName: "Li Hua",
  expiresAt: null,
  activatedAt: new Date("2026-07-11T00:00:00.000Z"),
};

describe("student invite activation rules", () => {
  it("returns a student-safe status without internal database fields", () => {
    const status = getStudentInviteStatus(activeInvite, new Date("2026-07-11T00:00:00.000Z"));

    expect(status).toEqual({
      status: "active",
      totalUses: 3,
      usedUses: 1,
      remainingUses: 2,
      assignedName: "Li Hua",
      activatedAt: "2026-07-11T00:00:00.000Z",
    });
    expect(JSON.stringify(status)).not.toContain("invite-1");
    expect(JSON.stringify(status)).not.toContain("student-1");
  });

  it("activates an unused invite for the current student", () => {
    const result = resolveInviteActivation(
      {
        ...activeInvite,
        status: "unused",
        usedUses: 0,
        userId: null,
        activatedAt: null,
      },
      "student-1",
      new Date("2026-07-11T00:00:00.000Z"),
    );

    expect(result).toEqual({
      ok: true,
      action: "activate",
    });
  });

  it("rejects invites already bound to another student", () => {
    const result = resolveInviteActivation(
      activeInvite,
      "student-2",
      new Date("2026-07-11T00:00:00.000Z"),
    );

    expect(result).toEqual({
      ok: false,
      error: "already_used",
      message: "该邀请码已被使用",
    });
  });

  it("treats expired invites as unavailable even if their stored status is unused", () => {
    const result = resolveInviteActivation(
      {
        ...activeInvite,
        status: "unused",
        userId: null,
        expiresAt: new Date("2026-07-10T00:00:00.000Z"),
      },
      "student-1",
      new Date("2026-07-11T00:00:00.000Z"),
    );

    expect(result).toEqual({
      ok: false,
      error: "expired",
      message: "邀请码已过期",
    });
  });

  it("shows the administrator message when the student limit is reached", () => {
    const result = resolveInviteActivation(
      { ...activeInvite, status: "active", maxUsers: 50, usedUsers: 50 },
      "student-2",
      new Date("2026-07-11T00:00:00.000Z"),
    );

    expect(result).toEqual({
      ok: false,
      error: "exhausted",
      message: "该邀请码已超过使用数量，请联系管理员",
    });
  });
});
