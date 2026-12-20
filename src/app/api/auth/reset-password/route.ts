import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resetPasswordSchema, readJsonWithLimit } from "@/lib/validators";
import { getRequestClientMeta, hashPassword, revokeAllUserSessions } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { consumeAuthTokenByOtp, consumeAuthTokenByRawToken, inspectRawToken } from "@/lib/tokens";
import { buildPasswordChangedEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("token") || "";
  if (rawToken.length < 20) {
    return NextResponse.json({ valid: false });
  }
  const result = await inspectRawToken({ rawToken, purpose: "PASSWORD_RESET" });
  return NextResponse.json({
    valid: result.valid,
    ...(result.valid ? { email: result.email, name: result.name } : {}),
  });
}

export async function POST(request: Request) {
  try {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf.response;

    const meta = await getRequestClientMeta();
    const ipLimit = await consumeRateLimit({
      key: `reset:ip:${meta.ipAddress || "unknown"}`,
      limit: 10,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many reset attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const jsonBody = await readJsonWithLimit(request, 16384);
    if (!jsonBody.ok) {
      return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
    }
    const parsed = resetPasswordSchema.safeParse(jsonBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reset password input." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let userId: string;

    if (d.token) {
      const consumed = await consumeAuthTokenByRawToken({
        rawToken: d.token,
        purpose: "PASSWORD_RESET",
      });
      if (!consumed.ok) {
        return NextResponse.json({ error: consumed.error }, { status: 400 });
      }
      userId = consumed.userId;
    } else if (d.email && d.otp) {
      const targetUser = await prisma.user.findUnique({
        where: { email: d.email.trim().toLowerCase() },
      });
      if (!targetUser || !targetUser.isActive || targetUser.status !== "ACTIVE") {
        return NextResponse.json({ error: "Invalid or expired verification OTP." }, { status: 400 });
      }
      const consumed = await consumeAuthTokenByOtp({
        userId: targetUser.id,
        purpose: "PASSWORD_RESET",
        otp: d.otp,
      });
      if (!consumed.ok) {
        return NextResponse.json({ error: consumed.error }, { status: 400 });
      }
      userId = consumed.userId;
    } else {
      return NextResponse.json({ error: "Reset token or email with OTP is required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive || user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Account is not eligible for password reset." }, { status: 403 });
    }

    const newHash = await hashPassword(d.newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
      },
    });

    await revokeAllUserSessions(user.id);

    const notice = buildPasswordChangedEmail({ name: user.name, ipAddress: meta.ipAddress });
    await sendTransactionalEmail({
      to: user.email,
      subject: notice.subject,
      html: notice.html,
      text: notice.text,
    });

    await logAudit({
      actorId: user.id,
      entityType: "User",
      entityId: user.id,
      action: "PASSWORD_RESET_COMPLETED",
      summary: `${user.name} completed password reset (all sessions revoked)`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated successfully. You can now sign in with your new password.",
    });
  } catch (error) {
    logger.error("reset_password_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to reset password." }, { status: 500 });
  }
}
