import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getRequestClientMeta,
  hashPassword,
  requireApiAuth,
  revokeAllUserSessions,
} from "@/lib/auth";
import { employeeCreateSchema, employeeUpdateSchema } from "@/lib/validators";
import { issueAuthToken } from "@/lib/tokens";
import { getSiteUrl } from "@/lib/env";
import { buildAccountInviteEmail, buildAccountStatusEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const guard = await requireApiAuth(["employees:read", "targets:read", "attendance:read"]);
  if (!guard.ok) return guard.response;

  const monthKey = new Date().toISOString().slice(0, 7);
  const todayKey = new Date().toISOString().slice(0, 10);

  const employees = await prisma.employeeProfile.findMany({
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          employeeCode: true,
          phone: true,
          status: true,
          isActive: true,
          emailVerifiedAt: true,
          invitedAt: true,
          activatedAt: true,
          lastLoginAt: true,
          role: { select: { code: true, name: true } },
        },
      },
      territory: true,
      targets: { where: { monthKey } },
      attendanceLogs: { where: { dateKey: todayKey } },
      visitReports: { select: { approvalStatus: true, visitDate: true } },
      assignments: { select: { status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const formatted = employees.map((emp) => {
    const approvedVisits = emp.visitReports.filter((r) => r.approvalStatus === "APPROVED").length;
    const pendingVisits = emp.visitReports.filter((r) => r.approvalStatus === "PENDING").length;
    const rejectedVisits = emp.visitReports.filter((r) => r.approvalStatus === "REJECTED").length;
    const currentTarget = emp.targets[0];

    return {
      id: emp.id,
      userId: emp.user.id,
      name: emp.user.name,
      email: emp.user.email,
      employeeCode: emp.user.employeeCode,
      phone: emp.user.phone,
      roleCode: emp.user.role.code,
      status: emp.user.status,
      isActive: emp.isActive && emp.user.isActive && emp.user.status === "ACTIVE",
      emailVerifiedAt: emp.user.emailVerifiedAt,
      invitedAt: emp.user.invitedAt,
      activatedAt: emp.user.activatedAt,
      designation: emp.designation,
      territoryId: emp.territoryId,
      territory: emp.territory,
      dailyVisitTarget: emp.dailyVisitTarget,
      monthlyVisitTarget: currentTarget?.plannedVisitsTarget ?? emp.monthlyVisitTarget,
      doctorVisitsTarget: currentTarget?.doctorVisitsTarget ?? 100,
      chemistVisitsTarget: currentTarget?.chemistVisitsTarget ?? 60,
      managerName: emp.managerName,
      todayAttendance: emp.attendanceLogs[0] ?? null,
      metrics: {
        approvedVisits,
        pendingVisits,
        rejectedVisits,
        totalAssignments: emp.assignments.length,
      },
    };
  });

  return NextResponse.json({ employees: formatted });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(["employees:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = employeeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid employee payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: d.email.toLowerCase() }, { employeeCode: d.employeeCode.toUpperCase() }] },
    });
    if (existing) {
      return NextResponse.json({ error: "Email or employee code is already registered." }, { status: 409 });
    }

    const role = await prisma.role.findUnique({ where: { code: d.roleCode } });
    if (!role) {
      return NextResponse.json({ error: `Role "${d.roleCode}" was not found.` }, { status: 400 });
    }

    const useInviteFlow = d.sendInvite || !d.password;
    const passwordHash = !useInviteFlow && d.password ? await hashPassword(d.password) : null;
    const monthKey = new Date().toISOString().slice(0, 7);
    const now = new Date();

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: d.name,
          email: d.email.toLowerCase(),
          employeeCode: d.employeeCode.toUpperCase(),
          phone: d.phone || null,
          passwordHash,
          roleId: role.id,
          status: useInviteFlow ? "INVITED" : "ACTIVE",
          isActive: !useInviteFlow,
          invitedAt: useInviteFlow ? now : null,
          activatedAt: useInviteFlow ? null : now,
          emailVerifiedAt: useInviteFlow ? null : now,
        },
      });

      const profile = await tx.employeeProfile.create({
        data: {
          userId: user.id,
          territoryId: d.territoryId || null,
          designation: d.designation,
          joiningDate: now,
          dailyVisitTarget: d.dailyVisitTarget,
          monthlyVisitTarget: d.monthlyVisitTarget,
          managerName: d.managerName || null,
          isActive: !useInviteFlow,
        },
      });

      await tx.employeeTarget.create({
        data: {
          employeeId: profile.id,
          monthKey,
          plannedVisitsTarget: d.monthlyVisitTarget,
          doctorVisitsTarget: Math.round(d.monthlyVisitTarget * 0.6),
          chemistVisitsTarget: Math.round(d.monthlyVisitTarget * 0.4),
        },
      });

      return { user, profile };
    });

    const meta = await getRequestClientMeta();
    let emailDelivered = false;

    if (useInviteFlow) {
      const inviteHours = 48;
      const issued = await issueAuthToken({
        userId: created.user.id,
        purpose: "ACCOUNT_INVITE",
        ttlMinutes: inviteHours * 60,
        withOtp: true,
        maxAttempts: 5,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      const activateUrl = `${getSiteUrl()}/activate?token=${encodeURIComponent(issued.rawToken)}`;
      const inviteEmail = buildAccountInviteEmail({
        name: created.user.name,
        roleName: role.name,
        employeeCode: created.user.employeeCode,
        activateUrl,
        otp: issued.otp || "",
        expiresHours: inviteHours,
      });

      const delivery = await sendTransactionalEmail({
        to: created.user.email,
        subject: inviteEmail.subject,
        html: inviteEmail.html,
        text: inviteEmail.text,
      });
      emailDelivered = delivery.delivered;
    }

    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Employee",
      entityId: created.profile.id,
      action: useInviteFlow ? "INVITE" : "CREATE",
      summary: `${useInviteFlow ? "Invited" : "Provisioned"} ${d.name} (${d.employeeCode.toUpperCase()})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json(
      {
        employee: created.profile,
        invited: useInviteFlow,
        emailDelivered,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create employee error:", error);
    return NextResponse.json({ error: "Unable to create employee." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth(["employees:write", "targets:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = employeeUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid employee update payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.employeeProfile.findUnique({
      where: { id: d.employeeId },
      include: { user: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }

    if (
      existing.userId === guard.auth.user.id &&
      (d.status === "SUSPENDED" || d.status === "DEACTIVATED" || d.isActive === false)
    ) {
      return NextResponse.json(
        { error: "You cannot suspend or deactivate your own active admin account." },
        { status: 400 }
      );
    }

    if (d.email && d.email.toLowerCase() !== existing.user.email) {
      const emailTaken = await prisma.user.findUnique({ where: { email: d.email.toLowerCase() } });
      if (emailTaken) {
        return NextResponse.json({ error: "That email is already used by another account." }, { status: 409 });
      }
    }

    if (d.employeeCode && d.employeeCode.toUpperCase() !== existing.user.employeeCode) {
      const codeTaken = await prisma.user.findUnique({
        where: { employeeCode: d.employeeCode.toUpperCase() },
      });
      if (codeTaken) {
        return NextResponse.json({ error: "That employee code is already assigned." }, { status: 409 });
      }
    }

    let nextStatus = d.status ?? existing.user.status;
    let nextIsActive = d.isActive ?? existing.user.isActive;
    if (d.status !== undefined) {
      nextIsActive = d.status === "ACTIVE";
    } else if (d.isActive !== undefined) {
      nextStatus = d.isActive ? "ACTIVE" : "DEACTIVATED";
    }

    const hashedPwd =
      d.password && d.password.length >= 8 ? await hashPassword(d.password) : undefined;
    const now = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existing.userId },
        data: {
          ...(d.name !== undefined ? { name: d.name } : {}),
          ...(d.email !== undefined ? { email: d.email.toLowerCase() } : {}),
          ...(d.employeeCode !== undefined ? { employeeCode: d.employeeCode.toUpperCase() } : {}),
          ...(d.phone !== undefined ? { phone: d.phone || null } : {}),
          ...(hashedPwd ? { passwordHash: hashedPwd } : {}),
          status: nextStatus,
          isActive: nextIsActive,
          ...(nextStatus === "ACTIVE" && !existing.user.activatedAt ? { activatedAt: now } : {}),
          ...(nextStatus === "SUSPENDED" ? { suspendedAt: now } : {}),
          ...(nextStatus === "DEACTIVATED" ? { deactivatedAt: now } : {}),
        },
      });

      const profile = await tx.employeeProfile.update({
        where: { id: d.employeeId },
        data: {
          ...(d.territoryId !== undefined ? { territoryId: d.territoryId || null } : {}),
          ...(d.designation !== undefined ? { designation: d.designation } : {}),
          ...(typeof d.dailyVisitTarget === "number" ? { dailyVisitTarget: d.dailyVisitTarget } : {}),
          ...(typeof d.monthlyVisitTarget === "number"
            ? { monthlyVisitTarget: d.monthlyVisitTarget }
            : {}),
          ...(d.managerName !== undefined ? { managerName: d.managerName || null } : {}),
          isActive: nextIsActive,
        },
      });

      if (typeof d.monthlyVisitTarget === "number") {
        const monthKey = new Date().toISOString().slice(0, 7);
        await tx.employeeTarget.upsert({
          where: { employeeId_monthKey: { employeeId: d.employeeId, monthKey } },
          update: { plannedVisitsTarget: d.monthlyVisitTarget },
          create: {
            employeeId: d.employeeId,
            monthKey,
            plannedVisitsTarget: d.monthlyVisitTarget,
            doctorVisitsTarget: Math.round(d.monthlyVisitTarget * 0.6),
            chemistVisitsTarget: Math.round(d.monthlyVisitTarget * 0.4),
          },
        });
      }

      return profile;
    });

    if (nextStatus !== "ACTIVE" || hashedPwd) {
      await revokeAllUserSessions(existing.userId);
    }

    if (d.status && d.status !== existing.user.status) {
      const notice = buildAccountStatusEmail({
        name: d.name || existing.user.name,
        status: d.status,
      });
      await sendTransactionalEmail({
        to: d.email?.toLowerCase() || existing.user.email,
        subject: notice.subject,
        html: notice.html,
        text: notice.text,
      });
    }

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Employee",
      entityId: d.employeeId,
      action: "UPDATE",
      summary: `Updated employee ${d.name || existing.user.name} (${nextStatus})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ employee: updated });
  } catch (error) {
    console.error("Update employee error:", error);
    return NextResponse.json({ error: "Unable to update employee." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await requireApiAuth(["employees:delete"], request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    let employeeId = searchParams.get("id");
    if (!employeeId) {
      const body = await request.json().catch(() => ({}));
      employeeId = body.employeeId;
    }

    if (!employeeId) {
      return NextResponse.json({ error: "employeeId is required" }, { status: 400 });
    }

    const existing = await prisma.employeeProfile.findUnique({
      where: { id: employeeId },
      include: { user: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Employee not found" }, { status: 404 });
    }
    if (existing.userId === guard.auth.user.id) {
      return NextResponse.json({ error: "You cannot delete your own active admin account." }, { status: 400 });
    }

    await prisma.user.delete({ where: { id: existing.userId } });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Employee",
      entityId: employeeId,
      action: "DELETE",
      summary: `Removed employee ${existing.user.name} (${existing.user.employeeCode || existing.user.email}) and associated field records`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ deleted: true, employeeId });
  } catch (error) {
    console.error("Delete employee error:", error);
    return NextResponse.json({ error: "Unable to delete employee." }, { status: 500 });
  }
}
