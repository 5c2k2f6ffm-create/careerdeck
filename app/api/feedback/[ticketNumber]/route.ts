import { NextResponse } from "next/server";

import { getDb } from "@/lib/db/connection";
import { type FeedbackDb, getStudentFeedbackTicket } from "@/lib/feedback/feedback-store";

type FeedbackRouteContext = {
  params: Promise<{ ticketNumber: string }>;
};

function feedbackLookupSecret() {
  return process.env.CAREERDECK_FEEDBACK_LOOKUP_SECRET ?? process.env.CAREERDECK_SESSION_SECRET ?? "";
}

export async function GET(request: Request, context: FeedbackRouteContext) {
  const { ticketNumber } = await context.params;
  const lookupToken = new URL(request.url).searchParams.get("lookupToken");

  if (!lookupToken) {
    return NextResponse.json(
      {
        error: "lookup_token_required",
        message: "请提供反馈查询凭证。",
      },
      { status: 400 },
    );
  }

  const ticket = await getStudentFeedbackTicket({
    db: getDb() as FeedbackDb | null,
    ticketNumber,
    lookupToken,
    lookupSecret: feedbackLookupSecret(),
  });

  if (!ticket) {
    return NextResponse.json(
      {
        error: "feedback_not_found",
        message: "未找到反馈记录，请检查反馈编号和查询凭证。",
      },
      { status: 404 },
    );
  }

  return NextResponse.json({ ticket });
}
