import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck, MessageSquarePlus, PackageCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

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
      images: product.primaryImageUrl ? [{ url: product.primaryImageUrl, alt: product.name }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { slug, approvalStatus: "APPROVED", isPublished: true },
    include: {
      ingredients: { orderBy: { sortOrder: "asc" } },
      images: { orderBy: { sortOrder: "asc" } },
    },
  });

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

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://usapharma.co.in";
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    category: product.category,
    brand: { "@type": "Brand", name: "USA Pharma" },
    ...(product.sku ? { sku: product.sku } : {}),
    ...(product.shortSummary ? { description: product.shortSummary } : {}),
    ...(product.primaryImageUrl ? { image: `${siteUrl}${product.primaryImageUrl}` } : {}),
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
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center gap-2 text-sm font-bold text-slate-800">
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Products
            </Link>
            <span>/</span>
            <span className="truncate">{product.name}</span>
          </div>

          <div className="glass-panel grid gap-10 rounded-3xl p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="flex aspect-square items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white p-8">
                {product.primaryImageUrl ? (
                  <Image
                    src={product.primaryImageUrl}
                    alt={`${product.name} - USA Pharma`}
                    width={520}
                    height={520}
                    priority
                    className="max-h-full w-auto object-contain"
                  />
                ) : (
                  <PackageCheck className="h-24 w-24 text-slate-300" />
                )}
              </div>
            </div>

            <div className="flex flex-col lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-xl bg-[#0F172A] px-3.5 py-1 text-xs font-bold text-white">
                  {product.dosageForm}
                </span>
                <span className="rounded-xl bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-800">
                  {product.category}
                </span>
                {product.productType && (
                  <span className="rounded-xl border border-slate-200 bg-white px-3.5 py-1 text-xs font-bold text-slate-800">
                    {product.productType}
                  </span>
                )}
              </div>

              <h1 className="text-gradient-brand mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                {product.name}
              </h1>

              {product.genericName && (
                <p className="mt-1 text-base font-semibold text-slate-700">{product.genericName}</p>
              )}

              {product.shortSummary && (
                <p className="mt-4 text-base font-medium leading-relaxed text-slate-700">
                  {product.shortSummary}
                </p>
              )}

              <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/90 p-5 sm:grid-cols-3">
                {product.packSize && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Pack Presentation
                    </p>
                    <p className="mt-1 font-mono text-base font-extrabold text-slate-900">
                      {product.packSize}
                    </p>
                  </div>
                )}
                {product.mrpLabel && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Indicative MRP
                    </p>
                    <p className="mt-1 font-mono text-base font-extrabold text-slate-900">
                      {product.mrpLabel}
                    </p>
                  </div>
                )}
                {product.sku && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Reference Code
                    </p>
                    <p className="mt-1 font-mono text-base font-extrabold text-slate-900">
                      {product.sku}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs font-semibold leading-relaxed text-slate-800">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                  <p>
                    <strong>Verified Product Specification:</strong> Details displayed reflect
                    confirmed USA Pharma product records. Consult a qualified healthcare
                    professional before use.
                  </p>
                </div>
              </div>

              <div className="mt-auto flex flex-wrap gap-3 pt-6">
                <Link
                  href={`/contact?product=${encodeURIComponent(product.id)}&subject=${encodeURIComponent(`Product Enquiry: ${product.name}`)}`}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  Request Distribution / Product Info
                </Link>
              </div>
            </div>
          </div>

          {product.ingredients.length > 0 && (
            <section className="glass-panel mt-10 rounded-3xl p-6 sm:p-10">
              <h2 className="text-2xl font-extrabold text-slate-900">
                Verified Composition &amp; Key Ingredients
              </h2>
              <div className="mt-6 space-y-8">
                {Object.entries(groupedIngredients).map(([sectionName, items]) => (
                  <div key={sectionName}>
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-blue-700">
                      {sectionName}
                    </h3>
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-700">
                          <tr>
                            <th className="px-4 py-3 font-bold">Ingredient / Component</th>
                            <th className="px-4 py-3 text-right font-bold">Strength / Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {items.map((ing) => (
                            <tr key={ing.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 font-semibold text-slate-900">{ing.name}</td>
                              <td className="px-4 py-3 text-right font-mono font-bold text-blue-800">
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
          )}

          {optionalClinicalSections.length > 0 && (
            <section className="mt-8 grid gap-6 md:grid-cols-2">
              {optionalClinicalSections.map((sec) => (
                <div key={sec.label} className="glass-card rounded-2xl p-6">
                  <h2 className="text-lg font-extrabold text-slate-900">{sec.label}</h2>
                  <p className="mt-2 whitespace-pre-line text-sm font-medium leading-relaxed text-slate-700">
                    {sec.value}
                  </p>
                </div>
              ))}
            </section>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
