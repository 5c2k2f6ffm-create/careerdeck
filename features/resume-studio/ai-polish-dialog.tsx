"use client";

import { useState } from "react";

export function AiPolishDialog({
  input,
  onApply,
  onClose,
  resumeId,
}: {
  input: string;
  onApply: (value: string) => void;
  onClose: () => void;
  resumeId?: string;
}) {
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function polish() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature: "experience_rewrite", input, resumeId }),
      });
      const body = (await response.json()) as { result?: string; message?: string };
      if (!response.ok || !body.result) {
        setMessage(body.message ?? "AI 服务暂时不可用，请稍后重试。");
        return;
      }
      setResult(body.result);
    } catch {
      setMessage("AI 服务暂时不可用，请稍后重试。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="studio-dialog-backdrop" role="presentation">
      <section className="studio-dialog studio-ai-dialog" role="dialog" aria-modal="true" aria-labelledby="ai-polish-title">
        <div className="studio-dialog-heading"><div><p>AI 助手</p><h2 id="ai-polish-title">润色当前内容</h2></div><button aria-label="关闭 AI 润色" onClick={onClose} type="button">×</button></div>
        <div className="studio-ai-compare">
          <div><h3>原文</h3><p>{input || "当前没有可润色的内容。"}</p></div>
          <div><h3>优化稿</h3><p>{result || "点击开始后在此显示优化稿。"}</p></div>
        </div>
        {message ? <p className="studio-dialog-error">{message}</p> : null}
        <div className="studio-dialog-actions">
          <button aria-label="开始 AI 润色" disabled={loading || !input.trim()} onClick={() => void polish()} type="button">{loading ? "润色中" : "开始 AI 润色"}</button>
          <button aria-label="采用优化稿" disabled={!result} onClick={() => onApply(result)} type="button">采用优化稿</button>
        </div>
      </section>
    </div>
  );
}
