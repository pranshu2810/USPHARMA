import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { visitAssignmentSchema, visitReportReviewSchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const guard = await requireApiAuth(["visits:assign", "visits:review", "analytics:read"]);
  if (!guard.ok) return guard.response;

  const [assignments, reports] = await Promise.all([
    prisma.visitAssignment.findMany({
      include: {
        employee: { include: { user: { select: { name: true, employeeCode: true } } } },
        doctorChemist: true,
        territory: true,
        visitReport: true,
      },
      orderBy: [{ assignedDate: "desc" }, { createdAt: "desc" }],
      take: 100,
    }),
    prisma.visitReport.findMany({
      include: {
        employee: {
          include: {
            user: { select: { name: true, employeeCode: true } },
            territory: { select: { name: true } },
          },
        },
        doctorChemist: true,
        reviewedBy: { select: { name: true, email: true } },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 100,
    }),
  ]);

  return NextResponse.json({ assignments, reports });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(["visits:assign"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = visitAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid visit assignment" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [employee, partner] = await Promise.all([
      prisma.employeeProfile.findUnique({ where: { id: d.employeeId }, include: { user: true } }),
      prisma.doctorChemist.findUnique({ where: { id: d.doctorChemistId } }),
    ]);

    if (!employee || !partner) {
      return NextResponse.json({ error: "Employee or Doctor/Chemist not found." }, { status: 404 });
    }

    const assignment = await prisma.visitAssignment.create({
      data: {
        employeeId: employee.id,
        doctorChemistId: partner.id,
        territoryId: d.territoryId || partner.territoryId || employee.territoryId,
        assignedDate: new Date(d.assignedDate),
        priority: d.priority,
        objective: d.objective || null,
        status: "PENDING",
        assignedById: guard.auth.user.id,
      },
      include: {
        employee: { include: { user: { select: { name: true, employeeCode: true } } } },
        doctorChemist: true,
        territory: true,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "VisitAssignment",
      entityId: assignment.id,
      action: "CREATE",
      summary: `Assigned ${partner.name} to ${employee.user.name}`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    console.error("Visit assignment error:", error);
    return NextResponse.json({ error: "Unable to create visit assignment." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth(["visits:review"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const { visitReportId, ...rest } = body as { visitReportId?: string; [k: string]: unknown };
    if (!visitReportId) {
      return NextResponse.json({ error: "visitReportId is required" }, { status: 400 });
    }

    const parsed = visitReportReviewSchema.safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review decision" },
        { status: 400 }
      );
    }

    const existing = await prisma.visitReport.findUnique({
      where: { id: visitReportId },
      include: { employee: { include: { user: true } }, doctorChemist: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Visit report not found." }, { status: 404 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const report = await tx.visitReport.update({
        where: { id: visitReportId },
        data: {
          approvalStatus: parsed.data.approvalStatus,
          reviewComment: parsed.data.reviewComment || null,
          reviewedById: guard.auth.user.id,
          reviewedAt: new Date(),
        },
      });

      if (existing.assignmentId) {
        await tx.visitAssignment.update({
          where: { id: existing.assignmentId },
          data: { status: parsed.data.approvalStatus },
        });
      }
      return report;
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "VisitReport",
      entityId: updated.id,
      action: parsed.data.approvalStatus,
      summary: `${parsed.data.approvalStatus} visit report by ${existing.employee.user.name} for ${existing.doctorChemist.name}`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ report: updated });
  } catch (error) {
    console.error("Visit review error:", error);
    return NextResponse.json({ error: "Unable to review visit report." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await requireApiAuth(["visits:assign", "visits:review"], request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get("assignmentId");
    const visitReportId = searchParams.get("visitReportId");
    const meta = await getRequestClientMeta();

    if (visitReportId) {
      const report = await prisma.visitReport.findUnique({
        where: { id: visitReportId },
        include: { employee: { include: { user: true } }, doctorChemist: true },
      });
      if (!report) return NextResponse.json({ error: "Visit report not found" }, { status: 404 });

      await prisma.$transaction(async (tx) => {
        await tx.visitReport.delete({ where: { id: visitReportId } });
        if (report.assignmentId) {
          await tx.visitAssignment.update({
            where: { id: report.assignmentId },
            data: { status: "PENDING" },
          });
        }
      });

      await logAudit({
        actorId: guard.auth.user.id,
        entityType: "VisitReport",
        entityId: visitReportId,
        action: "DELETE",
        summary: `Deleted visit report by ${report.employee.user.name} for ${report.doctorChemist.name}`,
        ipAddress: meta.ipAddress,
      });

      return NextResponse.json({ deleted: true, visitReportId });
    }

    if (assignmentId) {
      const assignment = await prisma.visitAssignment.findUnique({ where: { id: assignmentId } });
      if (!assignment) return NextResponse.json({ error: "Visit assignment not found" }, { status: 404 });

      await prisma.visitAssignment.delete({ where: { id: assignmentId } });
      await logAudit({
        actorId: guard.auth.user.id,
        entityType: "VisitAssignment",
        entityId: assignmentId,
        action: "DELETE",
        summary: `Deleted visit assignment ${assignmentId}`,
        ipAddress: meta.ipAddress,
      });
      return NextResponse.json({ deleted: true, assignmentId });
    }

    return NextResponse.json({ error: "assignmentId or visitReportId is required" }, { status: 400 });
  } catch (error) {
    console.error("Delete visit error:", error);
    return NextResponse.json({ error: "Unable to delete visit record." }, { status: 500 });
  }
}
