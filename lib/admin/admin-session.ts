import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import type { CareerDeckRole } from "@/lib/admin/admin-auth";

export type AdminSessionPayload = {
  adminUserId: string;
  role: Extract<CareerDeckRole, "admin" | "owner">;
  exp: number;
  deviceFingerprint?: string;
};

type CreateAdminSessionTokenInput = {
  adminUserId: string;
  role: Extract<CareerDeckRole, "admin" | "owner">;
  secret: string;
  expiresAt: Date;
  deviceFingerprint?: string;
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
  if (!process.env.CAREERDECK_ADMIN_DEVICE_CODE && (!process.env.CAREERDECK_OWNER_EMAIL || !process.env.CAREERDECK_OWNER_PASSWORD_HASH)) {
    return {
      enabled: false,
      reason: "Owner credentials are not configured.",
    };
  }

  return {
    enabled: true,
    reason: process.env.CAREERDECK_ADMIN_DEVICE_CODE ? "设备绑定码已配置。" : "Owner credentials are configured.",
  };
}

export async function createAdminSessionToken(input: CreateAdminSessionTokenInput) {
  const payload: AdminSessionPayload = {
    adminUserId: input.adminUserId,
    role: input.role,
    exp: input.expiresAt.getTime(),
    ...(input.deviceFingerprint ? { deviceFingerprint: input.deviceFingerprint } : {}),
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload, input.secret);

  return `${encodedPayload}.${signature}`;
}

export async function validateAdminSessionToken(
  token: string | undefined,
  secret: string,
  now = new Date(),
  deviceFingerprint?: string,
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

    if (payload.deviceFingerprint && deviceFingerprint && payload.deviceFingerprint !== deviceFingerprint) return null;

    return {
      adminUserId: payload.adminUserId,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export function getAdminDeviceFingerprint(headers: Headers) {
  const userAgent = headers.get("user-agent");
  const acceptLanguage = headers.get("accept-language");

  if (!userAgent || !acceptLanguage) {
    return undefined;
  }

  return createHash("sha256").update([userAgent, acceptLanguage].join("|")).digest("hex");
}
