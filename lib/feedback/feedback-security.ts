import { createHmac, randomBytes } from "node:crypto";

const lookupAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const feedbackAttachmentMaxBytes = 4 * 1024 * 1024;
export const allowedFeedbackAttachmentTypes = ["image/png", "image/jpeg", "image/webp"] as const;

type FeedbackAttachmentInput = {
  fileName: string;
  fileType: string;
  fileSize: number;
};

const allowedFeedbackAttachmentExtensions = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export function createTicketNumber(now = new Date(), sequence = 1) {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  const paddedSequence = String(sequence).padStart(4, "0");

  return `FB-${year}${month}${day}-${paddedSequence}`;
}

export function createFeedbackLookupToken() {
  const bytes = randomBytes(12);

  return Array.from(bytes, (byte) => lookupAlphabet[byte % lookupAlphabet.length]).join("");
}

export function hashFeedbackLookupToken(token: string, secret: string) {
  return `sha256:${createHmac("sha256", secret).update(token).digest("hex")}`;
}

export function sanitizeFeedbackText(value: string) {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .trim();
}

export function validateFeedbackAttachment(input: FeedbackAttachmentInput | null | undefined) {
  if (!input) {
    return { ok: true as const };
  }

  const normalizedType = input.fileType.toLowerCase();
  const normalizedName = input.fileName.toLowerCase();
  const extension = normalizedName.includes(".")
    ? normalizedName.slice(normalizedName.lastIndexOf("."))
    : "";

  if (
    !allowedFeedbackAttachmentTypes.includes(
      normalizedType as (typeof allowedFeedbackAttachmentTypes)[number],
    ) ||
    !allowedFeedbackAttachmentExtensions.has(extension)
  ) {
    return { ok: false as const, error: "unsupported_file_type" as const };
  }

  if (!Number.isFinite(input.fileSize) || input.fileSize <= 0) {
    return { ok: false as const, error: "invalid_file_size" as const };
  }

  if (input.fileSize > feedbackAttachmentMaxBytes) {
    return { ok: false as const, error: "file_too_large" as const };
  }

  return { ok: true as const };
}
