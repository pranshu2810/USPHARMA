import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Microscope,
  HeartHandshake,
  Layers,
  MapPin,
  Mail,
  CheckCircle2,
  Building2,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection } from "@/lib/site-content";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [hero, about, offices, products] = await Promise.all([
    getSiteContentSection("home.hero"),
    getSiteContentSection("about.company"),
    getSiteContentSection("contact.offices"),
    prisma.product.findMany({
      where: { approvalStatus: "APPROVED", isPublished: true },
      include: { _count: { select: { ingredients: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://usapharma.co.in";
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "USA Pharma",
    url: siteUrl,
    logo: `${siteUrl}/images/brand/usa-pharma-logo.png`,
    email: offices.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Sahastradhara Road",
      addressLocality: "Dehradun",
      postalCode: "248001",
      addressRegion: "Uttarakhand",
      addressCountry: "IN",
    },
  };

  const pillarGradients = [
    "from-[#0F172A] to-[#1E3A8A]",
    "from-[#1E3A8A] to-[#2563EB]",
    "from-[#0369A1] to-[#0EA5E9]",
    "from-[#1E293B] to-[#334155]",
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />

      <main className="flex-1">
        {/* Clean Cool Bento Hero Mosaic */}
        <section className="bento-blueprint relative overflow-hidden border-b border-slate-200/80 py-10 sm:py-14">
          <div className="pointer-events-none absolute -left-24 top-8 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl" />
          <div className="pointer-events-none absolute right-0 top-0 h-[26rem] w-[26rem] rounded-full bg-sky-200/25 blur-3xl" />

          <div className="relative mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            {/* Hero Main Tile */}
            <div className="glass-panel flex flex-col justify-between rounded-3xl p-7 sm:p-10 lg:col-span-7">
              <div>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/70 pb-5">
                  <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-2.5 shadow-sm">
                    <Image
                      src="/images/brand/usa-pharma-logo.png"
                      alt="USA Pharma — Unique System Association"
                      width={210}
                      height={110}
                      priority
                      className="h-16 w-auto object-contain sm:h-20"
                    />
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-blue-900">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    {hero.tagline}
                  </div>
                </div>

                <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.1rem] lg:leading-[1.08]">
                  <span className="text-gradient-brand">{hero.headline}</span>
                </h1>

                <p className="mt-4 max-w-2xl text-base font-medium leading-relaxed text-slate-700 sm:text-lg">
                  {hero.subheadline}
                </p>
              </div>

              <div className="mt-8 space-y-5">
                <div className="flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:brightness-110"
                  >
                    {hero.ctaPrimaryText}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/contact"
                    className="glass-tile inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-slate-900 hover:-translate-y-0.5"
                  >
                    {hero.ctaSecondaryText}
                  </Link>
                </div>

                {/* Featured Mini Product Tiles */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-slate-200/80 pt-5 sm:grid-cols-4">
                  {products.slice(0, 4).map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      className="group flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white/95 p-2.5 text-center transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
                    >
                      <div className="flex h-16 w-full items-center justify-center">
                        {p.primaryImageUrl && (
                          <Image
                            src={p.primaryImageUrl}
                            alt={p.name}
                            width={90}
                            height={90}
                            className="h-full w-auto object-contain transition group-hover:scale-105"
                          />
                        )}
                      </div>
                      <p className="mt-1.5 w-full truncate text-[11px] font-bold text-slate-900">
                        {p.name}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 2x2 Square Bento Mosaic */}
            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              <Link
                href="/products"
                className="group flex aspect-square flex-col justify-between rounded-3xl bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#0284C7] p-6 text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                    Range
                  </span>
                  <ArrowUpRight className="h-5 w-5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div>
                  <p className="font-mono text-4xl font-extrabold sm:text-5xl">
                    0{products.length}
                  </p>
                  <p className="mt-1 text-sm font-bold text-blue-50">
                    Medicinal Formulations
                  </p>
                </div>
              </Link>

              <Link
                href="/quality-assurance"
                className="glass-dark group flex aspect-square flex-col justify-between rounded-3xl p-6 text-white transition hover:-translate-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-sky-400/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                    Standards
                  </span>
                  <ShieldCheck className="h-5 w-5 text-sky-300" />
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white sm:text-3xl">Quality First</p>
                  <p className="mt-1 text-xs font-medium text-slate-300">
                    Transparent &amp; reliable healthcare care
                  </p>
                </div>
              </Link>

              <div className="glass-tile flex aspect-square flex-col justify-between rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Operations
                  </span>
                  <MapPin className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-slate-900">Dehradun</p>
                  <p className="mt-1 text-xs font-bold text-blue-700">
                    Sahastradhara Rd - 248001
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">Uttarakhand</p>
                </div>
              </div>

              <div className="glass-tile flex aspect-square flex-col justify-between rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-800">
                    Head Office
                  </span>
                  <Building2 className="h-5 w-5 text-slate-800" />
                </div>
                <div>
                  <p className="text-xl font-extrabold text-slate-900">Bangalore</p>
                  <p className="mt-1 text-xs font-semibold text-slate-600">
                    Corporate Headquarters
                  </p>
                  <Link
                    href="/contact"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                  >
                    Contact Desk →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Product Showcase */}
        <section className="py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Product Portfolio
                </p>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  USA Pharma Formulations
                </h2>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#0F172A] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-slate-800"
              >
                Explore All Products
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="glass-tile group flex flex-col overflow-hidden rounded-3xl"
                >
                  <Link
                    href={`/products/${product.slug}`}
                    className="relative flex aspect-square max-h-64 w-full items-center justify-center bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-6"
                  >
                    {product.primaryImageUrl && (
                      <Image
                        src={product.primaryImageUrl}
                        alt={`${product.name} - USA Pharma`}
                        width={280}
                        height={280}
                        className="h-full w-auto object-contain transition duration-300 group-hover:scale-105"
                      />
                    )}
                    <span className="absolute left-4 top-4 rounded-xl bg-[#0F172A] px-3 py-1 text-xs font-bold text-white shadow-sm">
                      {product.dosageForm}
                    </span>
                    <span className="absolute right-4 top-4 rounded-xl border border-slate-200 bg-white/95 px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
                      {product._count.ingredients} items
                    </span>
                  </Link>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      {product.category}
                    </p>
                    <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                      <Link href={`/products/${product.slug}`} className="hover:text-blue-700">
                        {product.name}
                      </Link>
                    </h3>
                    {product.shortSummary && (
                      <p className="mt-2 line-clamp-2 text-sm font-medium text-slate-600">
                        {product.shortSummary}
                      </p>
                    )}
                    <div className="mt-auto flex items-center justify-between border-t border-slate-200/70 pt-4 text-xs">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono font-bold text-slate-900">
                        {product.mrpLabel || "MRP on request"}
                      </span>
                      <Link
                        href={`/products/${product.slug}`}
                        className="inline-flex items-center gap-1 font-bold text-blue-700 hover:text-slate-900"
                      >
                        Composition <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Core Pillars Square Bento */}
        <section className="py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Why Choose USA Pharma
              </p>
              <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                Dedicated to Quality &amp; Patient Well-Being
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  title: about.pillars[0]?.title || "Quality First",
                  desc: about.pillars[0]?.description || "",
                },
                {
                  icon: Microscope,
                  title: about.pillars[1]?.title || "Innovation-Driven",
                  desc: about.pillars[1]?.description || "",
                },
                {
                  icon: Layers,
                  title: about.pillars[2]?.title || "Comprehensive Range",
                  desc: about.pillars[2]?.description || "",
                },
                {
                  icon: HeartHandshake,
                  title: about.pillars[3]?.title || "People-Centered",
                  desc: about.pillars[3]?.description || "",
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="glass-tile flex flex-col justify-between rounded-3xl p-6"
                  >
                    <div
                      className={`inline-flex w-fit rounded-2xl bg-gradient-to-br ${pillarGradients[idx % pillarGradients.length]} p-3 text-white shadow-sm`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="mt-5">
                      <h3 className="text-lg font-extrabold text-slate-900">{item.title}</h3>
                      <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-600">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Public Quality Highlight + Corporate Contact Split Bento */}
        <section className="py-14">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="glass-dark flex flex-col justify-between rounded-3xl p-8 text-white sm:p-10 lg:col-span-5">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-sky-400/15 px-3.5 py-1 text-xs font-bold text-sky-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Our Commitment
                </span>
                <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">
                  {about.heroSubtitle}
                </h2>
                <p className="mt-3 text-sm font-medium leading-relaxed text-slate-300">
                  {about.mission}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-slate-900 hover:bg-slate-100"
                >
                  About Us
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/quality-assurance"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/15"
                >
                  Quality Standards
                </Link>
              </div>
            </div>

            <div className="glass-panel flex flex-col justify-between rounded-3xl p-8 sm:p-10 lg:col-span-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Connect with USA Pharma
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  Distribution &amp; Healthcare Enquiries
                </h2>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                    <MapPin className="h-5 w-5 text-blue-600" />
                    <p className="mt-2 text-xs font-bold uppercase text-slate-500">
                      Dehradun Operations
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {offices.operationsAddress}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                    <Building2 className="h-5 w-5 text-slate-800" />
                    <p className="mt-2 text-xs font-bold uppercase text-slate-500">Head Office</p>
                    <p className="mt-1 text-sm font-bold text-slate-900">{offices.headOffice}</p>
                    <a
                      href={`mailto:${offices.email}`}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" /> {offices.email}
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-md hover:brightness-110"
                >
                  Open Enquiry Form
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
