import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import {
  adminUsers,
  aiUsageRecords,
  inviteCodeEvents,
  inviteCodes,
  students,
} from "@/lib/db/schema";

describe("stage 2 database schema", () => {
  const migrationSql = readFileSync("drizzle/0001_stage_2_core.sql", "utf8");

  it("keeps invite codes hashed and tracks server-owned usage counts", () => {
    expect(inviteCodes.codeHash.name).toBe("code_hash");
    expect(inviteCodes.encryptedCode.name).toBe("encrypted_code");
    expect(inviteCodes.status.name).toBe("status");
    expect(inviteCodes.totalUses.name).toBe("total_uses");
    expect(inviteCodes.usedUses.name).toBe("used_uses");
    expect(inviteCodes.userId.name).toBe("user_id");
    expect(migrationSql).toContain("code_hash varchar(80) NOT NULL UNIQUE");
    expect(migrationSql).toContain("used_uses <= total_uses");
  });

  it("stores audit events and AI request idempotency records", () => {
    expect(inviteCodeEvents.action.name).toBe("action");
    expect(inviteCodeEvents.adminUserId.name).toBe("admin_user_id");
    expect(aiUsageRecords.requestId.name).toBe("request_id");
    expect(aiUsageRecords.status.name).toBe("status");
    expect(migrationSql).toContain("request_id varchar(120) NOT NULL UNIQUE");
  });

  it("separates student identity from administrator identity", () => {
    expect(students.anonymousId.name).toBe("anonymous_id");
    expect(students.role.name).toBe("role");
    expect(adminUsers.email.name).toBe("email");
    expect(adminUsers.passwordHash.name).toBe("password_hash");
    expect(adminUsers.role.name).toBe("role");
  });
});
