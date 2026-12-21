import type { Metadata } from "next";
import React from "react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection, runWithBuildDbFallback } from "@/lib/site-content";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { ProductCatalogClient } from "@/components/ProductCatalogClient";
import { HeroReveal } from "@/components/MotionPrimitives";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "Product Catalogue — Verified Formulations",
  description:
    "Browse verified tablets, capsules, and syrups by USA Pharma. Inspect active compositions, pack sizes, and submit stockist or product enquiries.",
  path: "/products",
});

export default async function ProductsPage() {
  const [offices, products] = await Promise.all([
    getSiteContentSection("contact.offices"),
    runWithBuildDbFallback(
      () =>
        prisma.product.findMany({
          where: { approvalStatus: "APPROVED", isPublished: true },
          include: {
            ingredients: { select: { name: true } },
          },
          orderBy: { name: "asc" },
        }),
      []
    ),
  ]);
  const orgJsonLd = buildOrganizationJsonLd(offices);
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "USA Pharma Product Catalogue",
    url: absoluteUrl("/products"),
    publisher: { "@id": `${absoluteUrl("/")}#organization` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.map((p, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: p.name,
        url: absoluteUrl(`/products/${p.slug}`),
      })),
    },
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
  ]);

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
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([collectionJsonLd, orgJsonLd, breadcrumbJsonLd]),
        }}
      />

      <main id="main-content" className="flex-1">
        <section className="editorial-grid border-b border-slate-200/75 bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <HeroReveal delay={0.04} y={12}>
              <div className="inline-flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  Product Directory
                </span>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.12} y={16}>
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1628] sm:text-5xl">
                USA Pharma Formulations
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.18} y={12}>
              <p className="mt-4 max-w-2xl text-base leading-[1.7] text-slate-600">
                Explore our verified pharmaceutical and nutraceutical formulations. Search by name
                or active ingredient, or refine by dosage form.
              </p>
            </HeroReveal>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <ProductCatalogClient products={catalogItems} />
          </div>
        </section>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
