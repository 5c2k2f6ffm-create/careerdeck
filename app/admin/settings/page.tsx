import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { InviteGateSettingsForm } from "@/components/admin/invite-gate-settings-form";
import { getAiSettings } from "@/lib/ai/ai-provider";
import { canModifySystemAiSettings } from "@/lib/admin/admin-auth";
import { requireAdminPage } from "@/lib/admin/require-admin-page";
import { getDb } from "@/lib/db/connection";
import { getSystemSettings } from "@/lib/settings/system-settings";

export const metadata: Metadata = {
  title: "系统设置",
};

export default async function AdminSettingsPage() {
  const admin = await requireAdminPage();

  const aiSettings = getAiSettings();
  const systemSettings = await getSystemSettings(getDb());

  return (
    <AdminShell eyebrow="owner only" title="系统设置">
      <InviteGateSettingsForm
        initialInviteGateRequired={systemSettings.inviteGateRequired}
        databaseConfigured={systemSettings.databaseConfigured}
        canModifyInviteGate={canModifySystemAiSettings(admin.role)}
      />

      <div className="admin-settings-list">
        <div>
          <span>AI 服务</span>
          <strong>{aiSettings.apiKeyConfigured && aiSettings.baseUrl ? "已配置" : "未配置"}</strong>
        </div>
        <div>
          <span>AI Provider</span>
          <strong>{aiSettings.provider}</strong>
        </div>
        <div>
          <span>允许模型</span>
          <strong>{aiSettings.model}</strong>
        </div>
        <div>
          <span>单次最大 tokens</span>
          <strong>{aiSettings.maxOutputTokens}</strong>
        </div>
      </div>
    </AdminShell>
  );
}
