import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { Target, Compass, ArrowRight, ArrowUpRight, MapPin, Building2, Mail } from "lucide-react";
import { getSiteContentSection } from "@/lib/site-content";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { HeroReveal, Reveal, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: "About Us — Mission, Vision & Quality Integrity",
  description:
    "Discover USA Pharma's pharmaceutical mission, quality principles, Dehradun operations hub on Sahastradhara Road, and Bangalore Head Office.",
  path: "/about",
});

export default async function AboutPage() {
  const [about, offices] = await Promise.all([
    getSiteContentSection("about.company"),
    getSiteContentSection("contact.offices"),
  ]);
  const orgJsonLd = buildOrganizationJsonLd(offices);
  const aboutPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: "About USA Pharma",
    url: absoluteUrl("/about"),
    about: { "@id": `${absoluteUrl("/")}#organization` },
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([aboutPageJsonLd, orgJsonLd, breadcrumbJsonLd]),
        }}
      />

      <main id="main-content" className="flex-1">
        {/* Editorial Masthead */}
        <section className="editorial-grid border-b border-slate-200/75 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <HeroReveal delay={0.04} y={12}>
              <div className="inline-flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  About USA Pharma
                </span>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.12} y={16}>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1628] sm:text-5xl lg:text-[3.35rem]">
                {about.heroTitle}
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.2} y={14}>
              <p className="mt-5 max-w-2xl text-base leading-[1.7] text-slate-600 sm:text-lg">
                {about.heroSubtitle}
              </p>
            </HeroReveal>
          </div>
        </section>

        {/* Corporate Narrative + Mission / Vision */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:px-10">
            <div className="space-y-12 lg:col-span-7">
              <Reveal>
                <div className="editorial-surface rounded-2xl p-8 sm:p-10">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-blue-700">
                    01 / Who We Are
                  </p>
                  <p className="mt-4 text-lg font-normal leading-[1.7] text-[#0A1628] sm:text-xl">
                    {about.whoWeAre}
                  </p>

                  <div className="mt-8 border-t border-slate-200/80 pt-7">
                    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-700">
                      02 / Our Commitment
                    </p>
                    <p className="mt-3 text-base leading-[1.7] text-slate-600">
                      {about.commitment}
                    </p>
                  </div>

                  <div className="mt-8 border-t border-slate-200/80 pt-7">
                    <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-blue-700">
                      03 / Distribution &amp; Inquiry Model
                    </p>
                    <p className="mt-3 text-sm leading-[1.75] text-slate-600">
                      USA Pharma operates through authorized stockists, medical professionals, and
                      healthcare distribution partners rather than direct consumer e-commerce
                      checkout. Product specification sheets on this website present verified
                      formulation compositions, dosage forms, and pack sizes so partners can review
                      details before reaching our Dehradun or Bangalore enquiry desk.
                    </p>
                  </div>
                </div>
              </Reveal>

              <StaggerGrid className="grid gap-6 sm:grid-cols-2">
                <StaggerItem>
                  <div className="editorial-surface flex h-full flex-col rounded-2xl p-8">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-blue-700">
                        Mission
                      </span>
                      <Target className="h-5 w-5 text-[#0A1628]" strokeWidth={1.6} />
                    </div>
                    <h2 className="mt-5 text-xl font-semibold tracking-tight text-[#0A1628]">
                      Our Mission
                    </h2>
                    <p className="mt-3 text-sm leading-[1.7] text-slate-600">{about.mission}</p>
                  </div>
                </StaggerItem>

                <StaggerItem>
                  <div className="editorial-surface flex h-full flex-col rounded-2xl p-8">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-700">
                        Vision
                      </span>
                      <Compass className="h-5 w-5 text-[#0A1628]" strokeWidth={1.6} />
                    </div>
                    <h2 className="mt-5 text-xl font-semibold tracking-tight text-[#0A1628]">
                      Our Vision
                    </h2>
                    <p className="mt-3 text-sm leading-[1.7] text-slate-600">{about.vision}</p>
                  </div>
                </StaggerItem>
              </StaggerGrid>
            </div>

            {/* Right Column: Navy Pillars Panel + Offices */}
            <div className="space-y-8 lg:col-span-5">
              <Reveal delay={0.1}>
                <div className="editorial-navy rounded-2xl p-8 text-white sm:p-10">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
                    03 / Core Pillars
                  </p>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                    Why Choose USA Pharma
                  </h2>
                  <ul className="mt-8 space-y-6">
                    {about.pillars.map((pillar, i) => (
                      <li
                        key={i}
                        className="border-b border-white/12 pb-5 last:border-0 last:pb-0"
                      >
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-xs text-sky-300">0{i + 1}</span>
                          <p className="text-base font-semibold text-white">{pillar.title}</p>
                        </div>
                        <p className="mt-2 pl-7 text-sm leading-relaxed text-slate-300">
                          {pillar.description}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              <Reveal delay={0.16}>
                <div className="editorial-surface rounded-2xl p-8">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">
                    04 / Corporate Offices
                  </p>
                  <div className="mt-5 space-y-5">
                    <div className="flex items-start gap-3.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" strokeWidth={1.7} />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Dehradun Operations
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#0A1628]">
                          {offices.operationsAddress}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0A1628]" strokeWidth={1.7} />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Head Office
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#0A1628]">
                          {offices.headOffice}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" strokeWidth={1.7} />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Direct Desk
                        </p>
                        <a
                          href={`mailto:${offices.email}`}
                          className="mt-1 inline-block text-sm font-medium text-blue-700 hover:underline"
                        >
                          {offices.email}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 flex flex-wrap gap-3 border-t border-slate-100 pt-6">
                    <Link
                      href="/products"
                      className="inline-flex items-center gap-2 rounded-full bg-[#0A1628] px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#142B4F]"
                    >
                      Explore Products
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/contact"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-5 py-2.5 text-xs font-semibold text-[#0A1628] transition hover:border-[#0A1628]"
                    >
                      Contact Desk
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
