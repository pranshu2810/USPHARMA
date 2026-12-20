import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema, readJsonWithLimit } from "@/lib/validators";
import {
  createUserSession,
  getRequestClientMeta,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { clearRateLimit, consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export async function POST(request: Request) {
  try {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf.response;

    const meta = await getRequestClientMeta();
    const ipKey = `login:ip:${meta.ipAddress || "unknown"}`;
    const ipLimit = await consumeRateLimit({
      key: ipKey,
      limit: 15,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const jsonBody = await readJsonWithLimit(request, 16384);
    if (!jsonBody.ok) {
      return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
    }
    const parsed = loginSchema.safeParse(jsonBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials payload" },
        { status: 400 }
      );
    }

    const identifier = parsed.data.identifier.trim();
    const normalizedId = identifier.toLowerCase();
    const idRateLimit = await consumeRateLimit({
      key: `login:id:${normalizedId}`,
      limit: 8,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!idRateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many failed attempts for this account. Try again later or reset your password." },
        {
          status: 429,
          headers: { "Retry-After": String(idRateLimit.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedId },
          { employeeCode: identifier.toUpperCase() },
          { employeeCode: identifier },
        ],
      },
      include: {
        role: true,
        employeeProfile: { include: { territory: true } },
      },
    });

    // Always run Argon2id verification even if user is null/invited to avoid timing user enumeration
    const check = await verifyPassword(parsed.data.password, user?.passwordHash);

    if (!user || !check.valid) {
      if (user) {
        const nextFailed = user.failedLoginAttempts + 1;
        const shouldLock = nextFailed >= MAX_FAILED_ATTEMPTS;
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: nextFailed,
            lockedUntil: shouldLock ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000) : user.lockedUntil,
          },
        });
      }
      logger.warn("auth_login_failed", { identifier: normalizedId, ipAddress: meta.ipAddress });
      return NextResponse.json(
        { error: "Invalid email/employee code or password." },
        { status: 401 }
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return NextResponse.json(
        { error: "Account temporarily locked due to repeated failed attempts. Please try again later or reset your password." },
        { status: 423 }
      );
    }

    if (user.status === "INVITED") {
      return NextResponse.json(
        { error: "Account pending activation. Please use the invitation link sent to your email." },
        { status: 403 }
      );
    }

    if (user.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Account is suspended. Contact your USA Pharma administrator." },
        { status: 403 }
      );
    }

    if (user.status === "DEACTIVATED" || !user.isActive) {
      return NextResponse.json(
        { error: "Account is deactivated. Contact your USA Pharma administrator." },
        { status: 403 }
      );
    }

    const upgradedHash = check.needsRehash ? await hashPassword(parsed.data.password) : undefined;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
        ...(upgradedHash ? { passwordHash: upgradedHash } : {}),
      },
    });

    await clearRateLimit(`login:id:${normalizedId}`);

    const { token, expiresAt } = await createUserSession(user.id, meta);
    await setSessionCookie(token, expiresAt);

    await logAudit({
      actorId: user.id,
      entityType: "User",
      entityId: user.id,
      action: "LOGIN",
      summary: `${user.name} (${user.role.code}) signed in`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        employeeCode: user.employeeCode,
        status: user.status,
        roleCode: user.role.code,
        roleName: user.role.name,
      },
    });
  } catch (error) {
    logger.error("auth_login_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to process sign-in request." }, { status: 500 });
  }
}
