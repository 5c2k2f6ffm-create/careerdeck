"use client";

import { useState } from "react";

type GeneratedInviteCode = {
  plainCode: string;
  codePreview: string;
  totalUses: number;
  maxUsers: number;
  status: string;
};

type GenerateResponse = {
  persisted: boolean;
  message: string;
  generated: GeneratedInviteCode[];
};

type SubmitState = "idle" | "submitting" | "success" | "error";

export function InviteCodeGenerator() {
  const [state, setState] = useState<SubmitState>("idle");
  const [message, setMessage] = useState("");
  const [generated, setGenerated] = useState<GeneratedInviteCode[]>([]);
  const [persisted, setPersisted] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");
    setMessage("");
    setGenerated([]);
    setPersisted(false);

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/admin/invite-codes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        count: Number(formData.get("count") ?? 1),
        totalUses: Number(formData.get("totalUses") ?? 3),
        maxUsers: Number(formData.get("maxUsers") ?? 50),
        assignedName: String(formData.get("assignedName") ?? "").trim() || undefined,
        note: String(formData.get("note") ?? "").trim() || undefined,
      }),
    });
    const body = (await response.json().catch(() => null)) as GenerateResponse | null;

    if (!response.ok || !body) {
      setState("error");
      setMessage("生成失败，请确认管理员会话仍然有效。");
      return;
    }

    setState("success");
    setMessage(body.message);
    setGenerated(body.generated);
    setPersisted(body.persisted);
  }

  return (
    <section className="admin-generator" aria-labelledby="invite-generator-title">
      <div>
        <h2 id="invite-generator-title">生成邀请码</h2>
        <p>明文邀请码只在生成后本次响应中显示，请及时复制给对应学生。</p>
      </div>

      <form className="admin-generator-form" onSubmit={handleSubmit}>
        <label>
          生成数量
          <input name="count" type="number" min="1" max="50" defaultValue="1" />
        </label>
        <label>
          AI 次数
          <input name="totalUses" type="number" min="1" max="20" defaultValue="3" />
        </label>
        <label>
          可使用学生数
          <input name="maxUsers" type="number" min="1" max="500" defaultValue="50" />
        </label>
        <label>
          同学姓名
          <input name="assignedName" type="text" maxLength={120} />
        </label>
        <label>
          备注
          <input name="note" type="text" maxLength={500} />
        </label>
        <button className="button button-primary" type="submit" disabled={state === "submitting"}>
          {state === "submitting" ? "生成中" : "生成邀请码"}
        </button>
      </form>

      {state === "success" ? (
        <div className="admin-generated-codes">
          <div className={persisted ? "admin-status-ok" : "admin-status-warn"}>
            {persisted ? "已持久化" : "未持久化"}
          </div>
          <p>{message}</p>
          <ul>
            {generated.map((item) => (
              <li key={item.plainCode}>
                <code>{item.plainCode}</code>
                <span>{item.maxUsers} 名学生，每人 {item.totalUses} 次 AI 机会</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {state === "error" ? <p className="admin-form-error">{message}</p> : null}
    </section>
  );
}
