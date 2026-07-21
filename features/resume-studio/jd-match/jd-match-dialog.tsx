"use client";

import { useState } from "react";
import { isJdMatchReadyToSubmit } from "./jd-match-adapter";

export function JdMatchDialog({ resumeInput, resumeId, onClose }: { resumeInput: string; resumeId?: string; onClose: () => void }) {
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function match() {
    if (!isJdMatchReadyToSubmit(jobDescription)) { setMessage("请填写岗位 JD，且长度不超过 6000 字。"); return; }
    setLoading(true); setMessage("");
    try {
      const payload = { feature: "jd_match", input: `简历事实：\n${resumeInput}\n\n岗位 JD：\n${jobDescription.trim()}`, ...(resumeId ? { resumeId } : {}) };
      const response = await fetch("/api/ai/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const body = (await response.json()) as { result?: string; message?: string };
      if (!response.ok || !body.result?.trim()) { setMessage(body.message ?? "JD 匹配暂时不可用，请稍后重试。"); return; }
      setResult(body.result.trim());
    } catch { setMessage("无法连接 AI 服务，请检查服务端配置。"); } finally { setLoading(false); }
  }

  return <div className="studio-dialog-backdrop" role="presentation">
    <section className="studio-dialog studio-jd-dialog" role="dialog" aria-modal="true" aria-labelledby="jd-match-title">
      <div className="studio-dialog-heading"><div><p>岗位分析</p><h2 id="jd-match-title">JD 匹配</h2></div><button aria-label="关闭 JD 匹配" onClick={onClose} type="button">×</button></div>
      <label className="studio-field"><span className="studio-field-label"><span>岗位 JD</span><small>{jobDescription.length}/6000</small></span><textarea aria-label="岗位 JD" placeholder="粘贴岗位描述、职责和任职要求" rows={7} value={jobDescription} onChange={(event) => setJobDescription(event.target.value)} /></label>
      {result ? <div className="studio-ai-result"><strong>匹配报告</strong><p>{result}</p></div> : null}
      {message ? <p className="studio-dialog-error" role="alert">{message}</p> : null}
      <div className="studio-dialog-actions"><button className="button button-primary" disabled={loading || !isJdMatchReadyToSubmit(jobDescription)} onClick={() => void match()} type="button">{loading ? "分析中…" : "开始匹配"}</button><button className="button button-secondary" onClick={onClose} type="button">关闭</button></div>
    </section>
  </div>;
}
