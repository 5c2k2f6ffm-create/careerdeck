import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/lib/db/schema";

export function getDatabaseStatus() {
  if (!process.env.DATABASE_URL) {
    return {
      configured: false,
      message: "DATABASE_URL is not configured.",
    };
  }

  return {
    configured: true,
    message: "DATABASE_URL is configured.",
  };
}

let cachedClient: ReturnType<typeof postgres> | null = null;
let cachedDb: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDb() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = postgres(databaseUrl, {
      max: 4,
      prepare: false,
    });
    cachedDb = drizzle(cachedClient, { schema });
  }

  return cachedDb;
}
