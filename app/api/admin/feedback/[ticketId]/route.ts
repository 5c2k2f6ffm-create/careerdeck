import { NextResponse } from "next/server";
import { z } from "zod";

import { adminCookieName } from "@/lib/admin/admin-auth";
import { getAdminDeviceFingerprint, validateAdminSessionToken } from "@/lib/admin/admin-session";
import { getDb } from "@/lib/db/connection";
import {
  type FeedbackDb,
  type FeedbackPriority,
  type FeedbackStatus,
  updateAdminFeedbackTicket,
} from "@/lib/feedback/feedback-store";
import { readCookie } from "@/lib/http/cookies";

type AdminFeedbackRouteContext = {
  params: Promise<{
    ticketId: string;
  }>;
};

const updateSchema = z.object({
  status: z.enum(["pending", "reviewing", "replied", "resolved", "closed"]).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  reply: z.string().trim().max(4000).optional(),
  internalNote: z.string().trim().max(4000).optional(),
});

async function requireAdmin(request: Request) {
  const token = readCookie(request.headers.get("cookie"), adminCookieName);

  return validateAdminSessionToken(
    token ?? undefined,
    process.env.CAREERDECK_SESSION_SECRET ?? "",
    new Date(),
    getAdminDeviceFingerprint(request.headers),
  );
}

export async function PATCH(request: Request, context: AdminFeedbackRouteContext) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = getDb() as FeedbackDb | null;

  if (!db) {
    return NextResponse.json({ error: "database_required" }, { status: 503 });
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const { ticketId } = await context.params;
  const ticket = await updateAdminFeedbackTicket({
    db,
    ticketId,
    adminUserId: session.adminUserId,
    input: {
      status: parsed.data.status as FeedbackStatus | undefined,
      priority: parsed.data.priority as FeedbackPriority | undefined,
      reply: parsed.data.reply,
      internalNote: parsed.data.internalNote,
    },
  });

  if (!ticket) {
    return NextResponse.json({ error: "feedback_not_found" }, { status: 404 });
  }

  return NextResponse.json({ ticket });
}
