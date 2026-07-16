import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AiPolishDialog } from "@/features/resume-studio/ai-polish-dialog";

describe("AiPolishDialog", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows a comparison and applies only after explicit confirmation", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      result: "优化后的结果导向表达",
      remainingUses: 2,
    }), { status: 200, headers: { "Content-Type": "application/json" } })));
    const onApply = vi.fn();
    render(<AiPolishDialog input="原始描述" onApply={onApply} onClose={vi.fn()} resumeId="resume-1" />);

    fireEvent.click(screen.getByRole("button", { name: "开始 AI 润色" }));
    await screen.findByText("优化后的结果导向表达");
    expect(onApply).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "采用优化稿" }));
    expect(onApply).toHaveBeenCalledWith("优化后的结果导向表达");
  });

  it("keeps provider errors readable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      message: "AI 服务尚未配置，请联系管理员。",
    }), { status: 503, headers: { "Content-Type": "application/json" } })));
    render(<AiPolishDialog input="原始描述" onApply={vi.fn()} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "开始 AI 润色" }));
    await waitFor(() => expect(screen.getByText("AI 服务尚未配置，请联系管理员。")).toBeInTheDocument());
  });
});
