import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { parseJsonBody, productCreateUpdateSchema } from "@/lib/validators";
import { logAudit, logProductAudit } from "@/lib/audit";
import { logger } from "@/lib/logger";

export async function GET() {
  const guard = await requireApiAuth(["products:read"]);
  if (!guard.ok) return guard.response;

  const products = await prisma.product.findMany({
    include: {
      ingredients: { orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
      approvedBy: { select: { name: true, email: true } },
      auditLogs: {
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true, role: { select: { code: true } } } } },
      },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(["products:write"], request);
  if (!guard.ok) return guard.response;

  try {
    const bodyResult = await parseJsonBody(request, productCreateUpdateSchema, {
      maxBytes: 131072,
      fallbackError: "Invalid product payload",
    });
    if (!bodyResult.ok) return bodyResult.response;
    const d = bodyResult.data;
    const existingSlug = await prisma.product.findUnique({ where: { slug: d.slug } });
    if (existingSlug) {
      return NextResponse.json({ error: `A product with slug "${d.slug}" already exists.` }, { status: 409 });
    }
    if (d.sku) {
      const existingSku = await prisma.product.findUnique({ where: { sku: d.sku } });
      if (existingSku) {
        return NextResponse.json({ error: `SKU "${d.sku}" is already assigned.` }, { status: 409 });
      }
    }

    // Critical governance rule: new products NEVER bypass admin approval
    const initialStatus = d.submitForApproval ? "PENDING_APPROVAL" : "DRAFT";

    const created = await prisma.product.create({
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
        primaryImageUrl: d.primaryImageUrl || null,
        verificationNote: d.verificationNote || null,
        approvalStatus: initialStatus,
        isPublished: false,
        createdById: guard.auth.user.id,
        updatedById: guard.auth.user.id,
        ingredients: d.ingredients?.length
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
        images: d.primaryImageUrl
          ? {
              create: [
                {
                  url: d.primaryImageUrl,
                  altText: d.primaryImageAlt || `${d.name} - USA Pharma product image`,
                  isPrimary: true,
                  sortOrder: 0,
                },
              ],
            }
          : undefined,
      },
      include: { ingredients: true, images: true },
    });

    await logProductAudit({
      productId: created.id,
      actorId: guard.auth.user.id,
      action: d.submitForApproval ? "SUBMITTED_FOR_APPROVAL" : "CREATED",
      notes: d.changeNote || "Product created in Admin Portal (awaiting approval before public visibility).",
      newSnapshot: {
        name: created.name,
        slug: created.slug,
        approvalStatus: created.approvalStatus,
        ingredientCount: created.ingredients.length,
      },
    });

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "Product",
      entityId: created.id,
      action: "CREATE",
      summary: `Created product "${created.name}" (${created.approvalStatus})`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    logger.error("create_product_exception", { error: error instanceof Error ? error.message : String(error) });
    return NextResponse.json({ error: "Unable to create product." }, { status: 500 });
  }
}
