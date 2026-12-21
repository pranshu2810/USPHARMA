import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { parseJsonBody, productWorkflowActionSchema } from "@/lib/validators";
import { logAudit, logProductAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiAuth(["products:write", "products:approve", "products:publish", "products:archive"], request);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const bodyResult = await parseJsonBody(request, productWorkflowActionSchema, {
      fallbackError: "Invalid workflow action",
    });
    if (!bodyResult.ok) return bodyResult.response;

    const { action, notes } = bodyResult.data;
    const perms = guard.auth.user.permissions;

    let updateData: Record<string, unknown> = { updatedById: guard.auth.user.id };
    let auditAction: string = action;

    switch (action) {
      case "SUBMIT_FOR_APPROVAL": {
        if (!hasPermission(perms, "products:write")) {
          return NextResponse.json({ error: "Missing products:write permission" }, { status: 403 });
        }
        updateData = { ...updateData, approvalStatus: "PENDING_APPROVAL" };
        auditAction = "SUBMITTED_FOR_APPROVAL";
        break;
      }
      case "APPROVE": {
        if (!hasPermission(perms, "products:approve")) {
          return NextResponse.json({ error: "Missing products:approve permission" }, { status: 403 });
        }
        updateData = {
          ...updateData,
          approvalStatus: "APPROVED",
          approvedAt: new Date(),
          approvedById: guard.auth.user.id,
        };
        auditAction = "APPROVED";
        break;
      }
      case "REJECT": {
        if (!hasPermission(perms, "products:approve")) {
          return NextResponse.json({ error: "Missing products:approve permission" }, { status: 403 });
        }
        updateData = {
          ...updateData,
          approvalStatus: "DRAFT",
          isPublished: false,
        };
        auditAction = "REJECTED";
        break;
      }
      case "PUBLISH": {
        if (!hasPermission(perms, "products:publish")) {
          return NextResponse.json({ error: "Missing products:publish permission" }, { status: 403 });
        }
        if (existing.approvalStatus !== "APPROVED") {
          return NextResponse.json(
            { error: "Products must be approved by an authorized reviewer before publishing." },
            { status: 400 }
          );
        }
        updateData = {
          ...updateData,
          isPublished: true,
          publishedAt: new Date(),
        };
        auditAction = "PUBLISHED";
        break;
      }
      case "UNPUBLISH": {
        if (!hasPermission(perms, "products:publish")) {
          return NextResponse.json({ error: "Missing products:publish permission" }, { status: 403 });
        }
        updateData = { ...updateData, isPublished: false };
        auditAction = "UNPUBLISHED";
        break;
      }
      case "ARCHIVE": {
        if (!hasPermission(perms, "products:archive")) {
          return NextResponse.json({ error: "Missing products:archive permission" }, { status: 403 });
        }
        updateData = { ...updateData, approvalStatus: "ARCHIVED", isPublished: false };
        auditAction = "ARCHIVED";
        break;
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: updateData,
    });

    await logProductAudit({
      productId: id,
      actorId: guard.auth.user.id,
      action: auditAction,
      notes: notes || `Workflow transition: ${auditAction}`,
      previousSnapshot: {
        approvalStatus: existing.approvalStatus,
        isPublished: existing.isPublished,
      },
      newSnapshot: {
        approvalStatus: updated.approvalStatus,
        isPublished: updated.isPublished,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Product",
      entityId: id,
      action: auditAction,
      summary: `${auditAction} product "${updated.name}"`,
      ipAddress: meta.ipAddress,
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${updated.slug}`);

    return NextResponse.json({ product: updated });
  } catch (error) {
    logger.error("product_workflow_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to process product workflow action." }, { status: 500 });
  }
}
