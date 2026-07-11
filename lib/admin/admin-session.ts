import { createHmac, timingSafeEqual } from "node:crypto";

import type { CareerDeckRole } from "@/lib/admin/admin-auth";

export type AdminSessionPayload = {
  adminUserId: string;
  role: Extract<CareerDeckRole, "admin" | "owner">;
  exp: number;
};

type CreateAdminSessionTokenInput = {
  adminUserId: string;
  role: Extract<CareerDeckRole, "admin" | "owner">;
  secret: string;
  expiresAt: Date;
};

function base64UrlEncode(value: string) {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function secureCompare(first: string, second: string) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);

  return firstBuffer.length === secondBuffer.length && timingSafeEqual(firstBuffer, secondBuffer);
}

export function getAdminLoginMode() {
  if (!process.env.CAREERDECK_OWNER_EMAIL || !process.env.CAREERDECK_OWNER_PASSWORD_HASH) {
    return {
      enabled: false,
      reason: "Owner credentials are not configured.",
    };
  }

  return {
    enabled: true,
    reason: "Owner credentials are configured.",
  };
}

export async function createAdminSessionToken(input: CreateAdminSessionTokenInput) {
  const payload: AdminSessionPayload = {
    adminUserId: input.adminUserId,
    role: input.role,
    exp: input.expiresAt.getTime(),
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload, input.secret);

  return `${encodedPayload}.${signature}`;
}

export async function validateAdminSessionToken(
  token: string | undefined,
  secret: string,
  now = new Date(),
) {
  if (!token || !secret) {
    return null;
  }

  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature || !secureCompare(signature, sign(encodedPayload, secret))) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as AdminSessionPayload;

    if (!["admin", "owner"].includes(payload.role) || payload.exp <= now.getTime()) {
      return null;
    }

    return {
      adminUserId: payload.adminUserId,
      role: payload.role,
    };
  } catch {
    return null;
  }
}
