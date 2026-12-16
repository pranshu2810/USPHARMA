import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getAuthSecret } from "@/lib/env";

export type AuthTokenPurpose =
  | "ACCOUNT_INVITE"
  | "EMAIL_VERIFY"
  | "PASSWORD_RESET"
  | "LOGIN_OTP";

function hmacHash(value: string): string {
  return crypto.createHmac("sha256", getAuthSecret()).update(value).digest("hex");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function issueAuthToken(input: {
  userId: string;
  purpose: AuthTokenPurpose;
  ttlMinutes: number;
  withOtp?: boolean;
  maxAttempts?: number;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{
  id: string;
  rawToken: string;
  otp: string | null;
  expiresAt: Date;
}> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + input.ttlMinutes * 60 * 1000);
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hmacHash(`tok:${input.purpose}:${rawToken}`);

  const otp = input.withOtp ? String(crypto.randomInt(100000, 1000000)) : null;
  const otpHash = otp ? hmacHash(`otp:${input.userId}:${input.purpose}:${otp}`) : null;

  const created = await prisma.$transaction(async (tx) => {
    // Invalidate all previously active tokens for this user + purpose so tokens remain single-active
    await tx.authToken.updateMany({
      where: {
        userId: input.userId,
        purpose: input.purpose,
        usedAt: null,
      },
      data: { usedAt: now },
    });

    return tx.authToken.create({
      data: {
        userId: input.userId,
        purpose: input.purpose,
        tokenHash,
        otpHash,
        maxAttempts: input.maxAttempts ?? 5,
        expiresAt,
        ipAddress: input.ipAddress?.slice(0, 100) ?? null,
        userAgent: input.userAgent?.slice(0, 300) ?? null,
      },
    });
  });

  return {
    id: created.id,
    rawToken,
    otp,
    expiresAt,
  };
}

export async function inspectRawToken(input: {
  rawToken: string;
  purpose: AuthTokenPurpose;
}): Promise<{ valid: boolean; userId?: string; email?: string; name?: string; employeeCode?: string | null }> {
  const tokenHash = hmacHash(`tok:${input.purpose}:${input.rawToken.trim()}`);
  const record = await prisma.authToken.findUnique({
    where: { tokenHash },
    include: {
      user: { select: { id: true, email: true, name: true, employeeCode: true, status: true } },
    },
  });

  if (!record) return { valid: false };
  if (record.purpose !== input.purpose) return { valid: false };
  if (record.usedAt !== null) return { valid: false };
  if (record.expiresAt <= new Date()) return { valid: false };
  if (record.attempts >= record.maxAttempts) return { valid: false };

  return {
    valid: true,
    userId: record.user.id,
    email: record.user.email,
    name: record.user.name,
    employeeCode: record.user.employeeCode,
  };
}

export async function consumeAuthTokenByRawToken(input: {
  rawToken: string;
  purpose: AuthTokenPurpose;
}): Promise<{ ok: true; userId: string; tokenId: string } | { ok: false; error: string }> {
  const now = new Date();
  const tokenHash = hmacHash(`tok:${input.purpose}:${input.rawToken.trim()}`);

  return prisma.$transaction(async (tx) => {
    const record = await tx.authToken.findUnique({ where: { tokenHash } });
    if (!record || record.purpose !== input.purpose) {
      return { ok: false, error: "Invalid or expired verification link." };
    }
    if (record.usedAt !== null) {
      return { ok: false, error: "This verification link has already been used." };
    }
    if (record.expiresAt <= now) {
      return { ok: false, error: "This verification link has expired. Please request a new one." };
    }
    if (record.attempts >= record.maxAttempts) {
      return { ok: false, error: "Verification limit exceeded. Please request a new token." };
    }

    const updated = await tx.authToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    });
    if (updated.count !== 1) {
      return { ok: false, error: "This verification link has already been consumed." };
    }

    return { ok: true, userId: record.userId, tokenId: record.id };
  });
}

export async function consumeAuthTokenByOtp(input: {
  userId: string;
  purpose: AuthTokenPurpose;
  otp: string;
}): Promise<{ ok: true; userId: string; tokenId: string } | { ok: false; error: string }> {
  const now = new Date();
  const cleanOtp = input.otp.trim();
  const candidateHash = hmacHash(`otp:${input.userId}:${input.purpose}:${cleanOtp}`);

  return prisma.$transaction(async (tx) => {
    const record = await tx.authToken.findFirst({
      where: {
        userId: input.userId,
        purpose: input.purpose,
        usedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!record || !record.otpHash) {
      return { ok: false, error: "Invalid or expired verification OTP." };
    }

    if (record.attempts >= record.maxAttempts) {
      await tx.authToken.update({ where: { id: record.id }, data: { usedAt: now } });
      return { ok: false, error: "Maximum OTP attempts reached. Request a new code." };
    }

    if (!timingSafeHexEqual(candidateHash, record.otpHash)) {
      const nextAttempts = record.attempts + 1;
      await tx.authToken.update({
        where: { id: record.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= record.maxAttempts ? { usedAt: now } : {}),
        },
      });
      return { ok: false, error: "Invalid verification OTP." };
    }

    const updated = await tx.authToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    });
    if (updated.count !== 1) {
      return { ok: false, error: "This OTP has already been used." };
    }

    return { ok: true, userId: record.userId, tokenId: record.id };
  });
}
