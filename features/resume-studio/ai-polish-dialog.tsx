"use client";

import { useState } from "react";

const models = ["deepseek-v4-flash", "deepseek-chat", "qwen-plus", "gpt-4o-mini"];

type AiPolishDialogProps = {
  input: string;
  onApply: (value: string) => void;
  onClose: () => void;
  resumeId?: string;
  title?: string;
};

export function AiPolishDialog({ input, onApply, onClose, resumeId, title = "润色当前内容" }: AiPolishDialogProps) {
  const [result, setResult] = useState("");
  const [message, setMessage] = useState("");
  const [model, setModel] = useState(models[0]);
  const [loading, setLoading] = useState(false);

  async function polish() {
    setLoading(true);
    setMessage("");
    try {
      const requestInput = `请直接改写下面这条简历字段，只输出一条可直接粘贴的优化稿，不要反问或要求补充信息：\n${input.trim()}`;
      const response = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature: "experience_rewrite", input: requestInput, resumeId, model }),
      });
      const body = (await response.json()) as { result?: string; message?: string };
      if (!response.ok || !body.result?.trim()) {
        setMessage(body.message ?? "AI 服务暂时不可用，请稍后重试。");
        return;
      }
      const nextResult = body.result.trim();
      if (/请提供|需要补充|无法优化|当前没有|待补充事实|我将基于/i.test(nextResult)) {
        setResult("");
        setMessage("模型没有返回可直接使用的优化稿，请重新点击开始润色。");
        return;
      }
      setResult(nextResult);
    } catch {
      setMessage("无法连接 AI 服务，请检查服务端配置或网络连接。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="studio-dialog-backdrop" role="presentation">
      <section className="studio-dialog studio-ai-assistant" role="dialog" aria-modal="true" aria-labelledby="ai-polish-title">
        <div className="studio-ai-assistant-header">
          <div><p>CareerDeck AI</p><h2 id="ai-polish-title">{title}</h2></div>
          <button aria-label="关闭 AI 润色" onClick={onClose} type="button">×</button>
        </div>
        <div className="studio-ai-chat">
          <div className="studio-ai-bubble studio-ai-bubble-assistant"><strong>原始内容</strong><p>{input || "当前没有可润色的内容。"}</p></div>
          {result ? <div className="studio-ai-bubble studio-ai-bubble-assistant"><strong>优化稿</strong><p>{result}</p></div> : <div className="studio-ai-bubble studio-ai-bubble-assistant">点击下方按钮，我会基于原始事实优化表达，不会虚构经历。</div>}
          {message ? <p className="studio-dialog-error" role="alert">{message}</p> : null}
        </div>
        <div className="studio-ai-composer">
          <div className="studio-ai-composer-footer">
            <label className="studio-ai-model-picker"><span>模型</span><select aria-label="选择大模型" value={model} onChange={(event) => setModel(event.target.value)}>{models.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
            <div className="studio-dialog-actions"><button className="button button-primary" disabled={loading || !input.trim()} onClick={() => void polish()} type="button">{loading ? "生成中…" : "开始润色"}</button><button className="button button-secondary" disabled={!result} onClick={() => onApply(result)} type="button">采用优化稿</button></div>
          </div>
        </div>
      </section>
    </div>
  );
}
