import { eq, sql } from "drizzle-orm";

import { systemSettings } from "@/lib/db/schema";

export const globalSystemSettingsId = "global";

export type SystemSettingsValue = {
  inviteGateRequired: boolean;
  databaseConfigured: boolean;
  source: "database" | "default";
  updatedAt: Date | null;
};

type SystemSettingsRow = {
  id: string;
  inviteGateRequired: number;
  updatedAt?: Date | null;
};

type SystemSettingsDbClient = {
  execute?: (query: unknown) => Promise<unknown>;
  select: () => {
    from: (table: unknown) => {
      where: (condition: unknown) => {
        limit: (count: number) => Promise<unknown[]>;
      };
    };
  };
  insert: (table: unknown) => {
    values: (payload: unknown) => {
      returning: () => Promise<unknown[]>;
    };
  };
  update: (table: unknown) => {
    set: (payload: unknown) => {
      where: (condition: unknown) => {
        returning: () => Promise<unknown[]>;
      };
    };
  };
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function defaultSettings(databaseConfigured: boolean): SystemSettingsValue {
  return {
    inviteGateRequired: true,
    databaseConfigured,
    source: "default",
    updatedAt: null,
  };
}

function toSettings(row: SystemSettingsRow): SystemSettingsValue {
  return {
    inviteGateRequired: row.inviteGateRequired !== 0,
    databaseConfigured: true,
    source: "database",
    updatedAt: row.updatedAt ?? null,
  };
}

export function isMissingSystemSettingsTable(error: unknown) {
  const candidate = error as { code?: string; message?: string } | null;
  const message = candidate?.message ?? "";

  return candidate?.code === "42P01" || /system_settings/i.test(message);
}

function normalizeUpdatedBy(updatedBy: string) {
  return uuidPattern.test(updatedBy) ? updatedBy : null;
}

async function ensureSystemSettingsSchema(settingsDb: SystemSettingsDbClient) {
  if (!settingsDb.execute) {
    throw new Error("system_settings migration requires a database client with execute()");
  }

  await settingsDb.execute(sql`
    CREATE TABLE IF NOT EXISTS system_settings (
      id varchar(80) PRIMARY KEY,
      invite_gate_required integer NOT NULL DEFAULT 1,
      updated_by uuid REFERENCES admin_users(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT system_settings_invite_gate_required_bool
        CHECK (invite_gate_required IN (0, 1))
    )
  `);

  await settingsDb.execute(sql`
    INSERT INTO system_settings (id, invite_gate_required)
    VALUES (${globalSystemSettingsId}, 1)
    ON CONFLICT (id) DO NOTHING
  `);
}

async function writeInviteGateSetting(
  settingsDb: SystemSettingsDbClient,
  input: { inviteGateRequired: boolean; updatedBy: string },
) {
  const payload = {
    inviteGateRequired: input.inviteGateRequired ? 1 : 0,
    updatedBy: normalizeUpdatedBy(input.updatedBy),
    updatedAt: new Date(),
  };

  const updatedRows = (await settingsDb
    .update(systemSettings)
    .set(payload)
    .where(eq(systemSettings.id, globalSystemSettingsId))
    .returning()) as SystemSettingsRow[];

  if (updatedRows[0]) {
    return toSettings(updatedRows[0]);
  }

  const insertedRows = (await settingsDb
    .insert(systemSettings)
    .values({ id: globalSystemSettingsId, ...payload })
    .returning()) as SystemSettingsRow[];

  return insertedRows[0] ? toSettings(insertedRows[0]) : defaultSettings(true);
}

export async function getSystemSettings(db: unknown | null): Promise<SystemSettingsValue> {
  if (!db) {
    return defaultSettings(false);
  }

  const settingsDb = db as SystemSettingsDbClient;

  try {
    const rows = (await settingsDb
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.id, globalSystemSettingsId))
      .limit(1)) as SystemSettingsRow[];

    return rows[0] ? toSettings(rows[0]) : defaultSettings(true);
  } catch {
    return defaultSettings(true);
  }
}

export async function updateInviteGateSetting(
  db: unknown,
  input: { inviteGateRequired: boolean; updatedBy: string },
) {
  const settingsDb = db as SystemSettingsDbClient;

  try {
    return await writeInviteGateSetting(settingsDb, input);
  } catch (error) {
    if (!isMissingSystemSettingsTable(error)) {
      throw error;
    }

    await ensureSystemSettingsSchema(settingsDb);

    return writeInviteGateSetting(settingsDb, input);
  }
}
