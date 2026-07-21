import { NextResponse } from "next/server";

import { getAiSettings } from "@/lib/ai/ai-provider";
import { getDb } from "@/lib/db/connection";

export async function GET() {
  const settings = getAiSettings();
  return NextResponse.json({
    provider: settings.provider,
    model: settings.model,
    configured: settings.apiKeyConfigured && Boolean(settings.baseUrl),
    apiKeyConfigured: settings.apiKeyConfigured,
    baseUrlConfigured: Boolean(settings.baseUrl),
    proxyConfigured: settings.proxyConfigured,
    databaseConfigured: Boolean(getDb()),
  });
}
