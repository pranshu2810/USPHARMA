import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { visitReportSubmitSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const guard = await requireApiAuth(["visits:self"], request);
  if (!guard.ok) return guard.response;

  const profileId = guard.auth.user.employeeProfileId;
  if (!profileId) {
    return NextResponse.json({ error: "Forbidden: employee profile required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = visitReportSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid visit report payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const partner = await prisma.doctorChemist.findUnique({ where: { id: d.doctorChemistId } });
    if (!partner) {
      return NextResponse.json({ error: "Doctor or chemist record not found." }, { status: 404 });
    }

    if (
      !d.assignmentId &&
      guard.auth.user.territoryId &&
      partner.territoryId &&
      partner.territoryId !== guard.auth.user.territoryId
    ) {
      return NextResponse.json(
        { error: "Selected doctor or chemist belongs to a different territory." },
        { status: 403 }
      );
    }

    if (d.assignmentId) {
      const assignment = await prisma.visitAssignment.findUnique({ where: { id: d.assignmentId } });
      if (!assignment || assignment.employeeId !== profileId) {
        return NextResponse.json({ error: "Visit assignment not found for your account." }, { status: 403 });
      }
      const existingReport = await prisma.visitReport.findUnique({
        where: { assignmentId: d.assignmentId },
      });
      if (existingReport) {
        return NextResponse.json(
          { error: "A visit report has already been submitted for this assignment." },
          { status: 409 }
        );
      }
    }

    const report = await prisma.$transaction(async (tx) => {
      const created = await tx.visitReport.create({
        data: {
          assignmentId: d.assignmentId || null,
          employeeId: profileId,
          doctorChemistId: partner.id,
          visitDate: new Date(d.visitDate),
          checkInTime: d.checkInTime || null,
          locationNote: d.locationNote || null,
          feedback: d.feedback,
          remarks: d.remarks || null,
          productsDetailed: JSON.stringify(d.productsDetailed),
          samplesGiven: d.samplesGiven || null,
          followUpDate: d.followUpDate ? new Date(d.followUpDate) : null,
          approvalStatus: "PENDING",
        },
        include: { doctorChemist: true },
      });

      if (d.assignmentId) {
        await tx.visitAssignment.update({
          where: { id: d.assignmentId },
          data: { status: "SUBMITTED" },
        });
      }

      return created;
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "VisitReport",
      entityId: report.id,
      action: "SUBMIT",
      summary: `Submitted visit report for ${partner.name} (pending admin approval)`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (error) {
    console.error("Submit visit report error:", error);
    return NextResponse.json({ error: "Unable to submit visit report." }, { status: 500 });
  }
}
