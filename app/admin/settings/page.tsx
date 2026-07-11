import type { Metadata } from "next";

import { safeOpenAiKeyStatus } from "@/lib/admin/admin-auth";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: "系统设置",
};

export default function AdminSettingsPage() {
  const openAiKey = safeOpenAiKeyStatus(process.env.OPENAI_API_KEY);

  return (
    <AdminShell eyebrow="owner only" title="系统设置">
      <div className="admin-settings-list">
        <div>
          <span>OpenAI API Key</span>
          <strong>{openAiKey.configured ? "已配置" : "未配置"}</strong>
        </div>
        <div>
          <span>允许模型</span>
          <strong>阶段 3 配置</strong>
        </div>
        <div>
          <span>单次最大 tokens</span>
          <strong>阶段 3 配置</strong>
        </div>
      </div>
    </AdminShell>
  );
}
