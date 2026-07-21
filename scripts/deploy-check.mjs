import postgres from "postgres";

import { loadLocalEnv } from "./lib/load-local-env.mjs";

await loadLocalEnv();

const requiredEnv = [
  "DATABASE_URL",
  "CAREERDECK_OWNER_EMAIL",
  "CAREERDECK_OWNER_PASSWORD_HASH",
  "CAREERDECK_SESSION_SECRET",
  "CAREERDECK_FEEDBACK_LOOKUP_SECRET",
];

const optionalEnv = [
  "CAREERDECK_INVITE_HASH_SECRET",
  "CAREERDECK_AI_PROVIDER",
  "CAREERDECK_AI_BASE_URL",
  "CAREERDECK_AI_API_KEY",
  "OPENAI_API_KEY",
  "CAREERDECK_AI_MODEL",
  "CAREERDECK_AI_MAX_INPUT_CHARS",
  "CAREERDECK_AI_MAX_OUTPUT_TOKENS",
  "CAREERDECK_AI_TIMEOUT_MS",
];

const requiredTables = [
  "students",
  "admin_users",
  "invite_codes",
  "invite_code_events",
  "ai_usage_records",
  "feedback_tickets",
  "feedback_replies",
  "feedback_attachments",
  "feedback_ticket_counters",
  "careerdeck_migrations",
];

const envStatus = {
  required: Object.fromEntries(requiredEnv.map((key) => [key, Boolean(process.env[key])])),
  optional: Object.fromEntries(optionalEnv.map((key) => [key, Boolean(process.env[key])])),
};

const missingRequired = requiredEnv.filter((key) => !process.env[key]);

console.log("environment");
for (const key of requiredEnv) {
  console.log(`  ${envStatus.required[key] ? "ok" : "missing"} ${key}`);
}
for (const key of optionalEnv) {
  console.log(`  ${envStatus.optional[key] ? "set" : "not_set"} ${key}`);
}

if (!process.env.DATABASE_URL) {
  console.error("database check skipped because DATABASE_URL is missing");
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, {
  max: 1,
  prepare: false,
});

try {
  const [version] = await sql`select current_database() as database, current_user as user`;
  console.log(`database connected as ${version.user} to ${version.database}`);

  const rows = await sql`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
      and table_name = any(${requiredTables})
  `;
  const existingTables = new Set(rows.map((row) => row.table_name));
  const missingTables = requiredTables.filter((tableName) => !existingTables.has(tableName));

  for (const tableName of requiredTables) {
    console.log(`  ${existingTables.has(tableName) ? "ok" : "missing"} table ${tableName}`);
  }

  if (missingRequired.length > 0 || missingTables.length > 0) {
    process.exitCode = 1;
  }
} finally {
  await sql.end({ timeout: 5 });
}
