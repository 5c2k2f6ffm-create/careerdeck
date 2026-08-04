"use client";

export type DocumentExtractKind = "jd" | "resume";

export async function extractDocumentText(input: {
  file: File;
  kind: DocumentExtractKind;
  resumeId?: string;
}) {
  const formData = new FormData();
  formData.set("file", input.file);
  formData.set("kind", input.kind);
  formData.set("requestId", crypto.randomUUID());
  if (input.resumeId) formData.set("resumeId", input.resumeId);

  const response = await fetch("/api/ai/document-extract", {
    method: "POST",
    body: formData,
  });
  const body = (await response.json()) as { result?: string; message?: string };

  if (!response.ok || !body.result?.trim()) {
    throw new Error(body.message ?? "文件识别暂时不可用，请改用文本粘贴。");
  }

  return body.result.trim();
}

export function isSupportedExtractFile(file: File) {
  return file.type.startsWith("image/") || file.type === "application/pdf";
}
