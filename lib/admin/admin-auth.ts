import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

export const adminCookieName = "careerdeck_admin_session";

export type CareerDeckRole = "student" | "admin" | "owner";

const scryptAsync = promisify(scrypt);
const keyLength = 64;

export function canAccessAdmin(role: CareerDeckRole) {
  return role === "admin" || role === "owner";
}

export function canBulkGenerateInviteCodes(role: CareerDeckRole) {
  return role === "owner";
}

export function canModifySystemAiSettings(role: CareerDeckRole) {
  return role === "owner";
}

export async function createPasswordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, keyLength)) as Buffer;

  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [scheme, salt, key] = storedHash.split(":");

  if (scheme !== "scrypt" || !salt || !key) {
    return false;
  }

  const expected = Buffer.from(key, "hex");
  const actual = (await scryptAsync(password, salt, expected.length)) as Buffer;

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function safeOpenAiKeyStatus(apiKey: string | undefined) {
  return { configured: Boolean(apiKey) };
}
