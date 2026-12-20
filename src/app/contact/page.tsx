import type { Metadata } from "next";
import React from "react";
import { Mail, MapPin, Building2, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection } from "@/lib/site-content";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { EnquiryForm } from "@/components/EnquiryForm";
import { HeroReveal, Reveal } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact USA Pharma — Dehradun & Bangalore Offices",
  description:
    "Contact USA Pharma (Sahastradhara Road, Dehradun - 248001, Uttarakhand and Head Office Bangalore) for product information, stockist partnerships, and business enquiries.",
  path: "/contact",
});

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; subject?: string }>;
}) {
  const sp = await searchParams;
  const [offices, products] = await Promise.all([
    getSiteContentSection("contact.offices"),
    prisma.product.findMany({
      where: { approvalStatus: "APPROVED", isPublished: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <main id="main-content" className="flex-1">
        <section className="editorial-grid border-b border-slate-200/75 bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
            <HeroReveal delay={0.04} y={12}>
              <div className="inline-flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  Contact &amp; Business Enquiries
                </span>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.12} y={16}>
              <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1628] sm:text-5xl">
                Get in Touch with USA Pharma
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.18} y={12}>
              <p className="mt-4 max-w-2xl text-base leading-[1.7] text-slate-600">
                {offices.enquiryPrompt}
              </p>
            </HeroReveal>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:px-10">
            {/* Architectural Offices Column */}
            <div className="space-y-6 lg:col-span-5">
              <Reveal>
                <div className="editorial-navy rounded-2xl p-8 text-white sm:p-9">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-400">
                    Corporate Presence
                  </p>
                  <h2 className="mt-2.5 text-2xl font-semibold tracking-tight text-white">
                    Offices &amp; Contact Desk
                  </h2>

                  <div className="mt-8 space-y-6">
                    <div className="flex items-start gap-4 border-b border-white/10 pb-5">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" strokeWidth={1.6} />
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          Dehradun Operations
                        </p>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-white">
                          {offices.operationsAddress}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 border-b border-white/10 pb-5">
                      <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" strokeWidth={1.6} />
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          Head Office
                        </p>
                        <p className="mt-1 text-sm font-medium leading-relaxed text-white">
                          {offices.headOffice}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 border-b border-white/10 pb-5">
                      <Mail className="mt-0.5 h-5 w-5 shrink-0 text-sky-300" strokeWidth={1.6} />
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          Email
                        </p>
                        <a
                          href={`mailto:${offices.email}`}
                          className="mt-1 inline-block font-mono text-sm font-medium text-sky-300 transition-colors hover:text-white"
                        >
                          {offices.email}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-slate-300" strokeWidth={1.6} />
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          Business Hours
                        </p>
                        <p className="mt-1 text-sm font-medium text-slate-200">
                          {offices.businessHours}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Enquiry Form Card */}
            <div className="lg:col-span-7">
              <Reveal delay={0.08}>
                <div className="editorial-surface rounded-2xl p-7 sm:p-10">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-blue-700">
                    Direct Submission
                  </p>
                  <h2 className="mt-2 mb-7 text-2xl font-semibold tracking-tight text-[#0A1628]">
                    Submit an Enquiry
                  </h2>
                  <EnquiryForm
                    products={products}
                    initialProductId={sp.product || ""}
                    initialSubject={sp.subject || ""}
                  />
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
