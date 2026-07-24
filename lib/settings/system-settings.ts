import { eq } from "drizzle-orm";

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
  const payload = {
    inviteGateRequired: input.inviteGateRequired ? 1 : 0,
    updatedBy: input.updatedBy,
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
