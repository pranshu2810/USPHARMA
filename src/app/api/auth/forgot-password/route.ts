import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { forgotPasswordSchema, readJsonWithLimit } from "@/lib/validators";
import { getRequestClientMeta } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { issueAuthToken } from "@/lib/tokens";
import { getSiteUrl } from "@/lib/env";
import { buildPasswordResetEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

const GENERIC_RESPONSE_MESSAGE =
  "If an active account exists for this email address, password reset instructions and a 6-digit verification code have been sent.";

export async function POST(request: Request) {
  try {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf.response;

    const meta = await getRequestClientMeta();
    const ipLimit = await consumeRateLimit({
      key: `forgot:ip:${meta.ipAddress || "unknown"}`,
      limit: 6,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many password reset requests. Please try again later." },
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
    const parsed = forgotPasswordSchema.safeParse(jsonBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Valid email address is required." },
        { status: 400 }
      );
    }

    const normalizedEmail = parsed.data.email.trim().toLowerCase();
    const emailLimit = await consumeRateLimit({
      key: `forgot:email:${normalizedEmail}`,
      limit: 4,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!emailLimit.allowed) {
      // Return generic 200 without sending email to prevent timing/enumeration
      return NextResponse.json({ message: GENERIC_RESPONSE_MESSAGE });
    }

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    if (user && user.isActive && user.status === "ACTIVE") {
      const ttlMinutes = 15;
      const issued = await issueAuthToken({
        userId: user.id,
        purpose: "PASSWORD_RESET",
        ttlMinutes,
        withOtp: true,
        maxAttempts: 5,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      const resetUrl = `${getSiteUrl()}/reset-password?token=${encodeURIComponent(issued.rawToken)}`;
      const emailPayload = buildPasswordResetEmail({
        name: user.name,
        resetUrl,
        otp: issued.otp || "",
        expiresMinutes: ttlMinutes,
      });

      await sendTransactionalEmail({
        to: user.email,
        subject: emailPayload.subject,
        html: emailPayload.html,
        text: emailPayload.text,
        idempotencyKey: `password-reset/${issued.id}`,
      });

      await logAudit({
        actorId: user.id,
        entityType: "User",
        entityId: user.id,
        action: "PASSWORD_RESET_REQUESTED",
        summary: `Issued password reset link and OTP for ${user.email}`,
        ipAddress: meta.ipAddress,
      });
    }

    return NextResponse.json({ message: GENERIC_RESPONSE_MESSAGE });
  } catch (error) {
    logger.error("forgot_password_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to process password reset request." }, { status: 500 });
  }
}
