import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { InviteCodeList } from "@/components/admin/invite-code-list";

describe("InviteCodeList", () => {
  it("lists active codes and lets the owner disable one", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ inviteCodes: [{ id: "code-1", codePreview: "CD-****", status: "active", remainingUses: 2, totalUses: 3 }] })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "邀请码已停用。" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ inviteCodes: [] })));
    vi.stubGlobal("fetch", fetchMock);

    render(<InviteCodeList />);

    expect(await screen.findByText(/CD-\*\*\*\*/)).toBeInTheDocument();
    screen.getByRole("button", { name: "停用" }).click();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("邀请码已停用。"));
    expect(fetchMock).toHaveBeenCalledWith("/api/admin/invite-codes", expect.objectContaining({ method: "PATCH" }));

    vi.unstubAllGlobals();
  });
});
