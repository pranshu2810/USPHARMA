import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { otpRequestSchema, readJsonWithLimit } from "@/lib/validators";
import { getRequestClientMeta } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { issueAuthToken } from "@/lib/tokens";
import { buildOtpVerificationEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";

const GENERIC_OTP_SENT =
  "If an eligible account matches that email address, a 6-digit verification code has been sent.";

export async function POST(request: Request) {
  const csrf = await verifyCsrfProtection(request);
  if (!csrf.ok) return csrf.response;

  const meta = await getRequestClientMeta();
  const ipLimit = await consumeRateLimit({
    key: `otp:req:ip:${meta.ipAddress || "unknown"}`,
    limit: 6,
    windowSeconds: 900,
    blockSeconds: 900,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
    );
  }

  const jsonBody = await readJsonWithLimit(request, 16384);
  if (!jsonBody.ok) {
    return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
  }
  const parsed = otpRequestSchema.safeParse(jsonBody.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Valid email is required." },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const emailLimit = await consumeRateLimit({
    key: `otp:req:email:${normalizedEmail}`,
    limit: 4,
    windowSeconds: 900,
    blockSeconds: 900,
  });
  if (!emailLimit.allowed) {
    return NextResponse.json({ message: GENERIC_OTP_SENT });
  }

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (user && user.isActive && user.status === "ACTIVE") {
    const ttlMinutes = 10;
    const issued = await issueAuthToken({
      userId: user.id,
      purpose: parsed.data.purpose,
      ttlMinutes,
      withOtp: true,
      maxAttempts: 5,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    const purposeLabel =
      parsed.data.purpose === "EMAIL_VERIFY"
        ? "Email Verification"
        : parsed.data.purpose === "PASSWORD_RESET"
        ? "Password Reset"
        : "Portal Sign-In";

    const emailPayload = buildOtpVerificationEmail({
      name: user.name,
      otp: issued.otp || "",
      purposeLabel,
      expiresMinutes: ttlMinutes,
    });

    await sendTransactionalEmail({
      to: user.email,
      subject: emailPayload.subject,
      html: emailPayload.html,
      text: emailPayload.text,
      idempotencyKey: `otp/${issued.id}`,
    });

    await logAudit({
      actorId: user.id,
      entityType: "User",
      entityId: user.id,
      action: "OTP_ISSUED",
      summary: `Issued ${parsed.data.purpose} OTP for ${user.email}`,
      ipAddress: meta.ipAddress,
    });
  }

  return NextResponse.json({ message: GENERIC_OTP_SENT });
}
