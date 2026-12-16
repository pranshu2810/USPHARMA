import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { issueAuthToken } from "@/lib/tokens";
import { getSiteUrl } from "@/lib/env";
import { buildAccountInviteEmail } from "@/lib/email-templates";
import { sendTransactionalEmail } from "@/lib/email";
import { logAudit } from "@/lib/audit";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiAuth(["employees:write"], request);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const employee = await prisma.employeeProfile.findUnique({
    where: { id },
    include: {
      user: { include: { role: true } },
    },
  });

  if (!employee) {
    return NextResponse.json({ error: "Employee not found." }, { status: 404 });
  }

  if (employee.user.status === "SUSPENDED" || employee.user.status === "DEACTIVATED") {
    return NextResponse.json(
      { error: "Reactivate the account before sending a fresh invitation." },
      { status: 400 }
    );
  }

  const meta = await getRequestClientMeta();
  const inviteHours = 48;

  await prisma.user.update({
    where: { id: employee.userId },
    data: {
      invitedAt: new Date(),
      ...(employee.user.status !== "ACTIVE" ? { status: "INVITED", isActive: false } : {}),
    },
  });

  const issued = await issueAuthToken({
    userId: employee.userId,
    purpose: "ACCOUNT_INVITE",
    ttlMinutes: inviteHours * 60,
    withOtp: true,
    maxAttempts: 5,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  const activateUrl = `${getSiteUrl()}/activate?token=${encodeURIComponent(issued.rawToken)}`;
  const emailPayload = buildAccountInviteEmail({
    name: employee.user.name,
    roleName: employee.user.role.name,
    employeeCode: employee.user.employeeCode,
    activateUrl,
    otp: issued.otp || "",
    expiresHours: inviteHours,
  });

  const delivery = await sendTransactionalEmail({
    to: employee.user.email,
    subject: emailPayload.subject,
    html: emailPayload.html,
    text: emailPayload.text,
  });

  await logAudit({
    actorId: guard.auth.user.id,
    entityType: "Employee",
    entityId: employee.id,
    action: "RESEND_INVITE",
    summary: `Sent account activation invitation to ${employee.user.email}`,
    ipAddress: meta.ipAddress,
  });

  return NextResponse.json({
    ok: true,
    delivered: delivery.delivered,
    message: delivery.delivered
      ? `Invitation link sent to ${employee.user.email}.`
      : "Invitation token generated, but email provider failed delivery.",
  });
}
