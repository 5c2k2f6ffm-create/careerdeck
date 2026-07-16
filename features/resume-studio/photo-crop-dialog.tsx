"use client";

import { useState } from "react";
import Cropper, { type Area, type Point } from "react-easy-crop";

import type { ResumeStudioPhotoShape } from "@/features/resume-studio/types";

async function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = source;
  });
}

export async function createCroppedDataUrl(source: string, area: Area) {
  const image = await loadImage(source);
  const maxWidth = 600;
  const scale = Math.min(1, maxWidth / area.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("无法创建照片裁剪画布");
  context.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas.toDataURL("image/jpeg", 0.88);
}

export function PhotoCropDialog({
  cropImage = createCroppedDataUrl,
  imageSource,
  initialShape,
  onCancel,
  onConfirm,
}: {
  cropImage?: (source: string, area: Area) => Promise<string>;
  imageSource: string;
  initialShape: ResumeStudioPhotoShape;
  onCancel: () => void;
  onConfirm: (dataUrl: string, shape: ResumeStudioPhotoShape) => void;
}) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [shape, setShape] = useState(initialShape);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (!croppedArea) return;
    setBusy(true);
    setError("");
    try {
      onConfirm(await cropImage(imageSource, croppedArea), shape);
    } catch {
      setError("照片裁剪失败，请重新选择图片。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="studio-dialog-backdrop" role="presentation">
      <section className="studio-dialog studio-crop-dialog" role="dialog" aria-modal="true" aria-labelledby="crop-title">
        <div className="studio-dialog-heading"><div><p>照片编辑</p><h2 id="crop-title">裁剪简历照片</h2></div><button aria-label="关闭裁剪窗口" onClick={onCancel} type="button">×</button></div>
        <div className="studio-crop-stage">
          <Cropper
            aspect={shape === "circle" ? 1 : 25 / 35}
            crop={crop}
            cropShape={shape === "circle" ? "round" : "rect"}
            image={imageSource}
            onCropChange={setCrop}
            onCropComplete={(_, pixels) => setCroppedArea(pixels)}
            onZoomChange={setZoom}
            showGrid
            zoom={zoom}
          />
        </div>
        <div className="studio-crop-controls">
          <label><span>照片缩放</span><input aria-label="照片缩放" type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} /></label>
          <div className="studio-segmented" aria-label="裁剪比例"><button aria-pressed={shape === "circle"} onClick={() => setShape("circle")} type="button">圆形比例</button><button aria-pressed={shape === "id-photo"} aria-label="一寸照比例" onClick={() => setShape("id-photo")} type="button">一寸照</button></div>
        </div>
        {error ? <p className="studio-dialog-error">{error}</p> : null}
        <div className="studio-dialog-actions"><button aria-label="取消裁剪" onClick={onCancel} type="button">取消</button><button aria-label="确认裁剪" disabled={busy || !croppedArea} onClick={() => void confirm()} type="button">{busy ? "处理中" : "确认裁剪"}</button></div>
      </section>
    </div>
  );
}
