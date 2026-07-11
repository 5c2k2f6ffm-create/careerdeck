import { NextResponse } from "next/server";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { validateAdminSessionToken } from "@/lib/admin/admin-session";
import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import { listAdminFeedbackTickets, type FeedbackDb } from "@/lib/feedback/feedback-store";
import { readCookie } from "@/lib/http/cookies";

async function requireAdmin(request: Request) {
  const token = readCookie(request.headers.get("cookie"), adminCookieName);

  return validateAdminSessionToken(
    token ?? undefined,
    process.env.CAREERDECK_SESSION_SECRET ?? "",
  );
}

export async function GET(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = getDb() as FeedbackDb | null;
  const tickets = await listAdminFeedbackTickets(db);

  return NextResponse.json({
    database: getDatabaseStatus(),
    tickets,
  });
}
