import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { contactEnquirySchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = contactEnquirySchema.safeParse(body);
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
        email: data.email,
        phone: data.phone || null,
        organization: data.organization || null,
        enquiryType: data.enquiryType,
        productId: data.productId || null,
        subject: data.subject,
        message: data.message,
        status: "NEW",
      },
    });

    return NextResponse.json(
      {
        enquiry: { id: enquiry.id, status: enquiry.status, createdAt: enquiry.createdAt },
        message: "Thank you. Your enquiry has been logged for our team.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Enquiry submit error:", error);
    return NextResponse.json({ error: "Unable to submit enquiry." }, { status: 500 });
  }
}
