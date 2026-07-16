import type { Metadata } from "next";

import { AdminShell } from "@/components/admin/admin-shell";
import { getAiSettings } from "@/lib/ai/ai-provider";
import { requireAdminPage } from "@/lib/admin/require-admin-page";

export const metadata: Metadata = {
  title: "系统设置",
};

export default async function AdminSettingsPage() {
  await requireAdminPage();

  const aiSettings = getAiSettings();

  return (
    <AdminShell eyebrow="owner only" title="系统设置">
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
