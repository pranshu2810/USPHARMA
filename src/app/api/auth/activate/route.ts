import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { activateAccountSchema, readJsonWithLimit } from "@/lib/validators";
import { getRequestClientMeta, hashPassword } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { consumeAuthTokenByOtp, consumeAuthTokenByRawToken, inspectRawToken } from "@/lib/tokens";
import { buildAccountStatusEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("token") || "";
  if (rawToken.length < 20) {
    return NextResponse.json({ valid: false });
  }
  const result = await inspectRawToken({ rawToken, purpose: "ACCOUNT_INVITE" });
  return NextResponse.json({
    valid: result.valid,
    ...(result.valid
      ? { email: result.email, name: result.name, employeeCode: result.employeeCode }
      : {}),
  });
}

export async function POST(request: Request) {
  try {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf.response;

    const meta = await getRequestClientMeta();
    const ipLimit = await consumeRateLimit({
      key: `activate:ip:${meta.ipAddress || "unknown"}`,
      limit: 10,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many activation attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const jsonBody = await readJsonWithLimit(request, 16384);
    if (!jsonBody.ok) {
      return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
    }
    const parsed = activateAccountSchema.safeParse(jsonBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid account activation request." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let userId: string;

    if (d.token) {
      const consumed = await consumeAuthTokenByRawToken({
        rawToken: d.token,
        purpose: "ACCOUNT_INVITE",
      });
      if (!consumed.ok) {
        return NextResponse.json({ error: consumed.error }, { status: 400 });
      }
      userId = consumed.userId;
    } else if (d.email && d.otp) {
      const targetUser = await prisma.user.findUnique({
        where: { email: d.email.trim().toLowerCase() },
      });
      if (!targetUser || targetUser.status === "SUSPENDED" || targetUser.status === "DEACTIVATED") {
        return NextResponse.json({ error: "Invalid or expired activation OTP." }, { status: 400 });
      }
      const consumed = await consumeAuthTokenByOtp({
        userId: targetUser.id,
        purpose: "ACCOUNT_INVITE",
        otp: d.otp,
      });
      if (!consumed.ok) {
        return NextResponse.json({ error: consumed.error }, { status: 400 });
      }
      userId = consumed.userId;
    } else {
      return NextResponse.json({ error: "Invitation token or email with OTP is required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { employeeProfile: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }
    if (user.status === "SUSPENDED" || user.status === "DEACTIVATED") {
      return NextResponse.json(
        { error: "This account has been suspended or deactivated by an administrator." },
        { status: 403 }
      );
    }

    const passwordHash = await hashPassword(d.password);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          passwordHash,
          status: "ACTIVE",
          isActive: true,
          emailVerifiedAt: now,
          activatedAt: now,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
      if (user.employeeProfile) {
        await tx.employeeProfile.update({
          where: { id: user.employeeProfile.id },
          data: { isActive: true },
        });
      }
    });

    const confirmation = buildAccountStatusEmail({ name: user.name, status: "ACTIVE" });
    await sendTransactionalEmail({
      to: user.email,
      subject: confirmation.subject,
      html: confirmation.html,
      text: confirmation.text,
    });

    await logAudit({
      actorId: user.id,
      entityType: "User",
      entityId: user.id,
      action: "ACCOUNT_ACTIVATED",
      summary: `${user.name} (${user.email}) activated their account via email verification`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({
      ok: true,
      message: "Account activated successfully. You may now sign in.",
    });
  } catch (error) {
    logger.error("account_activate_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to activate account." }, { status: 500 });
  }
}
