"use client";

import { useState } from "react";

type InviteGateSettingsFormProps = {
  initialInviteGateRequired: boolean;
  databaseConfigured: boolean;
};

type InviteGateResponse = {
  settings?: {
    inviteGateRequired: boolean;
  };
  message?: string;
};

type SubmitState = "idle" | "submitting" | "success" | "error";

export function InviteGateSettingsForm({
  initialInviteGateRequired,
  databaseConfigured,
}: InviteGateSettingsFormProps) {
  const [inviteGateRequired, setInviteGateRequired] = useState(initialInviteGateRequired);
  const [state, setState] = useState<SubmitState>("idle");
  const [message, setMessage] = useState("");

  async function save() {
    setState("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/admin/settings/invite-gate", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteGateRequired }),
      });
      const body = (await response.json().catch(() => null)) as InviteGateResponse | null;

      if (!response.ok || !body?.settings) {
        setState("error");
        setMessage(body?.message ?? "系统开关保存失败，请确认管理员会话和数据库配置。");
        return;
      }

      setInviteGateRequired(body.settings.inviteGateRequired);
      setState("success");
      setMessage(body.message ?? "系统开关已保存。");
    } catch {
      setState("error");
      setMessage("无法连接后台设置接口，请稍后重试。");
    }
  }

  return (
    <section className="admin-panel" aria-labelledby="invite-gate-settings-title">
      <div>
        <h2 id="invite-gate-settings-title">AI 邀请码开关</h2>
        <p>
          控制学生调用 AI 前是否必须先通过邀请码验证。关闭后，邀请码页面会隐藏输入框并提示无需邀请码。
        </p>
      </div>

      <label className="admin-toggle">
        <input
          type="checkbox"
          checked={inviteGateRequired}
          disabled={!databaseConfigured || state === "submitting"}
          onChange={(event) => setInviteGateRequired(event.target.checked)}
        />
        <span>{inviteGateRequired ? "需要邀请码才能使用 AI" : "无需邀请码即可使用 AI"}</span>
      </label>

      {!databaseConfigured ? (
        <p className="admin-form-error">DATABASE_URL 未配置，无法保存系统开关。</p>
      ) : null}

      {message ? (
        <p className={state === "error" ? "admin-form-error" : "admin-status-ok"} role="status">
          {message}
        </p>
      ) : null}

      <button
        className="button button-primary"
        type="button"
        disabled={!databaseConfigured || state === "submitting"}
        onClick={() => void save()}
      >
        {state === "submitting" ? "保存中" : "保存开关"}
      </button>
    </section>
  );
}
