import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function GET() {
  const guard = await requireApiAuth(["visits:self"]);
  if (!guard.ok) return guard.response;

  const profileId = guard.auth.user.employeeProfileId;
  if (!profileId) {
    return NextResponse.json(
      { error: "Forbidden: employee profile required for field portal endpoints." },
      { status: 403 }
    );
  }

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthKey = now.toISOString().slice(0, 7);

  const [profile, assignments, reports, todayAttendance, monthTarget, territoryPartners, approvedProducts] =
    await Promise.all([
      prisma.employeeProfile.findUnique({
        where: { id: profileId },
        include: { territory: true, user: { select: { name: true, email: true, employeeCode: true } } },
      }),
      prisma.visitAssignment.findMany({
        where: { employeeId: profileId },
        include: { doctorChemist: true, territory: true, visitReport: true },
        orderBy: [{ assignedDate: "desc" }, { priority: "asc" }],
        take: 50,
      }),
      prisma.visitReport.findMany({
        where: { employeeId: profileId },
        include: { doctorChemist: true, reviewedBy: { select: { name: true } } },
        orderBy: [{ visitDate: "desc" }, { createdAt: "desc" }],
        take: 50,
      }),
      prisma.attendanceLog.findUnique({
        where: { employeeId_dateKey: { employeeId: profileId, dateKey: todayKey } },
      }),
      prisma.employeeTarget.findUnique({
        where: { employeeId_monthKey: { employeeId: profileId, monthKey } },
      }),
      prisma.doctorChemist.findMany({
        where: profileId
          ? {
              isActive: true,
              OR: [
                ...(guard.auth.user.territoryId ? [{ territoryId: guard.auth.user.territoryId }] : []),
                { assignments: { some: { employeeId: profileId } } },
              ],
            }
          : { isActive: true },
        orderBy: { name: "asc" },
      }),
      prisma.product.findMany({
        where: { approvalStatus: "APPROVED", isPublished: true },
        select: { id: true, name: true, dosageForm: true },
        orderBy: { name: "asc" },
      }),
    ]);

  // CRITICAL BUSINESS RULE: Only APPROVED visit reports count toward approved performance metrics.
  const approvedReports = reports.filter((r) => r.approvalStatus === "APPROVED");
  const pendingReports = reports.filter((r) => r.approvalStatus === "PENDING");
  const rejectedReports = reports.filter((r) => r.approvalStatus === "REJECTED");

  const approvedToday = approvedReports.filter(
    (r) => r.visitDate.toISOString().slice(0, 10) === todayKey
  ).length;
  const approvedThisMonth = approvedReports.filter(
    (r) => r.visitDate.toISOString().slice(0, 7) === monthKey
  ).length;

  const monthlyGoal = monthTarget?.plannedVisitsTarget ?? profile?.monthlyVisitTarget ?? 160;
  const dailyGoal = profile?.dailyVisitTarget ?? 8;

  return NextResponse.json({
    profile,
    todayAttendance,
    performance: {
      dailyTarget: dailyGoal,
      monthlyTarget: monthlyGoal,
      approvedToday,
      approvedThisMonth,
      approvedTotal: approvedReports.length,
      pendingCount: pendingReports.length,
      rejectedCount: rejectedReports.length,
      totalSubmitted: reports.length,
      monthlyAttainmentPct: monthlyGoal > 0 ? Math.round((approvedThisMonth / monthlyGoal) * 100) : 0,
    },
    assignments,
    reports,
    partners: territoryPartners,
    products: approvedProducts,
  });
}
