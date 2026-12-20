import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck, MessageSquarePlus, PackageCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection } from "@/lib/site-content";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/env";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { HeroReveal, Reveal } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, approvalStatus: "APPROVED", isPublished: true },
  });
  if (!product) {
    return { title: "Product Not Found" };
  }

  return {
    title: `${product.name} — Composition & Pack Details`,
    description:
      product.shortSummary ||
      `${product.name} (${product.dosageForm}) by USA Pharma. View verified composition and pack specifications.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${product.name} | USA Pharma`,
      description: product.shortSummary || `${product.name} by USA Pharma`,
      images: product.primaryImageUrl
        ? [{ url: product.primaryImageUrl, alt: product.name }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | USA Pharma`,
      description: product.shortSummary || `${product.name} by USA Pharma`,
      images: product.primaryImageUrl ? [product.primaryImageUrl] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [offices, product] = await Promise.all([
    getSiteContentSection("contact.offices"),
    prisma.product.findFirst({
      where: { slug, approvalStatus: "APPROVED", isPublished: true },
      include: {
        ingredients: { orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
  ]);

  if (!product) {
    notFound();
  }

  const groupedIngredients = product.ingredients.reduce<
    Record<string, typeof product.ingredients>
  >((acc, ing) => {
    const key = ing.section || "Key Ingredients";
    if (!acc[key]) acc[key] = [];
    acc[key].push(ing);
    return acc;
  }, {});

  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: product.name, path: `/products/${product.slug}` },
  ]);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    category: product.category,
    brand: { "@type": "Brand", name: "USA Pharma" },
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.shortSummary ? { description: product.shortSummary } : {}),
    ...(product.primaryImageUrl
      ? {
          image: product.primaryImageUrl.startsWith("http")
            ? product.primaryImageUrl
            : `${siteUrl}${product.primaryImageUrl}`,
        }
      : {}),
  };

  const optionalClinicalSections = [
    { label: "Description", value: product.description },
    { label: "Indications", value: product.indications },
    { label: "Dosage Instructions", value: product.dosageInstructions },
    { label: "Reported Side Effects", value: product.sideEffects },
    { label: "Warnings & Precautions", value: product.warnings },
    { label: "Storage Instructions", value: product.storageInstructions },
    { label: "Regulatory & Licensing Information", value: product.regulatoryInfo },
    { label: "Manufacturer / Marketed By", value: product.manufacturerInfo },
  ].filter((sec) => Boolean(sec.value && sec.value.trim().length > 0));

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([productJsonLd, breadcrumbJsonLd]) }}
      />

      <main id="main-content" className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          {/* Editorial Breadcrumb */}
          <div className="mb-8 flex items-center gap-3 font-mono text-xs text-slate-500">
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 font-medium text-[#0A1628] transition-colors hover:text-blue-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Formulations
            </Link>
            <span className="text-slate-300">/</span>
            <span className="truncate uppercase tracking-wider text-slate-600">{product.name}</span>
          </div>

          {/* Primary Showcase Grid */}
          <div className="editorial-surface grid gap-10 rounded-2xl p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
            {/* Large Studio Image Frame */}
            <div className="lg:col-span-5">
              <HeroReveal delay={0.04} y={14}>
                <div className="flex aspect-square items-center justify-center rounded-2xl border border-slate-200/80 bg-[#F4F7FA] p-10">
                  {product.primaryImageUrl ? (
                    <Image
                      src={product.primaryImageUrl}
                      alt={`${product.name} — USA Pharma`}
                      width={560}
                      height={560}
                      priority
                      className="max-h-full w-auto object-contain"
                    />
                  ) : (
                    <PackageCheck className="h-24 w-24 text-slate-300" />
                  )}
                </div>
              </HeroReveal>
            </div>

            {/* Editorial Product Specification Column */}
            <div className="flex flex-col lg:col-span-7">
              <HeroReveal delay={0.08} y={14}>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-[#0A1628] px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-white">
                    {product.dosageForm}
                  </span>
                  <span className="rounded-full border border-blue-200 bg-blue-50/70 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-blue-800">
                    {product.category}
                  </span>
                  {product.productType && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50/70 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-emerald-800">
                      {product.productType}
                    </span>
                  )}
                </div>

                <h1 className="mt-5 text-3xl font-semibold tracking-[-0.03em] text-[#0A1628] sm:text-4xl lg:text-[2.65rem]">
                  {product.name}
                </h1>

                {product.genericName && (
                  <p className="mt-2 text-base font-medium text-slate-600">{product.genericName}</p>
                )}

                {product.shortSummary && (
                  <p className="mt-4 max-w-2xl text-base leading-[1.7] text-slate-600">
                    {product.shortSummary}
                  </p>
                )}
              </HeroReveal>

              {/* Architectural Spec Row */}
              <HeroReveal delay={0.16} y={12}>
                <div className="mt-8 grid gap-6 border-y border-slate-200/80 py-6 sm:grid-cols-3">
                  {product.packSize && (
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                        Pack Presentation
                      </p>
                      <p className="mt-1.5 font-mono text-base font-semibold text-[#0A1628]">
                        {product.packSize}
                      </p>
                    </div>
                  )}
                  {product.mrpLabel && (
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                        Indicative MRP
                      </p>
                      <p className="mt-1.5 font-mono text-base font-semibold text-[#0A1628]">
                        {product.mrpLabel}
                      </p>
                    </div>
                  )}
                  {product.sku && (
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                        Reference Code
                      </p>
                      <p className="mt-1.5 font-mono text-base font-semibold text-[#0A1628]">
                        {product.sku}
                      </p>
                    </div>
                  )}
                </div>
              </HeroReveal>

              <HeroReveal delay={0.22} y={10}>
                <div className="mt-6 flex items-start gap-3 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 text-xs leading-relaxed text-slate-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={1.7} />
                  <p>
                    <strong className="font-semibold text-[#0A1628]">
                      Verified Product Specification:
                    </strong>{" "}
                    Details displayed reflect confirmed USA Pharma product records. Consult a
                    qualified healthcare professional before use.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href={`/contact?product=${encodeURIComponent(product.id)}&subject=${encodeURIComponent(`Product Enquiry: ${product.name}`)}`}
                    className="inline-flex items-center gap-2.5 rounded-full bg-[#0A1628] px-7 py-3.5 text-sm font-medium tracking-wide text-white transition hover:bg-[#142B4F]"
                  >
                    <MessageSquarePlus className="h-4 w-4" />
                    Request Distribution / Product Info
                  </Link>
                </div>
              </HeroReveal>
            </div>
          </div>

          {/* Composition Section */}
          {product.ingredients.length > 0 && (
            <Reveal delay={0.08}>
              <section className="editorial-surface mt-10 rounded-2xl p-6 sm:p-10">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  Formulation Breakdown
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0A1628]">
                  Verified Composition &amp; Key Ingredients
                </h2>

                <div className="mt-8 space-y-10">
                  {Object.entries(groupedIngredients).map(([sectionName, items]) => (
                    <div key={sectionName}>
                      <h3 className="mb-4 font-mono text-xs font-medium uppercase tracking-[0.14em] text-slate-600">
                        {sectionName}
                      </h3>
                      <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-[#FAFBFD] font-mono text-[11px] uppercase tracking-wider text-slate-500">
                            <tr>
                              <th className="px-5 py-3.5 font-medium">Ingredient / Component</th>
                              <th className="px-5 py-3.5 text-right font-medium">
                                Strength / Value
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {items.map((ing) => (
                              <tr key={ing.id} className="transition-colors hover:bg-[#FAFBFD]">
                                <td className="px-5 py-3.5 font-medium text-[#0A1628]">
                                  {ing.name}
                                </td>
                                <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-blue-800">
                                  {ing.strength || ing.unit
                                    ? `${ing.strength ?? ""} ${ing.unit ?? ""}`.trim()
                                    : "As specified"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {/* Optional Verified Clinical Metadata */}
          {optionalClinicalSections.length > 0 && (
            <Reveal delay={0.1}>
              <section className="mt-10 grid gap-6 md:grid-cols-2">
                {optionalClinicalSections.map((sec) => (
                  <div key={sec.label} className="editorial-surface rounded-2xl p-7">
                    <h2 className="text-lg font-semibold tracking-tight text-[#0A1628]">
                      {sec.label}
                    </h2>
                    <p className="mt-3 whitespace-pre-line text-sm leading-[1.7] text-slate-600">
                      {sec.value}
                    </p>
                  </div>
                ))}
              </section>
            </Reveal>
          )}
        </div>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
