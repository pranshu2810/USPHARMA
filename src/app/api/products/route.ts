import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const dosageForm = searchParams.get("dosageForm")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";

    const products = await prisma.product.findMany({
      where: {
        approvalStatus: "APPROVED",
        isPublished: true,
        ...(dosageForm ? { dosageForm } : {}),
        ...(category ? { category } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { genericName: { contains: q } },
                { category: { contains: q } },
                { dosageForm: { contains: q } },
                { shortSummary: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        ingredients: {
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ name: "asc" }],
    });

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Public products fetch error:", error);
    return NextResponse.json({ error: "Unable to load products." }, { status: 500 });
  }
}
