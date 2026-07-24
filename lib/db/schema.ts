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
export const feedbackTypeEnum = pgEnum("feedback_type", [
  "feature",
  "usage",
  "bug",
  "ai_result",
  "template",
  "privacy",
  "other",
]);
export const feedbackStatusEnum = pgEnum("feedback_status", [
  "pending",
  "reviewing",
  "replied",
  "resolved",
  "closed",
]);
export const feedbackPriorityEnum = pgEnum("feedback_priority", [
  "low",
  "normal",
  "high",
  "urgent",
]);
export const feedbackAuthorTypeEnum = pgEnum("feedback_author_type", ["student", "admin"]);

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

export const systemSettings = pgTable("system_settings", {
  id: varchar("id", { length: 80 }).primaryKey(),
  inviteGateRequired: integer("invite_gate_required").notNull().default(1),
  updatedBy: uuid("updated_by").references(() => adminUsers.id),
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
  maxUsers: integer("max_users").notNull().default(50),
  usedUsers: integer("used_users").notNull().default(0),
  userId: uuid("user_id").references(() => students.id),
  assignedName: varchar("assigned_name", { length: 120 }),
  note: text("note"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  activatedAt: timestamp("activated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => adminUsers.id),
});

export const inviteCodeStudents = pgTable("invite_code_students", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviteCodeId: uuid("invite_code_id").notNull().references(() => inviteCodes.id),
  studentId: uuid("student_id").notNull().references(() => students.id),
  usedUses: integer("used_uses").notNull().default(0),
  activatedAt: timestamp("activated_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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

export const feedbackTickets = pgTable("feedback_tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  ticketNumber: varchar("ticket_number", { length: 32 }).notNull().unique(),
  userId: uuid("user_id").references(() => students.id),
  inviteCodeId: uuid("invite_code_id").references(() => inviteCodes.id),
  type: feedbackTypeEnum("type").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  content: text("content").notNull(),
  contact: varchar("contact", { length: 254 }),
  relatedPage: text("related_page"),
  resumeId: varchar("resume_id", { length: 120 }),
  aiUsageRecordId: uuid("ai_usage_record_id").references(() => aiUsageRecords.id),
  status: feedbackStatusEnum("status").notNull().default("pending"),
  priority: feedbackPriorityEnum("priority").notNull().default("normal"),
  internalNote: text("internal_note"),
  lookupTokenHash: varchar("lookup_token_hash", { length: 80 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const feedbackReplies = pgTable("feedback_replies", {
  id: uuid("id").defaultRandom().primaryKey(),
  feedbackId: uuid("feedback_id")
    .notNull()
    .references(() => feedbackTickets.id),
  authorType: feedbackAuthorTypeEnum("author_type").notNull(),
  authorId: varchar("author_id", { length: 120 }),
  content: text("content").notNull(),
  isInternal: integer("is_internal").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedbackAttachments = pgTable("feedback_attachments", {
  id: uuid("id").defaultRandom().primaryKey(),
  feedbackId: uuid("feedback_id")
    .notNull()
    .references(() => feedbackTickets.id),
  fileName: varchar("file_name", { length: 240 }).notNull(),
  fileType: varchar("file_type", { length: 120 }).notNull(),
  fileSize: integer("file_size").notNull(),
  storageKey: text("storage_key").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedbackTicketCounters = pgTable("feedback_ticket_counters", {
  ticketDate: varchar("ticket_date", { length: 8 }).primaryKey(),
  lastSequence: integer("last_sequence").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Student = typeof students.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type SystemSettings = typeof systemSettings.$inferSelect;
export type InviteCode = typeof inviteCodes.$inferSelect;
export type InviteCodeStudent = typeof inviteCodeStudents.$inferSelect;
export type AiUsageRecord = typeof aiUsageRecords.$inferSelect;
export type FeedbackTicket = typeof feedbackTickets.$inferSelect;
export type FeedbackReply = typeof feedbackReplies.$inferSelect;
