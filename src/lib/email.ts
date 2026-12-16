import nodemailer from "nodemailer";
import { getEmailConfig, isProductionRuntime } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export interface SendEmailResult {
  delivered: boolean;
  provider: "resend" | "smtp" | "test" | "console";
  messageId?: string;
  error?: string;
}

export interface RecordedTestEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  createdAt: string;
}

const globalForOutbox = globalThis as unknown as {
  usaPharmaTestOutbox?: RecordedTestEmail[];
};

export function getTestEmailOutbox(): RecordedTestEmail[] {
  if (!globalForOutbox.usaPharmaTestOutbox) {
    globalForOutbox.usaPharmaTestOutbox = [];
  }
  return globalForOutbox.usaPharmaTestOutbox;
}

export function clearTestEmailOutbox(): void {
  globalForOutbox.usaPharmaTestOutbox = [];
}

export async function sendTransactionalEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const cfg = getEmailConfig();

  if (cfg.provider === "test") {
    const outbox = getTestEmailOutbox();
    outbox.push({
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
      createdAt: new Date().toISOString(),
    });
    return { delivered: true, provider: "test", messageId: `test-${outbox.length}` };
  }

  if (cfg.provider === "resend") {
    if (!cfg.resendApiKey) {
      logger.error("email_misconfigured", { provider: "resend", reason: "RESEND_API_KEY missing" });
      return { delivered: false, provider: "resend", error: "Resend API key is not configured." };
    }
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: cfg.from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
          reply_to: input.replyTo || cfg.replyTo,
        }),
      });
      const json = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!response.ok) {
        logger.error("email_delivery_failed", {
          provider: "resend",
          status: response.status,
          error: json.message || "Unknown Resend error",
        });
        return {
          delivered: false,
          provider: "resend",
          error: json.message || "Email provider rejected delivery.",
        };
      }
      logger.info("email_delivered", { provider: "resend", messageId: json.id, to: input.to });
      return { delivered: true, provider: "resend", messageId: json.id };
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Network error sending email";
      logger.error("email_delivery_exception", { provider: "resend", error: msg });
      return { delivered: false, provider: "resend", error: msg };
    }
  }

  if (cfg.provider === "smtp") {
    if (!cfg.smtpHost) {
      logger.error("email_misconfigured", { provider: "smtp", reason: "SMTP_HOST missing" });
      return { delivered: false, provider: "smtp", error: "SMTP host is not configured." };
    }
    try {
      const transporter = nodemailer.createTransport({
        host: cfg.smtpHost,
        port: cfg.smtpPort,
        secure: cfg.smtpSecure,
        auth: cfg.smtpUser ? { user: cfg.smtpUser, pass: cfg.smtpPass } : undefined,
      });
      const info = await transporter.sendMail({
        from: cfg.from,
        to: input.to,
        replyTo: input.replyTo || cfg.replyTo,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      logger.info("email_delivered", { provider: "smtp", messageId: info.messageId, to: input.to });
      return { delivered: true, provider: "smtp", messageId: info.messageId };
    } catch (error) {
      const msg = error instanceof Error ? error.message : "SMTP transport failure";
      logger.error("email_delivery_exception", { provider: "smtp", error: msg });
      return { delivered: false, provider: "smtp", error: msg };
    }
  }

  // Console fallback is permitted ONLY outside production
  if (isProductionRuntime()) {
    logger.error("email_provider_missing_in_production", { to: input.to, subject: input.subject });
    return {
      delivered: false,
      provider: "console",
      error: "Transactional email provider is not configured in production.",
    };
  }

  logger.info("email_dev_console_preview", {
    to: input.to,
    subject: input.subject,
  });
  return { delivered: true, provider: "console", messageId: `dev-${Date.now()}` };
}
