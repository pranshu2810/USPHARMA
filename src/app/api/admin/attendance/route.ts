import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function GET(request: Request) {
  const guard = await requireApiAuth(["attendance:read", "employees:read"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const dateKey = searchParams.get("dateKey")?.trim() || undefined;

  const logs = await prisma.attendanceLog.findMany({
    where: dateKey ? { dateKey } : undefined,
    include: {
      employee: {
        include: {
          user: { select: { name: true, employeeCode: true } },
          territory: { select: { name: true } },
        },
      },
    },
    orderBy: [{ dateKey: "desc" }, { checkInAt: "desc" }],
    take: 150,
  });

  return NextResponse.json({ logs });
}

export async function DELETE(request: Request) {
  const guard = await requireApiAuth(["attendance:write"], request);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const existing = await prisma.attendanceLog.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Attendance log not found" }, { status: 404 });

  await prisma.attendanceLog.delete({ where: { id } });

  const meta = await getRequestClientMeta();
  await logAudit({
    actorId: guard.auth.user.id,
    entityType: "AttendanceLog",
    entityId: id,
    action: "DELETE",
    summary: `Removed attendance log for date ${existing.dateKey}`,
    ipAddress: meta.ipAddress,
  });

  return NextResponse.json({ deleted: true, id });
}
