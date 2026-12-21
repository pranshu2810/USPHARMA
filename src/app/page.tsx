import type { Metadata } from "next";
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
  Building2,
  Clock,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection, runWithBuildDbFallback } from "@/lib/site-content";
import { buildOrganizationJsonLd, buildPageMetadata, buildWebsiteJsonLd } from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { HomeMolecularStage } from "@/components/HomeMolecularStage";
import {
  HeroReveal,
  Reveal,
  StaggerGrid,
  StaggerItem,
  ParallaxFloat,
} from "@/components/MotionPrimitives";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "USA Pharma | Verified Medicinal Preparations",
  description:
    "USA Pharma — Complementing Your Healing Touch. Verified pharmaceutical and nutraceutical preparations from Dehradun, Uttarakhand and Bangalore Head Office.",
  path: "/",
});

export default async function HomePage() {
  const [hero, about, offices, products] = await Promise.all([
    getSiteContentSection("home.hero"),
    getSiteContentSection("about.company"),
    getSiteContentSection("contact.offices"),
    runWithBuildDbFallback(
      () =>
        prisma.product.findMany({
          where: { approvalStatus: "APPROVED", isPublished: true },
          include: { _count: { select: { ingredients: true } } },
          orderBy: { name: "asc" },
        }),
      []
    ),
  ]);

  const websiteJsonLd = buildWebsiteJsonLd();
  const orgJsonLd = buildOrganizationJsonLd(offices);

  const pillarIcons = [ShieldCheck, Microscope, Layers, HeartHandshake];
  const formattedCount = String(products.length).padStart(2, "0");

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([orgJsonLd, websiteJsonLd]) }}
      />

      <main id="main-content" className="flex-1">
        {/* 1. Spacious Editorial Hero with Signature 3D Molecular Visual */}
        <section className="editorial-grid relative overflow-hidden border-b border-slate-200/75 bg-gradient-to-b from-white via-[#FAFBFD] to-[#F4F7FB]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-8%] top-[-12%] h-[540px] w-[540px] rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.065),transparent_68%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[-18%] left-[-6%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(21,128,61,0.045),transparent_70%)]"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-12 lg:gap-8 lg:px-10 lg:py-24">
            {/* Editorial Typography Column (NO duplicate logo) */}
            <div className="lg:col-span-6">
              <HeroReveal delay={0.04} y={14}>
                <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white/90 px-4 py-1.5 shadow-2xs">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-700">
                    {hero.tagline}
                  </span>
                </div>
              </HeroReveal>

              <HeroReveal delay={0.12} y={18}>
                <h1 className="mt-7 text-4xl font-semibold leading-[1.06] tracking-[-0.035em] text-[#0A1628] sm:text-5xl lg:text-[3.55rem]">
                  {hero.headline}
                </h1>
              </HeroReveal>

              <HeroReveal delay={0.2} y={16}>
                <p className="mt-6 max-w-xl text-base leading-[1.7] text-slate-600 sm:text-[17px]">
                  {hero.subheadline}
                </p>
              </HeroReveal>

              <HeroReveal delay={0.28} y={14}>
                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <Link
                    href="/products"
                    className="group inline-flex items-center gap-2.5 rounded-full bg-[#0A1628] px-7 py-3.5 text-sm font-medium tracking-wide text-white shadow-sm transition-all duration-300 hover:bg-[#142B4F]"
                  >
                    {hero.ctaPrimaryText}
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-7 py-3.5 text-sm font-medium tracking-wide text-[#0A1628] transition-all duration-300 hover:border-[#0A1628] hover:bg-slate-50"
                  >
                    {hero.ctaSecondaryText}
                  </Link>
                </div>
              </HeroReveal>

              {/* Restrained Architectural Index Strip */}
              <HeroReveal delay={0.36} y={12}>
                <div className="mt-14 grid grid-cols-3 gap-6 border-t border-slate-200/80 pt-7">
                  <div>
                    <p className="font-mono text-2xl font-semibold tracking-tight text-[#0A1628]">
                      {formattedCount}
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      Verified Formulations
                    </p>
                  </div>
                  <div className="border-l border-slate-200/80 pl-5">
                    <p className="font-mono text-sm font-semibold text-[#0A1628]">Dehradun</p>
                    <p className="mt-1.5 text-xs font-medium text-slate-500">
                      Operations Hub
                    </p>
                  </div>
                  <div className="border-l border-slate-200/80 pl-5">
                    <p className="font-mono text-sm font-semibold text-[#0A1628]">Bangalore</p>
                    <p className="mt-1.5 text-xs font-medium text-slate-500">
                      Head Office
                    </p>
                  </div>
                </div>
              </HeroReveal>
            </div>

            {/* Right Column: Interactive 3D Molecular Signature Visual */}
            <div className="relative lg:col-span-6">
              <ParallaxFloat distance={20}>
                <HomeMolecularStage />
              </ParallaxFloat>
              <div className="mt-2 flex items-center justify-center gap-3 text-center lg:justify-end lg:pr-4">
                <span className="h-px w-8 bg-slate-300" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500">
                  Pharmaceutical &amp; Nutraceutical Architecture
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Editorial Corporate Narrative */}
        <section className="border-b border-slate-200/75 bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <Reveal className="lg:col-span-4">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  01 / Who We Are
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#0A1628]">
                  {about.heroSubtitle}
                </h2>
                <Link
                  href="/about"
                  className="group mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#0A1628] transition-colors hover:text-blue-700"
                >
                  <span className="border-b border-[#0A1628]/40 pb-0.5 transition-colors group-hover:border-blue-700">
                    Read our corporate story
                  </span>
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </Reveal>

              <div className="space-y-10 lg:col-span-8">
                <Reveal delay={0.08}>
                  <p className="text-xl font-normal leading-[1.6] tracking-[-0.015em] text-[#0A1628] sm:text-2xl">
                    {about.whoWeAre}
                  </p>
                </Reveal>

                <Reveal delay={0.14}>
                  <div className="grid gap-8 border-t border-slate-200/80 pt-8 sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-700">
                        Our Mission
                      </p>
                      <p className="mt-2.5 text-sm leading-[1.7] text-slate-600">
                        {about.mission}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-blue-700">
                        Our Vision
                      </p>
                      <p className="mt-2.5 text-sm leading-[1.7] text-slate-600">
                        {about.vision}
                      </p>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Premium Editorial Product Showcase */}
        <section className="bg-[#FAFBFD] py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <Reveal>
              <div className="flex flex-col justify-between gap-6 border-b border-slate-200/80 pb-10 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                    02 / Product Portfolio
                  </p>
                  <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#0A1628] sm:text-4xl">
                    Verified Medicinal Preparations
                  </h2>
                </div>
                <Link
                  href="/products"
                  className="group inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#0A1628] transition-all hover:border-[#0A1628]"
                >
                  Explore All {formattedCount} Products
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>

            <StaggerGrid className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product, idx) => (
                <StaggerItem key={product.id}>
                  <article className="group flex h-full flex-col">
                    <Link
                      href={`/products/${product.slug}`}
                      className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F3F6FA] p-8 transition-all duration-500 group-hover:border-slate-300 group-hover:bg-white group-hover:shadow-[0_24px_48px_-24px_rgba(10,22,40,0.16)]"
                    >
                      {product.primaryImageUrl ? (
                        <Image
                          src={product.primaryImageUrl}
                          alt={`${product.name} — ${product.dosageForm} packaging by USA Pharma`}
                          width={380}
                          height={320}
                          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 360px"
                          loading={idx < 3 ? "eager" : "lazy"}
                          className="h-56 w-auto object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] sm:h-60"
                        />
                      ) : null}
                      <span className="absolute left-5 top-5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                        {product.dosageForm}
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col pt-6">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-blue-700">
                          {product.category}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {product._count.ingredients} Ingredients
                        </span>
                      </div>

                      <h3 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[#0A1628]">
                        <Link
                          href={`/products/${product.slug}`}
                          className="transition-colors hover:text-blue-700"
                        >
                          {product.name}
                        </Link>
                      </h3>

                      {product.shortSummary && (
                        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                          {product.shortSummary}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs">
                        <span className="font-mono font-medium text-slate-700">
                          {product.packSize ? `${product.packSize} · ` : ""}
                          {product.mrpLabel || "MRP on request"}
                        </span>
                        <Link
                          href={`/products/${product.slug}`}
                          className="inline-flex items-center gap-1 font-medium text-[#0A1628] transition-colors group-hover:text-blue-700"
                        >
                          Composition
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>

        {/* 4. Refined Editorial Pillars */}
        <section className="border-t border-slate-200/75 bg-white py-24 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <Reveal>
              <div className="max-w-2xl">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-700">
                  03 / Healthcare Philosophy
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#0A1628] sm:text-4xl">
                  Dedicated to Quality &amp; Patient Well-Being
                </h2>
              </div>
            </Reveal>

            <StaggerGrid className="mt-14 grid gap-10 border-t border-slate-200/80 pt-12 sm:grid-cols-2 lg:grid-cols-4">
              {about.pillars.slice(0, 4).map((pillar, idx) => {
                const Icon = pillarIcons[idx % pillarIcons.length];
                return (
                  <StaggerItem key={idx}>
                    <div className="flex flex-col">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                        <span className="font-mono text-xs font-medium text-slate-400">
                          0{idx + 1}
                        </span>
                        <Icon className="h-5 w-5 text-[#0A1628]" strokeWidth={1.6} />
                      </div>
                      <h3 className="mt-5 text-lg font-semibold tracking-[-0.015em] text-[#0A1628]">
                        {pillar.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-[1.7] text-slate-600">
                        {pillar.description}
                      </p>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          </div>
        </section>

        {/* 5. Dehradun & Bangalore Architectural Presence */}
        <section className="editorial-navy relative overflow-hidden py-24 text-white sm:py-32">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.12),transparent_70%)]"
          />

          <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <div className="grid gap-14 lg:grid-cols-12 lg:items-start">
              <Reveal className="lg:col-span-5">
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
                  04 / Corporate Footprint
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
                  Dehradun Operations &amp; Bangalore Head Office
                </h2>
                <p className="mt-5 text-base leading-[1.7] text-slate-300">
                  {about.commitment}
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/quality-assurance"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-xs font-semibold tracking-wide text-[#0A1628] transition hover:bg-slate-100"
                  >
                    Quality Standards
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 rounded-full border border-white/25 px-6 py-3 text-xs font-semibold tracking-wide text-white transition hover:bg-white/10"
                  >
                    Connect With Us
                  </Link>
                </div>
              </Reveal>

              <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
                <Reveal delay={0.08}>
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-8 backdrop-blur-sm">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-sky-300">
                          Operations Hub
                        </span>
                        <MapPin className="h-5 w-5 text-sky-300" strokeWidth={1.6} />
                      </div>
                      <h3 className="mt-5 text-2xl font-semibold tracking-tight text-white">
                        Dehradun
                      </h3>
                      <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                        Uttarakhand, India
                      </p>
                      <p className="mt-5 border-t border-white/10 pt-5 text-sm leading-relaxed text-slate-200">
                        {offices.operationsAddress}
                      </p>
                    </div>
                    <p className="mt-6 flex items-center gap-2 font-mono text-xs text-slate-400">
                      <Clock className="h-3.5 w-3.5 text-emerald-400" />
                      {offices.businessHours}
                    </p>
                  </div>
                </Reveal>

                <Reveal delay={0.16}>
                  <div className="flex h-full flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.04] p-8 backdrop-blur-sm">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-300">
                          Corporate Desk
                        </span>
                        <Building2 className="h-5 w-5 text-emerald-300" strokeWidth={1.6} />
                      </div>
                      <h3 className="mt-5 text-2xl font-semibold tracking-tight text-white">
                        Bangalore
                      </h3>
                      <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                        Karnataka, India
                      </p>
                      <p className="mt-5 border-t border-white/10 pt-5 text-sm leading-relaxed text-slate-200">
                        {offices.headOffice}
                      </p>
                    </div>
                    <a
                      href={`mailto:${offices.email}`}
                      className="mt-6 inline-flex items-center gap-2 font-mono text-xs font-medium text-sky-300 transition-colors hover:text-white"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {offices.email}
                    </a>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Understated Distribution & Enquiry Invitation */}
        <section className="border-t border-slate-200/75 bg-white py-20 sm:py-24">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 sm:px-8 lg:flex-row lg:items-center lg:px-10">
            <Reveal className="max-w-2xl">
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                05 / Business &amp; Healthcare Desk
              </p>
              <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-[#0A1628] sm:text-3xl">
                Distribution Partnerships &amp; Product Enquiries
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                {offices.enquiryPrompt}
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <Link
                href="/contact"
                className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#0A1628] px-8 py-4 text-sm font-medium tracking-wide text-white shadow-sm transition-all hover:bg-[#142B4F]"
              >
                Open Enquiry Form
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
