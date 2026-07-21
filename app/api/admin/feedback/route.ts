import { NextResponse } from "next/server";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { getAdminDeviceFingerprint, validateAdminSessionToken } from "@/lib/admin/admin-session";
import { getDatabaseStatus, getDb } from "@/lib/db/connection";
import {
  createFeedbackCsv,
  filterAdminFeedbackTickets,
} from "@/lib/feedback/feedback-admin-filters";
import { listAdminFeedbackTickets, type FeedbackDb } from "@/lib/feedback/feedback-store";
import { readCookie } from "@/lib/http/cookies";

async function requireAdmin(request: Request) {
  const token = readCookie(request.headers.get("cookie"), adminCookieName);

  return validateAdminSessionToken(
    token ?? undefined,
    process.env.CAREERDECK_SESSION_SECRET ?? "",
    new Date(),
    getAdminDeviceFingerprint(request.headers),
  );
}

export async function GET(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = getDb() as FeedbackDb | null;
  const tickets = await listAdminFeedbackTickets(db);
  const url = new URL(request.url);
  const filteredTickets = filterAdminFeedbackTickets(tickets, {
    status: url.searchParams.get("status"),
    type: url.searchParams.get("type"),
    q: url.searchParams.get("q"),
  });

  if (url.searchParams.get("format") === "csv") {
    return new NextResponse(createFeedbackCsv(filteredTickets), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="careerdeck-feedback.csv"',
      },
    });
  }

  return NextResponse.json({
    database: getDatabaseStatus(),
    tickets: filteredTickets,
  });
}
