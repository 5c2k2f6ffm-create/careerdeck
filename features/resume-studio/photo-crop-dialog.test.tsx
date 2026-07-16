import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PhotoCropDialog } from "@/features/resume-studio/photo-crop-dialog";

describe("PhotoCropDialog", () => {
  it("supports zoom, shape selection, cancel, and confirmed crop output", async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const cropImage = vi.fn(async () => "data:image/jpeg;base64,cropped");
    render(
      <PhotoCropDialog
        cropImage={cropImage}
        imageSource="data:image/png;base64,source"
        initialShape="circle"
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.change(screen.getByLabelText("照片缩放"), { target: { value: "1.8" } });
    fireEvent.click(screen.getByRole("button", { name: "一寸照比例" }));
    fireEvent.click(screen.getByRole("button", { name: "确认裁剪" }));

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(
      "data:image/jpeg;base64,cropped",
      "id-photo",
    ));
    expect(cropImage).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "取消裁剪" }));
    expect(onCancel).toHaveBeenCalled();
  });
});
