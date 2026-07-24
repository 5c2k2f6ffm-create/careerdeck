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

function isSystemSettingsMigrationMissing(error: unknown) {
  const candidate = error as { code?: string; message?: string } | null;
  const message = candidate?.message ?? "";

  return candidate?.code === "42P01" || /system_settings/i.test(message);
}

export async function GET(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json(
      { error: "unauthorized", message: "管理员会话已过期，请重新登录后台。" },
      { status: 401 },
    );
  }

  const settings = await getSystemSettings(getDb());

  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const session = await requireAdmin(request);

  if (!session) {
    return NextResponse.json(
      { error: "unauthorized", message: "管理员会话已过期，请重新登录后台。" },
      { status: 401 },
    );
  }

  if (!canModifySystemAiSettings(session.role)) {
    return NextResponse.json(
      { error: "forbidden", message: "当前管理员账号不是 owner，无法修改 AI 邀请码开关。" },
      { status: 403 },
    );
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", message: "请求内容无效，请刷新页面后重试。" },
      { status: 400 },
    );
  }

  const db = getDb();

  if (!db) {
    return NextResponse.json(
      { error: "database_required", message: "请先配置 DATABASE_URL，才能保存系统开关。" },
      { status: 503 },
    );
  }

  let settings: Awaited<ReturnType<typeof updateInviteGateSetting>>;

  try {
    settings = await updateInviteGateSetting(db, {
      inviteGateRequired: parsed.data.inviteGateRequired,
      updatedBy: session.adminUserId,
    });
  } catch (error) {
    console.error("Failed to update invite gate setting", error);

    return NextResponse.json(
      {
        error: isSystemSettingsMigrationMissing(error)
          ? "system_settings_migration_required"
          : "system_settings_update_failed",
        message: isSystemSettingsMigrationMissing(error)
          ? "系统设置表尚未创建，请先执行数据库迁移 0005_system_settings。"
          : "系统开关保存失败，请检查数据库连接和 system_settings 表。",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    settings,
    message: settings.inviteGateRequired
      ? "已开启邀请码校验，学生需要先输入有效邀请码才能使用 AI。"
      : "已关闭邀请码校验，学生无需输入邀请码即可使用 AI。",
  });
}
