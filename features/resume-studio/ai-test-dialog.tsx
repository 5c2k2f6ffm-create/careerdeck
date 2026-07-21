"use client";

import { useState } from "react";

const models = [
  { value: "deepseek-v4-flash", label: "DeepSeek V4 Flash" },
  { value: "deepseek-chat", label: "DeepSeek Chat" },
  { value: "qwen-plus", label: "Qwen Plus" },
  { value: "gpt-4o-mini", label: "GPT-4o mini" },
];

export function AiTestDialog({ onClose, resumeId }: { onClose: () => void; resumeId?: string }) {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("");
  const [model, setModel] = useState(models[0].value);
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    setLoading(true); setMessage("");
    try {
      const response = await fetch("/api/ai/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ feature: "experience_rewrite", input: input.trim(), resumeId, model }) });
      const body = (await response.json()) as { result?: string; message?: string };
      if (!response.ok || !body.result?.trim()) { setMessage(body.message ?? "AI 服务暂时不可用，请稍后重试。"); return; }
      setResult(body.result.trim()); setInput("");
    } catch { setMessage("无法连接 AI 服务，请检查服务端配置。"); } finally { setLoading(false); }
  }

  return <div className="studio-dialog-backdrop" role="presentation">
    <section className="studio-dialog studio-ai-assistant" role="dialog" aria-modal="true" aria-labelledby="ai-assistant-title">
      <div className="studio-ai-assistant-header"><div><p>CareerDeck AI</p><h2 id="ai-assistant-title">简历优化助手</h2></div><button aria-label="关闭 AI 助手" onClick={onClose} type="button">×</button></div>
      <div className="studio-ai-chat" aria-live="polite">
        <div className="studio-ai-bubble studio-ai-bubble-assistant">你好，我可以帮你优化简历经历、提炼亮点，或根据岗位 JD 给出修改建议。</div>
        {result ? <div className="studio-ai-bubble studio-ai-bubble-assistant"><strong>优化建议</strong><p>{result}</p></div> : null}
        {message ? <p className="studio-dialog-error" role="alert">{message}</p> : null}
      </div>
      <div className="studio-ai-composer"><textarea aria-label="描述你想优化的内容" placeholder="描述你想优化的内容…" rows={4} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") void send(); }} /><div className="studio-ai-composer-footer"><label className="studio-ai-model-picker"><span>模型</span><select aria-label="选择大模型" value={model} onChange={(event) => setModel(event.target.value)}>{models.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><button className="button button-primary" disabled={loading || !input.trim()} onClick={() => void send()} type="button">{loading ? "生成中…" : "发送"}</button></div></div>
    </section>
  </div>;
}
