import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const guard = await requireApiAuth(["attendance:self"], request);
  if (!guard.ok) return guard.response;

  const profileId = guard.auth.user.employeeProfileId;
  if (!profileId) {
    return NextResponse.json({ error: "Forbidden: employee profile required." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { action, workLocation, notes, status } = body as {
      action?: "CHECK_IN" | "CHECK_OUT";
      workLocation?: string;
      notes?: string;
      status?: string;
    };

    const dateKey = new Date().toISOString().slice(0, 10);
    const now = new Date();

    if (action === "CHECK_OUT") {
      const existing = await prisma.attendanceLog.findUnique({
        where: { employeeId_dateKey: { employeeId: profileId, dateKey } },
      });
      if (!existing) {
        return NextResponse.json({ error: "Please check in first before checking out." }, { status: 400 });
      }
      const updated = await prisma.attendanceLog.update({
        where: { id: existing.id },
        data: { checkOutAt: now, ...(notes ? { notes } : {}) },
      });
      return NextResponse.json({ attendance: updated });
    }

    const attendance = await prisma.attendanceLog.upsert({
      where: { employeeId_dateKey: { employeeId: profileId, dateKey } },
      update: {
        workLocation: workLocation || undefined,
        notes: notes || undefined,
        status: status && ["PRESENT", "HALF_DAY", "ON_LEAVE", "FIELD_WORK"].includes(status) ? status : undefined,
      },
      create: {
        employeeId: profileId,
        dateKey,
        checkInAt: now,
        status: status && ["PRESENT", "HALF_DAY", "ON_LEAVE", "FIELD_WORK"].includes(status) ? status : "FIELD_WORK",
        workLocation: workLocation || guard.auth.user.territoryName || "Field Territory",
        notes: notes || null,
      },
    });

    return NextResponse.json({ attendance }, { status: 201 });
  } catch (error) {
    console.error("Attendance error:", error);
    return NextResponse.json({ error: "Unable to record attendance." }, { status: 500 });
  }
}
