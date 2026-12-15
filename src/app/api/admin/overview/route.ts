import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const guard = await requireApiAuth(["analytics:read", "products:read", "employees:read"]);
  if (!guard.ok) return guard.response;

  try {
    const todayKey = new Date().toISOString().slice(0, 10);
    const monthKey = new Date().toISOString().slice(0, 7);

    const [
      productsByStatus,
      publishedCount,
      employeesCount,
      doctorsCount,
      chemistsCount,
      territoriesCount,
      pendingVisitReports,
      approvedVisitReports,
      rejectedVisitReports,
      todayAttendanceCount,
      enquiriesByStatus,
      recentAudits,
      employeePerformanceRaw,
    ] = await Promise.all([
      prisma.product.groupBy({ by: ["approvalStatus"], _count: true }),
      prisma.product.count({ where: { approvalStatus: "APPROVED", isPublished: true } }),
      prisma.employeeProfile.count({ where: { isActive: true } }),
      prisma.doctorChemist.count({ where: { type: "DOCTOR", isActive: true } }),
      prisma.doctorChemist.count({ where: { type: { in: ["CHEMIST", "STOCKIST"] }, isActive: true } }),
      prisma.territory.count({ where: { isActive: true } }),
      prisma.visitReport.count({ where: { approvalStatus: "PENDING" } }),
      prisma.visitReport.count({ where: { approvalStatus: "APPROVED" } }),
      prisma.visitReport.count({ where: { approvalStatus: "REJECTED" } }),
      prisma.attendanceLog.count({ where: { dateKey: todayKey } }),
      prisma.contactEnquiry.groupBy({ by: ["status"], _count: true }),
      prisma.auditLog.findMany({
        take: 12,
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true, email: true, role: { select: { code: true } } } } },
      }),
      prisma.employeeProfile.findMany({
        where: { isActive: true },
        include: {
          user: { select: { name: true, employeeCode: true, email: true } },
          territory: { select: { name: true, code: true } },
          targets: { where: { monthKey }, take: 1 },
          visitReports: {
            select: { approvalStatus: true, visitDate: true },
          },
          assignments: {
            select: { status: true },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const employeePerformance = employeePerformanceRaw.map((emp) => {
      const approvedCount = emp.visitReports.filter((v) => v.approvalStatus === "APPROVED").length;
      const pendingCount = emp.visitReports.filter((v) => v.approvalStatus === "PENDING").length;
      const rejectedCount = emp.visitReports.filter((v) => v.approvalStatus === "REJECTED").length;
      const monthlyTarget = emp.targets[0]?.plannedVisitsTarget ?? emp.monthlyVisitTarget;
      const attainmentPct = monthlyTarget > 0 ? Math.round((approvedCount / monthlyTarget) * 100) : 0;

      return {
        id: emp.id,
        name: emp.user.name,
        employeeCode: emp.user.employeeCode,
        designation: emp.designation,
        territoryName: emp.territory?.name ?? "Unassigned",
        monthlyTarget,
        approvedVisits: approvedCount,
        pendingVisits: pendingCount,
        rejectedVisits: rejectedCount,
        assignedVisits: emp.assignments.length,
        attainmentPct,
      };
    });

    return NextResponse.json({
      kpis: {
        publishedProducts: publishedCount,
        productsByStatus,
        activeEmployees: employeesCount,
        activeDoctors: doctorsCount,
        activeChemists: chemistsCount,
        activeTerritories: territoriesCount,
        visitReports: {
          pending: pendingVisitReports,
          approved: approvedVisitReports,
          rejected: rejectedVisitReports,
        },
        todayAttendanceCount,
        enquiriesByStatus,
      },
      employeePerformance,
      recentAudits,
    });
  } catch (error) {
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Unable to load admin overview." }, { status: 500 });
  }
}
