import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import FeedbackPage from "@/app/feedback/page";

describe("FeedbackPage", () => {
  it("shows the student feedback form without exposing other student tickets", () => {
    render(<FeedbackPage />);

    expect(screen.getByRole("heading", { name: "提交反馈" })).toBeInTheDocument();
    expect(screen.getByLabelText("反馈类型")).toBeInTheDocument();
    expect(screen.getByLabelText("标题")).toBeInTheDocument();
    expect(screen.getByLabelText("内容")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "提交反馈" })).toBeInTheDocument();
    expect(screen.queryByText(/管理员内部备注/)).not.toBeInTheDocument();
  });
});
