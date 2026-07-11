import { createHmac, randomBytes } from "node:crypto";

const inviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const invitePattern = /^CD-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

function hasSequentialDigits(value: string) {
  return /0123|1234|2345|3456|4567|5678|6789/.test(value.replaceAll("-", ""));
}

function hasRepeatedGroup(value: string) {
  const [, first, second] = value.match(/^CD-([A-Z0-9]{4})-([A-Z0-9]{4})$/) ?? [];

  return Boolean(first && second && (first === second || /^(.)(\1){3}$/.test(first)));
}

export function normalizeInviteCode(input: string) {
  return input.trim().toUpperCase();
}

export function validateInviteCodeFormat(input: string) {
  const code = normalizeInviteCode(input);

  return invitePattern.test(code) && !hasSequentialDigits(code) && !hasRepeatedGroup(code);
}

function randomInviteSegment() {
  const bytes = randomBytes(4);

  return Array.from(bytes, (byte) => inviteAlphabet[byte % inviteAlphabet.length]).join("");
}

export function createInviteCode() {
  let code = "";

  do {
    code = `CD-${randomInviteSegment()}-${randomInviteSegment()}`;
  } while (!validateInviteCodeFormat(code));

  return code;
}

export function hashInviteCode(input: string, secret: string) {
  if (!secret) {
    throw new Error("Invite code hash secret is required.");
  }

  return `sha256:${createHmac("sha256", secret)
    .update(normalizeInviteCode(input))
    .digest("hex")}`;
}

export function safeInviteCodePreview(input: string) {
  const code = normalizeInviteCode(input);
  const tail = code.slice(-4);

  return `CD-****-${tail}`;
}
