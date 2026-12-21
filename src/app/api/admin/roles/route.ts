import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { ALL_PERMISSIONS, parsePermissions } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";
import { readJsonWithLimit } from "@/lib/validators";

export async function GET() {
  const guard = await requireApiAuth(["roles:manage", "audit:read"]);
  if (!guard.ok) return guard.response;

  const [roles, auditLogs] = await Promise.all([
    prisma.role.findMany({
      include: { _count: { select: { users: true } } },
      orderBy: { code: "asc" },
    }),
    prisma.auditLog.findMany({
      take: 60,
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { name: true, email: true, role: { select: { code: true } } } } },
    }),
  ]);

  return NextResponse.json({
    roles: roles.map((r) => ({
      ...r,
      permissionsList: parsePermissions(r.permissions),
    })),
    auditLogs,
  });
}

export async function PATCH(request: Request) {
  const guard = await requireApiAuth(["roles:manage"], request);
  if (!guard.ok) return guard.response;

  try {
    const jsonBody = await readJsonWithLimit<{ roleId?: string; permissions?: string[] }>(request, 32768);
    if (!jsonBody.ok) {
      return NextResponse.json({ error: jsonBody.error }, { status: jsonBody.status });
    }
    const { roleId, permissions } = jsonBody.data;
    if (!roleId || !Array.isArray(permissions)) {
      return NextResponse.json({ error: "roleId and permissions array are required." }, { status: 400 });
    }

    const validSet = new Set<string>(ALL_PERMISSIONS);
    const cleaned = Array.from(new Set(permissions.filter((p) => validSet.has(p))));

    const existing = await prisma.role.findUnique({ where: { id: roleId } });
    if (!existing) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    if (existing.code === "ADMIN" && !cleaned.includes("roles:manage")) {
      return NextResponse.json(
        { error: "ADMIN must retain roles:manage permission to prevent administrative lockout." },
        { status: 400 }
      );
    }

    const updated = await prisma.role.update({
      where: { id: roleId },
      data: { permissions: JSON.stringify(cleaned) },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Role",
      entityId: updated.id,
      action: "UPDATE_PERMISSIONS",
      summary: `Updated permissions for role ${updated.code} (${cleaned.length} permissions)`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ role: { ...updated, permissionsList: cleaned } });
  } catch (error) {
    logger.error("update_role_permissions_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to update role permissions." }, { status: 500 });
  }
}
