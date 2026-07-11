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
  it("shows a read-only editor structure for a known demonstration resume", async () => {
    const page = await EditorPage({
      params: Promise.resolve({ id: "campus-internship" }),
    });

    render(page);

    expect(screen.getByText("内容结构")).toBeInTheDocument();
    expect(screen.getByText("简历预览")).toBeInTheDocument();
    expect(screen.getByText("只读结构预览")).toBeInTheDocument();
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
