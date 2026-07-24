import { NextResponse } from "next/server";
import { z } from "zod";

import { adminCookieName, canModifySystemAiSettings } from "@/lib/admin/admin-auth";
import { getAdminDeviceFingerprint, validateAdminSessionToken } from "@/lib/admin/admin-session";
import { getDb } from "@/lib/db/connection";
import { readCookie } from "@/lib/http/cookies";
import { getSystemSettings, updateInviteGateSetting } from "@/lib/settings/system-settings";

const updateSchema = z.object({
  inviteGateRequired: z.boolean(),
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

export async function GET(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const settings = await getSystemSettings(getDb());

  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!canModifySystemAiSettings(session.role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  const db = getDb();

  if (!db) {
    return NextResponse.json(
      { error: "database_required", message: "请先配置 DATABASE_URL，才能保存系统开关。" },
      { status: 503 },
    );
  }

  const settings = await updateInviteGateSetting(db, {
    inviteGateRequired: parsed.data.inviteGateRequired,
    updatedBy: session.adminUserId,
  });

  return NextResponse.json({
    settings,
    message: settings.inviteGateRequired
      ? "已开启邀请码校验，学生需要先输入有效邀请码才能使用 AI。"
      : "已关闭邀请码校验，学生无需输入邀请码即可使用 AI。",
  });
}
