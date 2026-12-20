import nodemailer from "nodemailer";
import { Resend } from "resend";
import { getEmailConfig, isProductionRuntime } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  idempotencyKey?: string;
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
    const resend = new Resend(cfg.resendApiKey);
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const { data, error } = await resend.emails.send(
          {
            from: cfg.from,
            to: [input.to],
            subject: input.subject,
            html: input.html,
            text: input.text,
            replyTo: input.replyTo || cfg.replyTo,
          },
          input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : undefined
        );

        if (!error && data?.id) {
          logger.info("email_delivered", { provider: "resend", messageId: data.id, to: input.to });
          return { delivered: true, provider: "resend", messageId: data.id };
        }

        const statusCode = (error as { statusCode?: number | null } | null)?.statusCode ?? null;
        const retryAfterHeader = (error as { headers?: Record<string, string> } | null)?.headers?.[
          "retry-after"
        ];
        const isTransient = statusCode === 429 || (statusCode !== null && statusCode >= 500);
        const errorMsg = error?.message || "Email provider rejected delivery.";

        if (!isTransient || attempt === maxAttempts) {
          logger.error("email_delivery_failed", {
            provider: "resend",
            statusCode,
            attempt,
            error: errorMsg,
          });
          return { delivered: false, provider: "resend", error: errorMsg };
        }

        const retrySec = retryAfterHeader ? Number(retryAfterHeader) : 0;
        const delayMs =
          Number.isFinite(retrySec) && retrySec > 0
            ? Math.min(retrySec * 1000, 5000)
            : 400 * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Network error sending email";
        if (attempt === maxAttempts) {
          logger.error("email_delivery_exception", { provider: "resend", attempt, error: msg });
          return { delivered: false, provider: "resend", error: msg };
        }
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
    return { delivered: false, provider: "resend", error: "Email delivery exhausted retries." };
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
