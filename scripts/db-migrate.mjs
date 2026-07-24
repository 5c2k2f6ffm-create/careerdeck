import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

import { loadLocalEnv } from "./lib/load-local-env.mjs";

const migrations = [
  {
    id: "0001_stage_2_core",
    file: "drizzle/0001_stage_2_core.sql",
    baselineTables: [
      "students",
      "admin_users",
      "invite_codes",
      "invite_code_events",
      "ai_usage_records",
      "feedback_tickets",
      "feedback_replies",
      "feedback_attachments",
    ],
    requiredTables: [
      "students",
      "admin_users",
      "invite_codes",
      "invite_code_events",
      "ai_usage_records",
      "feedback_tickets",
      "feedback_replies",
      "feedback_attachments",
      "feedback_ticket_counters",
    ],
  },
  {
    id: "0002_stage_4_feedback",
    file: "drizzle/0002_stage_4_feedback.sql",
    requiredTables: [
      "feedback_tickets",
      "feedback_replies",
      "feedback_attachments",
      "feedback_ticket_counters",
    ],
  },
  {
    id: "0003_stage_5b_feedback_hardening",
    file: "drizzle/0003_stage_5b_feedback_hardening.sql",
    requiredTables: ["feedback_ticket_counters"],
  },
  {
    id: "0004_invite_code_multi_user",
    file: "drizzle/0004_invite_code_multi_user.sql",
    requiredTables: ["invite_code_students"],
  },
  {
    id: "0005_system_settings",
    file: "drizzle/0005_system_settings.sql",
    requiredTables: ["system_settings"],
  },
];

await loadLocalEnv();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("DATABASE_URL is not configured. Set it in .env.local or the shell environment.");
  process.exit(1);
}

const sql = postgres(databaseUrl, {
  max: 1,
  prepare: false,
});

async function tableExists(tableName) {
  const [row] = await sql`
    select to_regclass(${`public.${tableName}`}) as relation
  `;

  return Boolean(row?.relation);
}

async function requiredTablesExist(tableNames) {
  const checks = await Promise.all(tableNames.map((tableName) => tableExists(tableName)));

  return checks.every(Boolean);
}

try {
  await sql`
    create table if not exists careerdeck_migrations (
      id varchar(120) primary key,
      file_name text not null,
      applied_at timestamptz not null default now()
    )
  `;

  for (const migration of migrations) {
    const existing = await sql`
      select id from careerdeck_migrations where id = ${migration.id}
    `;

    if (existing.length > 0) {
      console.log(`skip ${migration.id}`);
      continue;
    }

    if (await requiredTablesExist(migration.requiredTables)) {
      await sql`
        insert into careerdeck_migrations (id, file_name)
        values (${migration.id}, ${migration.file})
        on conflict (id) do nothing
      `;
      console.log(`record ${migration.id} (schema already present)`);
      continue;
    }

    if (migration.baselineTables && (await requiredTablesExist(migration.baselineTables))) {
      await sql`
        insert into careerdeck_migrations (id, file_name)
        values (${migration.id}, ${migration.file})
        on conflict (id) do nothing
      `;
      console.log(`record ${migration.id} (baseline schema already present)`);
      continue;
    }

    const sqlText = await readFile(path.join(process.cwd(), migration.file), "utf8");

    await sql.begin(async (tx) => {
      await tx.unsafe(sqlText);
      await tx`
        insert into careerdeck_migrations (id, file_name)
        values (${migration.id}, ${migration.file})
      `;
    });

    console.log(`apply ${migration.id}`);
  }

  console.log("database migrations complete");
} finally {
  await sql.end({ timeout: 5 });
}
