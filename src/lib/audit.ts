import { prisma } from "@/lib/prisma";

export async function logAudit(input: {
  actorId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      summary: input.summary,
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      ipAddress: input.ipAddress ?? null,
    },
  });
}

export async function logProductAudit(input: {
  productId: string;
  actorId?: string | null;
  action: string;
  notes?: string | null;
  previousSnapshot?: unknown;
  newSnapshot?: unknown;
}): Promise<void> {
  await prisma.productAuditLog.create({
    data: {
      productId: input.productId,
      actorId: input.actorId ?? null,
      action: input.action,
      notes: input.notes ?? null,
      previousSnapshot: input.previousSnapshot ? JSON.stringify(input.previousSnapshot) : null,
      newSnapshot: input.newSnapshot ? JSON.stringify(input.newSnapshot) : null,
    },
  });
}
