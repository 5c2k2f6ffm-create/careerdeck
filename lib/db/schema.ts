import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["student", "admin", "owner"]);
export const inviteCodeStatusEnum = pgEnum("invite_code_status", [
  "unused",
  "active",
  "exhausted",
  "disabled",
  "expired",
]);
export const aiUsageStatusEnum = pgEnum("ai_usage_status", [
  "pending",
  "success",
  "failed",
]);

export const students = pgTable("students", {
  id: uuid("id").defaultRandom().primaryKey(),
  anonymousId: varchar("anonymous_id", { length: 40 }).notNull().unique(),
  displayName: varchar("display_name", { length: 120 }),
  role: userRoleEnum("role").notNull().default("student"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  name: varchar("name", { length: 120 }),
  passwordHash: text("password_hash").notNull(),
  role: userRoleEnum("role").notNull().default("admin"),
  failedLoginCount: integer("failed_login_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const inviteCodes = pgTable("invite_codes", {
  id: uuid("id").defaultRandom().primaryKey(),
  codeHash: varchar("code_hash", { length: 80 }).notNull().unique(),
  encryptedCode: text("encrypted_code"),
  status: inviteCodeStatusEnum("status").notNull().default("unused"),
  totalUses: integer("total_uses").notNull().default(3),
  usedUses: integer("used_uses").notNull().default(0),
  userId: uuid("user_id").references(() => students.id),
  assignedName: varchar("assigned_name", { length: 120 }),
  note: text("note"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  activatedAt: timestamp("activated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => adminUsers.id),
});

export const inviteCodeEvents = pgTable("invite_code_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviteCodeId: uuid("invite_code_id")
    .notNull()
    .references(() => inviteCodes.id),
  action: varchar("action", { length: 80 }).notNull(),
  previousValue: jsonb("previous_value"),
  newValue: jsonb("new_value"),
  adminUserId: uuid("admin_user_id").references(() => adminUsers.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const aiUsageRecords = pgTable("ai_usage_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => students.id),
  inviteCodeId: uuid("invite_code_id").references(() => inviteCodes.id),
  resumeId: varchar("resume_id", { length: 120 }),
  feature: varchar("feature", { length: 80 }).notNull(),
  model: varchar("model", { length: 120 }).notNull(),
  status: aiUsageStatusEnum("status").notNull().default("pending"),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
  totalTokens: integer("total_tokens").notNull().default(0),
  errorCode: varchar("error_code", { length: 120 }),
  errorMessage: text("error_message"),
  requestId: varchar("request_id", { length: 120 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export type Student = typeof students.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type InviteCode = typeof inviteCodes.$inferSelect;
export type AiUsageRecord = typeof aiUsageRecords.$inferSelect;
