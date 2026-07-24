import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import {
  adminUsers,
  aiUsageRecords,
  feedbackReplies,
  feedbackTicketCounters,
  feedbackTickets,
  inviteCodeEvents,
  inviteCodes,
  students,
  systemSettings,
} from "@/lib/db/schema";

describe("stage 2 database schema", () => {
  const migrationSql = readFileSync("drizzle/0001_stage_2_core.sql", "utf8");
  const systemSettingsMigrationSql = readFileSync("drizzle/0005_system_settings.sql", "utf8");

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

  it("stores a server-side invite gate switch with a safe default", () => {
    expect(systemSettings.inviteGateRequired.name).toBe("invite_gate_required");
    expect(systemSettingsMigrationSql).toContain("CREATE TABLE IF NOT EXISTS system_settings");
    expect(systemSettingsMigrationSql).toContain("invite_gate_required integer NOT NULL DEFAULT 1");
    expect(systemSettingsMigrationSql).toContain("VALUES ('global', 1)");
  });

  it("adds private feedback tickets, replies, and lookup credentials", () => {
    expect(feedbackTickets.ticketNumber.name).toBe("ticket_number");
    expect(feedbackTickets.userId.name).toBe("user_id");
    expect(feedbackTickets.type.name).toBe("type");
    expect(feedbackTickets.status.name).toBe("status");
    expect(feedbackTickets.priority.name).toBe("priority");
    expect(feedbackTickets.lookupTokenHash.name).toBe("lookup_token_hash");
    expect(feedbackReplies.feedbackId.name).toBe("feedback_id");
    expect(feedbackReplies.isInternal.name).toBe("is_internal");
    expect(feedbackTicketCounters.ticketDate.name).toBe("ticket_date");
    expect(feedbackTicketCounters.lastSequence.name).toBe("last_sequence");
    expect(migrationSql).toContain("CREATE TABLE feedback_tickets");
    expect(migrationSql).toContain("ticket_number varchar(32) NOT NULL UNIQUE");
    expect(migrationSql).toContain("lookup_token_hash varchar(80) NOT NULL");
    expect(migrationSql).toContain("CREATE TABLE feedback_replies");
    expect(migrationSql).toContain("CREATE TABLE feedback_attachments");
    expect(migrationSql).toContain("CREATE TABLE feedback_ticket_counters");
  });
});
