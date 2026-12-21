import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { parseJsonBody, territorySchema } from "@/lib/validators";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function GET() {
  const guard = await requireApiAuth(["territories:read", "employees:read", "doctors:read", "visits:assign"]);
  if (!guard.ok) return guard.response;

  const territories = await prisma.territory.findMany({
    include: {
      _count: { select: { employees: true, doctorsChemists: true, assignments: true } },
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ territories });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(["territories:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const bodyResult = await parseJsonBody(request, territorySchema, {
      fallbackError: "Invalid territory data",
    });
    if (!bodyResult.ok) return bodyResult.response;
    const d = bodyResult.data;
    const exists = await prisma.territory.findUnique({ where: { code: d.code.toUpperCase() } });
    if (exists) {
      return NextResponse.json({ error: "Territory code already exists." }, { status: 409 });
    }

    const created = await prisma.territory.create({
      data: {
        code: d.code.toUpperCase(),
        name: d.name,
        city: d.city,
        state: d.state,
        region: d.region || null,
        description: d.description || null,
        isActive: d.isActive,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Territory",
      entityId: created.id,
      action: "CREATE",
      summary: `Created territory ${created.name} (${created.code})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ territory: created }, { status: 201 });
  } catch (error) {
    logger.error("create_territory_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to create territory." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth(["territories:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const { id, ...rest } = body as { id?: string; [k: string]: unknown };
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const existing = await prisma.territory.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Territory not found." }, { status: 404 });

    const parsed = territorySchema.partial().safeParse(rest);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid territory data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.territory.update({
      where: { id },
      data: {
        ...(d.code !== undefined ? { code: d.code.toUpperCase() } : {}),
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.city !== undefined ? { city: d.city } : {}),
        ...(d.state !== undefined ? { state: d.state } : {}),
        ...(d.region !== undefined ? { region: d.region || null } : {}),
        ...(d.description !== undefined ? { description: d.description || null } : {}),
        ...(typeof d.isActive === "boolean" ? { isActive: d.isActive } : {}),
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Territory",
      entityId: id,
      action: "UPDATE",
      summary: `Updated territory ${updated.name} (${updated.code})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ territory: updated });
  } catch (error) {
    logger.error("update_territory_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to update territory." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await requireApiAuth(["territories:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

    const existing = await prisma.territory.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Territory not found." }, { status: 404 });

    await prisma.territory.delete({ where: { id } });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Territory",
      entityId: id,
      action: "DELETE",
      summary: `Deleted territory ${existing.name} (${existing.code})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    logger.error("delete_territory_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to delete territory." }, { status: 500 });
  }
}
