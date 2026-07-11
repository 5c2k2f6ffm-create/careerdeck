"use client";

import { useState } from "react";

type FeedbackSubmitState = "idle" | "submitting" | "success" | "error";

type FeedbackResponse = {
  ticket?: {
    ticketNumber: string;
    status: string;
  };
  lookupToken?: string;
  message?: string;
  error?: string;
};

const feedbackTypes = [
  { value: "feature", label: "功能建议" },
  { value: "usage", label: "使用问题" },
  { value: "bug", label: "页面错误" },
  { value: "ai_result", label: "AI 结果问题" },
  { value: "template", label: "模板建议" },
  { value: "privacy", label: "隐私问题" },
  { value: "other", label: "其他" },
];

const allowedScreenshotTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
const screenshotMaxBytes = 4 * 1024 * 1024;

function getScreenshotMetadata(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) {
    return null;
  }

  if (!allowedScreenshotTypes.has(file.type)) {
    return { error: "截图仅支持 PNG、JPG 或 WebP 格式。" };
  }

  if (file.size > screenshotMaxBytes) {
    return { error: "截图不能超过 4MB。" };
  }

  return {
    value: {
      fileName: file.name,
      fileType: file.type,
      fileSize: file.size,
    },
  };
}

export function FeedbackForm() {
  const [state, setState] = useState<FeedbackSubmitState>("idle");
  const [message, setMessage] = useState("");
  const [ticketNumber, setTicketNumber] = useState("");
  const [lookupToken, setLookupToken] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("submitting");
    setMessage("");
    setTicketNumber("");
    setLookupToken("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const screenshot = getScreenshotMetadata(formData.get("screenshot"));

    if (screenshot?.error) {
      setState("error");
      setMessage(screenshot.error);
      return;
    }

    const browserPage = typeof window === "undefined" ? "" : window.location.pathname;
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        type: String(formData.get("type") ?? "other"),
        title: String(formData.get("title") ?? "").trim(),
        content: String(formData.get("content") ?? "").trim(),
        contact: String(formData.get("contact") ?? "").trim() || undefined,
        relatedPage: String(formData.get("relatedPage") ?? "").trim() || browserPage || undefined,
        resumeId: String(formData.get("resumeId") ?? "").trim() || undefined,
        aiUsageRecordId: String(formData.get("aiUsageRecordId") ?? "").trim() || undefined,
        screenshot: screenshot?.value,
      }),
    });
    const body = (await response.json().catch(() => null)) as FeedbackResponse | null;

    if (!response.ok || !body?.ticket || !body.lookupToken) {
      setState("error");
      setMessage(body?.message ?? "反馈提交失败，请稍后重试。");
      return;
    }

    form.reset();
    setState("success");
    setTicketNumber(body.ticket.ticketNumber);
    setLookupToken(body.lookupToken);
    setMessage("反馈已提交，请保存反馈编号和查询凭证。");
  }

  return (
    <section className="feedback-card" aria-labelledby="feedback-form-title">
      <div>
        <p className="eyebrow">学生意见反馈</p>
        <h2 id="feedback-form-title">提交反馈</h2>
        <p>
          你可以反馈使用问题、页面错误、AI 结果问题或模板建议。管理员回复后，可以用反馈编号和查询凭证查看处理状态。
        </p>
      </div>

      <form className="feedback-form" onSubmit={handleSubmit}>
        <label>
          反馈类型
          <select name="type" defaultValue="usage">
            {feedbackTypes.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          标题
          <input name="title" type="text" maxLength={160} required />
        </label>

        <label>
          内容
          <textarea name="content" maxLength={4000} rows={8} required />
        </label>

        <label>
          联系方式（可选）
          <input name="contact" type="text" maxLength={254} placeholder="邮箱或其他联系方式" />
        </label>

        <div className="feedback-form-grid">
          <label>
            相关页面
            <input name="relatedPage" type="text" maxLength={1000} defaultValue="/feedback" />
          </label>
          <label>
            简历 ID（可选）
            <input name="resumeId" type="text" maxLength={120} />
          </label>
          <label>
            AI 记录 ID（可选）
            <input name="aiUsageRecordId" type="text" maxLength={120} />
          </label>
        </div>

        <label>
          截图（可选）
          <input name="screenshot" type="file" accept="image/png,image/jpeg,image/webp" />
          <span className="feedback-help">仅支持 PNG、JPG、WebP，最大 4MB。当前阶段先校验文件限制，部署对象存储后再保存文件。</span>
        </label>

        <button className="button button-primary" type="submit" disabled={state === "submitting"}>
          {state === "submitting" ? "提交中" : "提交反馈"}
        </button>
      </form>

      {state === "success" ? (
        <div className="feedback-result" role="status">
          <strong>{message}</strong>
          <dl>
            <div>
              <dt>反馈编号</dt>
              <dd>{ticketNumber}</dd>
            </div>
            <div>
              <dt>查询凭证</dt>
              <dd>{lookupToken}</dd>
            </div>
          </dl>
          <a className="text-link" href={`/feedback/${ticketNumber}`}>
            查看处理状态
          </a>
        </div>
      ) : null}

      {state === "error" ? <p className="feedback-error">{message}</p> : null}
    </section>
  );
}
