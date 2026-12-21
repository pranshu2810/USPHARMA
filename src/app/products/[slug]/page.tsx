import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ShieldCheck, MessageSquarePlus, PackageCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection, runWithBuildDbFallback } from "@/lib/site-content";
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildProductJsonLd,
} from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { HeroReveal, Reveal } from "@/components/MotionPrimitives";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  return runWithBuildDbFallback(
    () =>
      prisma.product.findMany({
        where: { approvalStatus: "APPROVED", isPublished: true },
        select: { slug: true },
      }),
    []
  );
}

function buildProductSeoTitle(name: string, dosageForm: string): string {
  const withSuffix = `${name} — ${dosageForm} Details`;
  if (withSuffix.length <= 47) return withSuffix;
  return name.length <= 47 ? name : `${name.slice(0, 44).trimEnd()}...`;
}

function buildProductSeoDescription(product: {
  name: string;
  dosageForm: string;
  category: string;
  packSize: string | null;
  shortSummary: string | null;
  ingredientsCount: number;
}): string {
  const base = product.shortSummary?.trim() || `${product.name} (${product.dosageForm}) in ${product.category} by USA Pharma.`;
  if (base.length >= 125) return base;
  const specParts = [
    product.dosageForm,
    product.packSize ? `Pack: ${product.packSize}` : null,
    product.ingredientsCount > 0 ? `${product.ingredientsCount} verified ingredients` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const extra = specParts ? ` ${specParts}.` : " Verified composition & enquiry details.";
  const combined = `${base.replace(/\.+$/, "")}.${extra}`;
  return combined.length <= 145
    ? `${combined} Enquiry details available.`
    : combined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, approvalStatus: "APPROVED", isPublished: true },
    include: { _count: { select: { ingredients: true } } },
  });
  if (!product) {
    return { title: "Product Not Found", robots: { index: false, follow: false } };
  }

  const title = buildProductSeoTitle(product.name, product.dosageForm);
  const description = buildProductSeoDescription({
    name: product.name,
    dosageForm: product.dosageForm,
    category: product.category,
    packSize: product.packSize,
    shortSummary: product.shortSummary,
    ingredientsCount: product._count.ingredients,
  });

  return buildPageMetadata({
    title,
    description,
    path: `/products/${product.slug}`,
    image: product.primaryImageUrl || undefined,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [offices, product, candidateRelated] = await Promise.all([
    getSiteContentSection("contact.offices"),
    prisma.product.findFirst({
      where: { slug, approvalStatus: "APPROVED", isPublished: true },
      include: {
        ingredients: { orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.product.findMany({
      where: { approvalStatus: "APPROVED", isPublished: true, slug: { not: slug } },
      select: {
        id: true,
        slug: true,
        name: true,
        dosageForm: true,
        category: true,
        packSize: true,
        primaryImageUrl: true,
      },
      orderBy: { name: "asc" },
      take: 12,
    }),
  ]);

  if (!product) {
    notFound();
  }

  const relatedProducts = [...candidateRelated]
    .sort((a, b) => {
      const scoreA =
        (a.dosageForm === product.dosageForm ? 2 : 0) +
        (a.category === product.category ? 1 : 0);
      const scoreB =
        (b.dosageForm === product.dosageForm ? 2 : 0) +
        (b.category === product.category ? 1 : 0);
      return scoreB - scoreA;
    })
    .slice(0, 3);

  const secondaryImages = product.images.filter(
    (img) => img.url && img.url !== product.primaryImageUrl
  );

  const groupedIngredients = product.ingredients.reduce<
    Record<string, typeof product.ingredients>
  >((acc, ing) => {
    const key = ing.section || "Key Ingredients";
    if (!acc[key]) acc[key] = [];
    acc[key].push(ing);
    return acc;
  }, {});

  const orgJsonLd = buildOrganizationJsonLd(offices);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    { name: product.name, path: `/products/${product.slug}` },
  ]);
  const productJsonLd = buildProductJsonLd(product);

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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([productJsonLd, orgJsonLd, breadcrumbJsonLd]),
        }}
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
                        alt={`${product.name} — ${product.dosageForm} packaging by USA Pharma`}
                        width={560}
                        height={560}
                        sizes="(max-width: 1024px) 92vw, 480px"
                        priority
                        className="max-h-full w-auto object-contain"
                      />
                    ) : (
                      <PackageCheck className="h-24 w-24 text-slate-300" />
                    )}
                  </div>
                </HeroReveal>

                {secondaryImages.length > 0 && (
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {secondaryImages.map((img) => (
                      <div
                        key={img.id}
                        className="flex aspect-square items-center justify-center rounded-xl border border-slate-200/80 bg-[#F4F7FA] p-2.5"
                      >
                        <Image
                          src={img.url}
                          alt={img.altText || `${product.name} packaging detail`}
                          width={160}
                          height={160}
                          sizes="160px"
                          className="max-h-full w-auto object-contain"
                        />
                      </div>
                    ))}
                  </div>
                )}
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
                    Details displayed reflect confirmed USA Pharma product records under our{" "}
                    <Link href="/quality-assurance" className="font-medium text-blue-700 hover:underline">
                      quality assurance standards
                    </Link>
                    . Consult a qualified healthcare professional before use.
                  </p>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href={`/contact?product=${encodeURIComponent(product.slug)}&subject=${encodeURIComponent(`Product Enquiry: ${product.name}`)}`}
                    rel="nofollow"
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
          {/* Factual Formulation & Business Ordering Overview */}
          <Reveal delay={0.1}>
            <section className="editorial-surface mt-10 rounded-2xl p-6 sm:p-10">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-700">
                Formulation &amp; Distribution Information
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#0A1628]">
                Enquiry &amp; Supply Overview
              </h2>
              <p className="mt-3 text-sm leading-[1.75] text-slate-600">
                <strong>{product.name}</strong> is supplied by USA Pharma as a{" "}
                <strong>{product.dosageForm}</strong> preparation under the{" "}
                <strong>{product.category}</strong> range
                {product.packSize ? ` in a ${product.packSize} pack presentation` : ""}
                {product.ingredients.length > 0
                  ? `, with ${product.ingredients.length} listed composition components documented above`
                  : ""}
                . In line with our direct healthcare distribution model, USA Pharma does not sell
                formulations via automated consumer checkout. Stockists, pharmacies, clinics, and
                medical representatives can submit a direct enquiry for product availability,
                batch details, and trade distribution through our{" "}
                <Link href="/contact" className="font-medium text-blue-700 hover:underline">
                  Dehradun and Bangalore enquiry desk
                </Link>
                .
              </p>
            </section>
          </Reveal>

          {/* Related Formulations Cross-Linking */}
          {relatedProducts.length > 0 && (
            <Reveal delay={0.12}>
              <section className="mt-12 border-t border-slate-200/80 pt-10">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                      Continue Exploring
                    </p>
                    <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0A1628]">
                      Related USA Pharma Formulations
                    </h2>
                  </div>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#0A1628] hover:text-blue-700"
                  >
                    View Full Catalogue
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="mt-7 grid gap-6 sm:grid-cols-3">
                  {relatedProducts.map((rel) => (
                    <Link
                      key={rel.id}
                      href={`/products/${rel.slug}`}
                      className="editorial-surface group flex flex-col rounded-2xl p-5 transition hover:border-slate-300"
                    >
                      <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-[#F4F7FA] p-4">
                        {rel.primaryImageUrl ? (
                          <Image
                            src={rel.primaryImageUrl}
                            alt={`${rel.name} — ${rel.dosageForm} packaging`}
                            width={240}
                            height={180}
                            sizes="(max-width: 640px) 85vw, 240px"
                            className="max-h-36 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <PackageCheck className="h-10 w-10 text-slate-300" />
                        )}
                      </div>
                      <span className="mt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-blue-700">
                        {rel.dosageForm}
                        {rel.packSize ? ` · ${rel.packSize}` : ""}
                      </span>
                      <h3 className="mt-1 text-base font-semibold text-[#0A1628] group-hover:text-blue-700">
                        {rel.name}
                      </h3>
                    </Link>
                  ))}
                </div>
              </section>
            </Reveal>
          )}
        </div>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
