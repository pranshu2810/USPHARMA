import crypto from "node:crypto";

const globalForSecrets = globalThis as unknown as {
  devAuthSecret?: string;
};

export type AppEnvironment = "development" | "staging" | "production" | "test";

export function getAppEnvironment(): AppEnvironment {
  const configured = (process.env.APP_ENV || process.env.NODE_ENV || "development").toLowerCase();
  if (configured === "production" || configured === "staging" || configured === "test") {
    return configured;
  }
  return "development";
}

export function isProductionRuntime(): boolean {
  return getAppEnvironment() === "production" && process.env.NEXT_PHASE !== "phase-production-build";
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function getAllowedOrigins(): string[] {
  const raw = process.env.ALLOWED_ORIGINS;
  if (raw && raw.trim().length > 0) {
    return raw
      .split(",")
      .map((item) => item.trim().replace(/\/$/, ""))
      .filter(Boolean);
  }
  const siteUrl = getSiteUrl();
  if (getAppEnvironment() === "development" || getAppEnvironment() === "test") {
    return Array.from(new Set([siteUrl, "http://localhost:3000", "http://127.0.0.1:3000"]));
  }
  return [siteUrl];
}

export function getAuthSecret(): string {
  const configured = process.env.AUTH_TOKEN_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (isProductionRuntime() && process.env.FORCE_STRICT_SECRETS === "true") {
    throw new Error("AUTH_TOKEN_SECRET must be set to at least 32 characters in production.");
  }
  if (!globalForSecrets.devAuthSecret) {
    // Ephemeral process-local secret for non-production / test execution only
    globalForSecrets.devAuthSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecrets.devAuthSecret;
}

export function getEmailConfig() {
  const resendApiKey = process.env.RESEND_API_KEY?.trim() || "";
  const smtpHost = process.env.SMTP_HOST?.trim() || "";
  const smtpPort = Number(process.env.SMTP_PORT || "587");
  const smtpSecure = process.env.SMTP_SECURE === "true" || smtpPort === 465;
  const smtpUser = process.env.SMTP_USER?.trim() || "";
  const smtpPass = process.env.SMTP_PASS?.trim() || "";
  const from = process.env.EMAIL_FROM?.trim() || "USA Pharma <noreply@mail.usapharma.org>";
  const replyTo = process.env.EMAIL_REPLY_TO?.trim() || "usapharma07@gmail.com";
  const adminAlertEmail = process.env.ADMIN_ALERT_EMAIL?.trim() || "usapharma07@gmail.com";

  let provider: "resend" | "smtp" | "test" | "console" = "console";
  const explicit = process.env.EMAIL_PROVIDER?.trim().toLowerCase();
  if (explicit === "test" || process.env.NODE_ENV === "test") {
    provider = "test";
  } else if (explicit === "resend" || (!explicit && resendApiKey)) {
    provider = "resend";
  } else if (explicit === "smtp" || (!explicit && smtpHost)) {
    provider = "smtp";
  }

  return {
    provider,
    resendApiKey,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    from,
    replyTo,
    adminAlertEmail,
  };
}
