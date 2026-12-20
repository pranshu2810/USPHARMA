import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { ShieldCheck, FileCheck2, LockKeyhole, ClipboardCheck, ArrowRight } from "lucide-react";
import { getSiteContentSection } from "@/lib/site-content";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { HeroReveal, Reveal, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Quality Assurance — USA Pharma",
  description:
    "USA Pharma's commitment to pharmaceutical quality, transparent composition information, and reliable healthcare distribution.",
  path: "/quality-assurance",
});

export default async function QualityAssurancePage() {
  const offices = await getSiteContentSection("contact.offices");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Quality Assurance", path: "/quality-assurance" },
  ]);
  const pillars = [
    {
      icon: FileCheck2,
      title: "Verified Composition Transparency",
      detail:
        "Every published formulation presents exact, company-confirmed ingredient compositions, strengths, and pack details.",
      accent: "text-blue-700",
    },
    {
      icon: ShieldCheck,
      title: "Strict Quality Standards",
      detail:
        "We uphold rigorous manufacturing and safety standards so healthcare professionals and partners can rely on every unit.",
      accent: "text-emerald-700",
    },
    {
      icon: ClipboardCheck,
      title: "Responsible Healthcare Information",
      detail:
        "Medical accuracy always takes precedence—only verified product specifications are communicated publicly.",
      accent: "text-[#0A1628]",
    },
    {
      icon: LockKeyhole,
      title: "Safe Storage & Distribution",
      detail:
        "Products are distributed through authorized stockists and healthcare networks following proper storage practices.",
      accent: "text-sky-700",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <main id="main-content" className="flex-1">
        <section className="editorial-grid border-b border-slate-200/75 bg-white py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <HeroReveal delay={0.04} y={12}>
              <div className="inline-flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  Quality Assurance
                </span>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.12} y={16}>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1628] sm:text-5xl lg:text-[3.35rem]">
                Uncompromised Quality in Every Formulation
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.2} y={14}>
              <p className="mt-5 max-w-2xl text-base leading-[1.7] text-slate-600 sm:text-lg">
                At USA Pharma, quality and healthcare accuracy stand at the center of our
                formulations, packaging, and partner distribution.
              </p>
            </HeroReveal>
          </div>
        </section>

        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <StaggerGrid className="grid gap-8 md:grid-cols-2">
              {pillars.map((p, idx) => {
                const Icon = p.icon;
                return (
                  <StaggerItem key={idx}>
                    <div className="editorial-surface flex h-full flex-col justify-between rounded-2xl p-8 sm:p-10">
                      <div>
                        <div className="flex items-center justify-between border-b border-slate-100 pb-5">
                          <span className="font-mono text-xs font-medium text-slate-400">
                            0{idx + 1} / STANDARD
                          </span>
                          <Icon className={`h-5 w-5 ${p.accent}`} strokeWidth={1.6} />
                        </div>
                        <h2 className="mt-6 text-2xl font-semibold tracking-tight text-[#0A1628]">
                          {p.title}
                        </h2>
                        <p className="mt-3 text-base leading-[1.7] text-slate-600">
                          {p.detail}
                        </p>
                      </div>
                    </div>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>

            <Reveal delay={0.12}>
              <div className="editorial-navy mt-14 flex flex-col items-start justify-between gap-8 rounded-2xl p-8 text-white sm:p-12 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
                    Regulatory &amp; Partner Support
                  </p>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Need Quality Documentation or Product Information?
                  </h2>
                  <p className="mt-3 text-sm leading-[1.7] text-slate-300 sm:text-base">
                    For authorized distributor documentation or product specifications, submit an
                    enquiry directly to our team.
                  </p>
                </div>

                <Link
                  href="/contact"
                  className="group inline-flex shrink-0 items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#0A1628] transition hover:bg-slate-100"
                >
                  Contact Quality &amp; Regulatory Desk
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
