import crypto from "node:crypto";
import { hash as argon2Hash, verify as argon2Verify } from "@node-rs/argon2";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasAnyPermission, parsePermissions, type Permission } from "@/lib/permissions";
import { getAppEnvironment } from "@/lib/env";
import { verifyCsrfProtection } from "@/lib/csrf";

const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "usa_pharma_session";
const SESSION_TTL_HOURS = Number(process.env.SESSION_TTL_HOURS || "24");

const ARGON2_OPTIONS = {
  algorithm: 2 as const, // Argon2id
  memoryCost: 19456, // 19 MiB (OWASP minimum recommended for Argon2id)
  timeCost: 2,
  parallelism: 1,
};

// Dummy Argon2id hash used to keep timing consistent when user does not exist or has no password yet
const DUMMY_ARGON2_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHR2YWx1ZTEyMw$8L2F9x8sY2xM3kP9nW4qR6tY8vZ1bC3dE5fG7hJ9kL0";

export async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (!storedHash) {
    await argon2Verify(DUMMY_ARGON2_HASH, password).catch(() => false);
    return { valid: false, needsRehash: false };
  }

  if (storedHash.startsWith("$argon2")) {
    try {
      const valid = await argon2Verify(storedHash, password);
      return { valid, needsRehash: false };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  // Backward-compatible verification for legacy scrypt hashes (auto-rehashed on login)
  const parts = storedHash.split("$");
  if (parts.length === 3 && parts[0] === "scrypt") {
    const [, salt, expectedHex] = parts;
    if (!salt || !expectedHex) return { valid: false, needsRehash: false };
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return { valid: false, needsRehash: false };
    const valid = crypto.timingSafeEqual(derived, expected);
    return { valid, needsRehash: valid };
  }

  return { valid: false, needsRehash: false };
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface AuthSessionUser {
  id: string;
  email: string;
  employeeCode: string | null;
  name: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | null;
  roleCode: string;
  roleName: string;
  permissions: string[];
  employeeProfileId: string | null;
  territoryId: string | null;
  territoryName: string | null;
  designation: string | null;
}

export interface AuthContext {
  sessionId: string;
  user: AuthSessionUser;
}

export async function createUserSession(
  userId: string,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      expiresAt,
      userAgent: meta?.userAgent?.slice(0, 300) ?? null,
      ipAddress: meta?.ipAddress?.slice(0, 100) ?? null,
    },
  });

  return { token, expiresAt };
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.$transaction([
    prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: userId },
      data: { tokenVersion: { increment: 1 } },
    }),
  ]);
}

export async function getRequestClientMeta(): Promise<{ userAgent: string | null; ipAddress: string | null }> {
  try {
    const hdrs = await headers();
    const userAgent = hdrs.get("user-agent");
    const forwarded = hdrs.get("x-forwarded-for");
    const ipAddress = forwarded ? forwarded.split(",")[0]?.trim() ?? null : hdrs.get("x-real-ip");
    return { userAgent, ipAddress };
  } catch {
    return { userAgent: null, ipAddress: null };
  }
}

export async function getSessionFromToken(rawToken: string | undefined | null): Promise<AuthContext | null> {
  if (!rawToken || rawToken.length < 20) return null;
  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          role: true,
          employeeProfile: {
            include: {
              territory: true,
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  if (session.revokedAt !== null) return null;
  if (session.expiresAt <= new Date()) return null;
  if (!session.user.isActive || session.user.status !== "ACTIVE") return null;

  return {
    sessionId: session.id,
    user: {
      id: session.user.id,
      email: session.user.email,
      employeeCode: session.user.employeeCode,
      name: session.user.name,
      phone: session.user.phone,
      status: session.user.status,
      emailVerifiedAt: session.user.emailVerifiedAt?.toISOString() ?? null,
      roleCode: session.user.role.code,
      roleName: session.user.role.name,
      permissions: parsePermissions(session.user.role.permissions),
      employeeProfileId: session.user.employeeProfile?.id ?? null,
      territoryId: session.user.employeeProfile?.territoryId ?? null,
      territoryName: session.user.employeeProfile?.territory?.name ?? null,
      designation: session.user.employeeProfile?.designation ?? null,
    },
  };
}

export async function getCurrentSession(): Promise<AuthContext | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(token);
}

async function isHttpsRequest(): Promise<boolean> {
  if (process.env.FORCE_SECURE_COOKIES === "true") return true;
  if (getAppEnvironment() === "production" && process.env.FORCE_INSECURE_LOCAL_COOKIES !== "true") {
    return true;
  }
  try {
    const hdrs = await headers();
    const proto = hdrs.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0]?.trim() === "https";
    const origin = hdrs.get("origin") || hdrs.get("referer");
    if (origin) return origin.startsWith("https://");
  } catch {
    // fallback below
  }
  return false;
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const secure = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 0,
  });
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const tokenHash = hashSessionToken(token);
    await prisma.session.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  await clearSessionCookie();
}

export async function requireApiAuth(
  requiredAny?: (Permission | string)[],
  request?: Request
): Promise<{ ok: true; auth: AuthContext } | { ok: false; response: NextResponse }> {
  if (request && ["POST", "PUT", "PATCH", "DELETE"].includes(request.method.toUpperCase())) {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf;
  }

  const auth = await getCurrentSession();
  if (!auth) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (auth.user.status !== "ACTIVE") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Account is not active" }, { status: 403 }),
    };
  }
  if (requiredAny && requiredAny.length > 0 && !hasAnyPermission(auth.user.permissions, requiredAny)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden: insufficient permissions" }, { status: 403 }),
    };
  }
  return { ok: true, auth };
}
