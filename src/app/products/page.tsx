import type { Metadata } from "next";
import React from "react";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { ProductCatalogClient } from "@/components/ProductCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "USA Pharma Products — Verified Pharmaceutical & Nutraceutical Catalogue",
  description:
    "Browse USA Pharma verified tablets, capsules, and syrups including V41 Multivitamin Tablet, DOLR-PRO Capsule, CACJO-GOLD Tablet, IDN PLUS LT Syrup, IDN PLUS Tablet, and V41-BOSTR Syrup.",
  alternates: { canonical: "/products" },
};

export default async function ProductsPage() {
  const products = await prisma.product.findMany({
    where: { approvalStatus: "APPROVED", isPublished: true },
    include: {
      ingredients: { select: { name: true } },
    },
    orderBy: { name: "asc" },
  });

  const catalogItems = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    genericName: p.genericName,
    productType: p.productType,
    dosageForm: p.dosageForm,
    category: p.category,
    packSize: p.packSize,
    mrpLabel: p.mrpLabel,
    mrpAmount: p.mrpAmount,
    shortSummary: p.shortSummary,
    primaryImageUrl: p.primaryImageUrl,
    ingredientsCount: p.ingredients.length,
    ingredientSearchText: p.ingredients.map((i) => i.name.toLowerCase()).join(" "),
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Product Directory
            </p>
            <h1 className="text-gradient-brand mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">
              USA Pharma Products
            </h1>
            <p className="mt-3 text-base font-medium text-slate-700">
              Explore our verified pharmaceutical and nutraceutical formulations. Search by name
              or ingredient, or filter by dosage form.
            </p>
          </div>

          <ProductCatalogClient products={catalogItems} />
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
