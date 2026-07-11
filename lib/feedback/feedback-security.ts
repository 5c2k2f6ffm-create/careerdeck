import { createHmac, randomBytes } from "node:crypto";

const lookupAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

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
