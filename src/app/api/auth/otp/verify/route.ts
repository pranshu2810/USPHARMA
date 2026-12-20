import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { otpVerifySchema, readJsonWithLimit } from "@/lib/validators";
import { createUserSession, getRequestClientMeta, setSessionCookie } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { consumeAuthTokenByOtp } from "@/lib/tokens";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const csrf = await verifyCsrfProtection(request);
  if (!csrf.ok) return csrf.response;

  const meta = await getRequestClientMeta();
  const ipLimit = await consumeRateLimit({
    key: `otp:verify:ip:${meta.ipAddress || "unknown"}`,
    limit: 12,
    windowSeconds: 900,
    blockSeconds: 900,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP verification attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
    );
  }

  const jsonBody = await readJsonWithLimit(request, 16384);
  if (!jsonBody.ok) {
    return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
  }
  const parsed = otpVerifySchema.safeParse(jsonBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Valid email and 6-digit OTP are required." },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { role: true },
  });

  if (!user || !user.isActive || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "Invalid or expired verification code." }, { status: 400 });
  }

  const consumed = await consumeAuthTokenByOtp({
    userId: user.id,
    purpose: parsed.data.purpose,
    otp: parsed.data.otp,
  });
  if (!consumed.ok) {
    return NextResponse.json({ error: consumed.error }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      ...(parsed.data.purpose === "LOGIN_OTP" ? { lastLoginAt: new Date() } : {}),
    },
  });

  if (parsed.data.purpose === "LOGIN_OTP") {
    const { token, expiresAt } = await createUserSession(user.id, meta);
    await setSessionCookie(token, expiresAt);
  }

  await logAudit({
    actorId: user.id,
    entityType: "User",
    entityId: user.id,
    action: "OTP_VERIFIED",
    summary: `Verified ${parsed.data.purpose} OTP for ${user.email}`,
    ipAddress: meta.ipAddress,
  });

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      roleCode: user.role.code,
      roleName: user.role.name,
    },
  });
}
