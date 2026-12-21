import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { doctorChemistSchema, parseJsonBody } from "@/lib/validators";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function GET() {
  const guard = await requireApiAuth(["doctors:read", "visits:assign"]);
  if (!guard.ok) return guard.response;

  const partners = await prisma.doctorChemist.findMany({
    include: { territory: true },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ partners });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(["doctors:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const bodyResult = await parseJsonBody(request, doctorChemistSchema, {
      fallbackError: "Invalid doctor/chemist payload",
    });
    if (!bodyResult.ok) return bodyResult.response;
    const d = bodyResult.data;
    const created = await prisma.doctorChemist.create({
      data: {
        type: d.type,
        name: d.name,
        specialtyOrStoreType: d.specialtyOrStoreType || null,
        qualification: d.qualification || null,
        clinicOrFirmName: d.clinicOrFirmName || null,
        phone: d.phone || null,
        email: d.email || null,
        address: d.address || null,
        city: d.city,
        territoryId: d.territoryId || null,
        registrationNumber: d.registrationNumber || null,
        notes: d.notes || null,
        isActive: d.isActive,
      },
      include: { territory: true },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "DoctorChemist",
      entityId: created.id,
      action: "CREATE",
      summary: `Added ${created.type}: ${created.name} (${created.city})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ partner: created }, { status: 201 });
  } catch (error) {
    logger.error("create_doctor_chemist_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to create record." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth(["doctors:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const { id, ...rest } = body as { id?: string; [k: string]: unknown };
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const existing = await prisma.doctorChemist.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Doctor/Chemist not found" }, { status: 404 });

    // Support full field edits or partial active toggle
    const parsed = doctorChemistSchema.partial().safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.doctorChemist.update({
      where: { id },
      data: {
        ...(d.type !== undefined ? { type: d.type } : {}),
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.specialtyOrStoreType !== undefined
          ? { specialtyOrStoreType: d.specialtyOrStoreType || null }
          : {}),
        ...(d.qualification !== undefined ? { qualification: d.qualification || null } : {}),
        ...(d.clinicOrFirmName !== undefined ? { clinicOrFirmName: d.clinicOrFirmName || null } : {}),
        ...(d.phone !== undefined ? { phone: d.phone || null } : {}),
        ...(d.email !== undefined ? { email: d.email || null } : {}),
        ...(d.address !== undefined ? { address: d.address || null } : {}),
        ...(d.city !== undefined ? { city: d.city } : {}),
        ...(d.territoryId !== undefined ? { territoryId: d.territoryId || null } : {}),
        ...(d.registrationNumber !== undefined
          ? { registrationNumber: d.registrationNumber || null }
          : {}),
        ...(d.notes !== undefined ? { notes: d.notes || null } : {}),
        ...(typeof d.isActive === "boolean" ? { isActive: d.isActive } : {}),
      },
      include: { territory: true },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "DoctorChemist",
      entityId: id,
      action: "UPDATE",
      summary: `Updated ${updated.type}: ${updated.name} (${updated.city})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ partner: updated });
  } catch (error) {
    logger.error("update_doctor_chemist_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to update record." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await requireApiAuth(["doctors:delete"], request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");
    if (!id) {
      const body = await request.json().catch(() => ({}));
      id = body.id;
    }

    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const existing = await prisma.doctorChemist.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Record not found" }, { status: 404 });

    // Deleting DoctorChemist cascades associated VisitAssignments & VisitReports
    await prisma.doctorChemist.delete({ where: { id } });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "DoctorChemist",
      entityId: id,
      action: "DELETE",
      summary: `Deleted ${existing.type}: ${existing.name} (${existing.city}) and associated visit data`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    logger.error("delete_doctor_chemist_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to delete record." }, { status: 500 });
  }
}
