import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { parseJsonBody, productCreateUpdateSchema } from "@/lib/validators";
import { logAudit, logProductAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiAuth(["products:read"]);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      ingredients: { orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      approvedBy: { select: { name: true, email: true } },
      auditLogs: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true, email: true, role: { select: { code: true } } } } },
      },
    },
  });

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireApiAuth(["products:write"], request);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { ingredients: { orderBy: { sortOrder: "asc" } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    const bodyResult = await parseJsonBody(request, productCreateUpdateSchema, {
      maxBytes: 131072,
      fallbackError: "Invalid product update payload",
    });
    if (!bodyResult.ok) return bodyResult.response;
    const d = bodyResult.data;
    if (d.slug !== existing.slug) {
      const slugTaken = await prisma.product.findUnique({ where: { slug: d.slug } });
      if (slugTaken) {
        return NextResponse.json({ error: `Slug "${d.slug}" is already used.` }, { status: 409 });
      }
    }

    const previousSnapshot = {
      name: existing.name,
      slug: existing.slug,
      packSize: existing.packSize,
      mrpLabel: existing.mrpLabel,
      approvalStatus: existing.approvalStatus,
      isPublished: existing.isPublished,
      ingredientCount: existing.ingredients.length,
    };

    const nextApprovalStatus = d.submitForApproval
      ? "PENDING_APPROVAL"
      : existing.approvalStatus;

    const updated = await prisma.$transaction(async (tx) => {
      if (d.ingredients) {
        await tx.productIngredient.deleteMany({ where: { productId: id } });
      }

      if (d.primaryImageUrl && d.primaryImageUrl !== existing.primaryImageUrl) {
        await tx.productImage.updateMany({
          where: { productId: id },
          data: { isPrimary: false },
        });
        await tx.productImage.create({
          data: {
            productId: id,
            url: d.primaryImageUrl,
            altText: d.primaryImageAlt || `${d.name} - USA Pharma product image`,
            isPrimary: true,
            sortOrder: 0,
          },
        });
      }

      return tx.product.update({
        where: { id },
        data: {
          name: d.name,
          slug: d.slug,
          sku: d.sku || null,
          genericName: d.genericName || null,
          productType: d.productType || null,
          dosageForm: d.dosageForm,
          category: d.category,
          packSize: d.packSize || null,
          mrpLabel: d.mrpLabel || null,
          mrpAmount: d.mrpAmount ?? null,
          gstRate: d.gstRate ?? null,
          shortSummary: d.shortSummary || null,
          description: d.description || null,
          indications: d.indications || null,
          dosageInstructions: d.dosageInstructions || null,
          sideEffects: d.sideEffects || null,
          warnings: d.warnings || null,
          storageInstructions: d.storageInstructions || null,
          regulatoryInfo: d.regulatoryInfo || null,
          manufacturerInfo: d.manufacturerInfo || null,
          isPrescriptionRequired: d.isPrescriptionRequired,
          primaryImageUrl: d.primaryImageUrl ?? existing.primaryImageUrl,
          verificationNote: d.verificationNote || null,
          approvalStatus: nextApprovalStatus,
          version: existing.version + 1,
          updatedById: guard.auth.user.id,
          ingredients: d.ingredients
            ? {
                create: d.ingredients.map((ing, idx) => ({
                  section: ing.section,
                  name: ing.name,
                  strength: ing.strength || null,
                  unit: ing.unit || null,
                  sortOrder: ing.sortOrder ?? idx,
                })),
              }
            : undefined,
        },
        include: {
          ingredients: { orderBy: { sortOrder: "asc" } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    await logProductAudit({
      productId: id,
      actorId: guard.auth.user.id,
      action: d.submitForApproval ? "SUBMITTED_FOR_APPROVAL" : "EDITED",
      notes: d.changeNote || `Updated product details (v${updated.version})`,
      previousSnapshot,
      newSnapshot: {
        name: updated.name,
        slug: updated.slug,
        packSize: updated.packSize,
        mrpLabel: updated.mrpLabel,
        approvalStatus: updated.approvalStatus,
        isPublished: updated.isPublished,
        ingredientCount: updated.ingredients.length,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Product",
      entityId: id,
      action: "UPDATE",
      summary: `Edited product "${updated.name}" (v${updated.version})`,
      ipAddress: meta.ipAddress,
    });

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${updated.slug}`);
    if (existing.slug !== updated.slug) {
      revalidatePath(`/products/${existing.slug}`);
    }

    return NextResponse.json({ product: updated });
  } catch (error) {
    logger.error("update_product_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to update product." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { searchParams } = new URL(request.url);
  const permanent = searchParams.get("permanent") === "true";

  const guard = await requireApiAuth(permanent ? ["products:delete"] : ["products:archive"], request);
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const meta = await getRequestClientMeta();

  if (permanent) {
    await prisma.product.delete({ where: { id } });
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Product",
      entityId: id,
      action: "PERMANENT_DELETE",
      summary: `Permanently deleted product "${existing.name}" (${existing.slug})`,
      ipAddress: meta.ipAddress,
    });
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath(`/products/${existing.slug}`);
    return NextResponse.json({ deleted: true, id });
  }

  const archived = await prisma.product.update({
    where: { id },
    data: {
      approvalStatus: "ARCHIVED",
      isPublished: false,
      updatedById: guard.auth.user.id,
    },
  });

  await logProductAudit({
    productId: id,
    actorId: guard.auth.user.id,
    action: "ARCHIVED",
    notes: "Product archived and removed from public catalog.",
    previousSnapshot: { approvalStatus: existing.approvalStatus, isPublished: existing.isPublished },
    newSnapshot: { approvalStatus: "ARCHIVED", isPublished: false },
  });

  await logAudit({
    actorId: guard.auth.user.id,
    entityType: "Product",
    entityId: id,
    action: "ARCHIVED",
    summary: `Archived product "${existing.name}"`,
    ipAddress: meta.ipAddress,
  });

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath(`/products/${existing.slug}`);

  return NextResponse.json({ product: archived });
}
