import { describe, expect, it, vi } from "vitest";

import { getDatabaseStatus } from "@/lib/db/connection";

describe("database connection status", () => {
  it("reports disabled when DATABASE_URL is missing", () => {
    vi.stubEnv("DATABASE_URL", "");

    expect(getDatabaseStatus()).toEqual({
      configured: false,
      message: "DATABASE_URL is not configured.",
    });

    vi.unstubAllEnvs();
  });

  it("does not expose the configured database URL", () => {
    vi.stubEnv("DATABASE_URL", "postgres://user:password@example.com/careerdeck");

    expect(getDatabaseStatus()).toEqual({
      configured: true,
      message: "DATABASE_URL is configured.",
    });

    vi.unstubAllEnvs();
  });
});
