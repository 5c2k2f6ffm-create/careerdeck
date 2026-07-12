import { render, screen } from "@testing-library/react";
import { notFound } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import EditorPage from "@/app/editor/[id]/page";

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

describe("EditorPage", () => {
  it("shows the independent resume studio for a known demonstration resume", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    expect(screen.getByText("Resume Studio")).toBeInTheDocument();
    expect(screen.getByText("预览")).toBeInTheDocument();
    expect(screen.getByText("张同学")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "AI 优化" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "JD 匹配" })).toBeInTheDocument();
    expect(screen.getByText(/jd_match/)).toBeInTheDocument();
    expect(screen.queryByText(/阶段 1/)).not.toBeInTheDocument();
  });

  it("sends unknown resume ids to the not-found screen", async () => {
    await expect(
      EditorPage({
        params: Promise.resolve({ id: "missing" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");

    expect(notFound).toHaveBeenCalled();
  });
});
