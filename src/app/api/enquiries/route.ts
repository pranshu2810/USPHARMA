import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactEnquirySchema, readJsonWithLimit } from "@/lib/validators";
import { getRequestClientMeta } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { verifyCsrfProtection } from "@/lib/csrf";
import { getEmailConfig } from "@/lib/env";
import { buildEnquiryAlertEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logger } from "@/lib/logger";

export async function POST(request: Request) {
  try {
    const csrf = await verifyCsrfProtection(request);
    if (!csrf.ok) return csrf.response;

    const meta = await getRequestClientMeta();
    const ipLimit = await consumeRateLimit({
      key: `enquiry:ip:${meta.ipAddress || "unknown"}`,
      limit: 8,
      windowSeconds: 900,
      blockSeconds: 900,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many enquiries submitted recently. Please try again later." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const jsonBody = await readJsonWithLimit(request, 32768);
    if (!jsonBody.ok) {
      return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
    }
    const parsed = contactEnquirySchema.safeParse(jsonBody.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please verify your enquiry details." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.productId) {
      const productExists = await prisma.product.findFirst({
        where: { id: data.productId, approvalStatus: "APPROVED", isPublished: true },
        select: { id: true },
      });
      if (!productExists) {
        return NextResponse.json({ error: "Referenced product was not found." }, { status: 400 });
      }
    }

    const enquiry = await prisma.contactEnquiry.create({
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        phone: data.phone || null,
        organization: data.organization || null,
        enquiryType: data.enquiryType,
        productId: data.productId || null,
        subject: data.subject,
        message: data.message,
        status: "NEW",
      },
    });

    const emailCfg = getEmailConfig();
    const alertEmail = buildEnquiryAlertEmail({
      enquiryId: enquiry.id,
      name: enquiry.name,
      email: enquiry.email,
      phone: enquiry.phone,
      organization: enquiry.organization,
      enquiryType: enquiry.enquiryType,
      subject: enquiry.subject,
      message: enquiry.message,
    });
    await sendTransactionalEmail({
      to: emailCfg.adminAlertEmail,
      subject: alertEmail.subject,
      html: alertEmail.html,
      text: alertEmail.text,
      replyTo: enquiry.email,
    });

    return NextResponse.json(
      {
        enquiry: { id: enquiry.id, status: enquiry.status, createdAt: enquiry.createdAt },
        message: "Thank you. Your enquiry has been logged for our team.",
      },
      { status: 201 }
    );
  } catch (error) {
    logger.error("enquiry_submit_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to submit enquiry." }, { status: 500 });
  }
}
