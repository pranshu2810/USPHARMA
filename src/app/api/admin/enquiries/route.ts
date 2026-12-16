import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const guard = await requireApiAuth(["enquiries:read"]);
  if (!guard.ok) return guard.response;

  const enquiries = await prisma.contactEnquiry.findMany({
    include: { product: { select: { id: true, name: true, slug: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ enquiries });
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth(["enquiries:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const { id, status, internalNotes } = body as {
      id?: string;
      status?: string;
      internalNotes?: string;
    };

    if (!id || !status || !["NEW", "IN_REVIEW", "RESPONDED", "CLOSED"].includes(status)) {
      return NextResponse.json({ error: "Valid enquiry id and status are required." }, { status: 400 });
    }

    const updated = await prisma.contactEnquiry.update({
      where: { id },
      data: {
        status,
        internalNotes: internalNotes ?? undefined,
        respondedAt: status === "RESPONDED" ? new Date() : undefined,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "ContactEnquiry",
      entityId: id,
      action: "UPDATE_STATUS",
      summary: `Marked enquiry from ${updated.name} as ${status}`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ enquiry: updated });
  } catch (error) {
    console.error("Update enquiry error:", error);
    return NextResponse.json({ error: "Unable to update enquiry." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await requireApiAuth(["enquiries:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const existing = await prisma.contactEnquiry.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });

    await prisma.contactEnquiry.delete({ where: { id } });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "ContactEnquiry",
      entityId: id,
      action: "DELETE",
      summary: `Deleted enquiry from ${existing.name} (${existing.subject})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Delete enquiry error:", error);
    return NextResponse.json({ error: "Unable to delete enquiry." }, { status: 500 });
  }
}
