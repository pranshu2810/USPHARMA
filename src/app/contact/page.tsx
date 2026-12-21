import type { Metadata } from "next";
import React from "react";
import { Mail, MapPin, Building2, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection } from "@/lib/site-content";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildPageMetadata,
} from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { EnquiryForm } from "@/components/EnquiryForm";
import { HeroReveal, Reveal } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ product?: string; subject?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const hasQuery = Boolean(sp.product || sp.subject);
  return buildPageMetadata({
    title: "Contact Us — Dehradun & Bangalore Offices",
    description:
      "Contact USA Pharma in Dehradun (Sahastradhara Road) or Head Office Bangalore for verified product details, distribution enquiries, and stockist support.",
    path: "/contact",
    noIndex: hasQuery,
  });
}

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
      select: { id: true, slug: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const matchedProduct = sp.product
    ? products.find((p) => p.slug === sp.product || p.id === sp.product)
    : undefined;
  const orgJsonLd = buildOrganizationJsonLd(offices);
  const contactPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contact USA Pharma",
    url: absoluteUrl("/contact"),
    mainEntity: { "@id": `${absoluteUrl("/")}#organization` },
  };
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([contactPageJsonLd, orgJsonLd, breadcrumbJsonLd]),
        }}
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
                    products={products.map(({ id, name }) => ({ id, name }))}
                    initialProductId={matchedProduct?.id || ""}
                    initialSubject={
                      sp.subject ||
                      (matchedProduct ? `Product Enquiry: ${matchedProduct.name}` : "")
                    }
                  />
                </div>
              </Reveal>

              <Reveal delay={0.12}>
                <div className="editorial-surface mt-6 rounded-2xl p-7 sm:p-8">
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-emerald-700">
                    Direct Distribution Desk
                  </p>
                  <h3 className="mt-2 text-lg font-semibold text-[#0A1628]">
                    How Product &amp; Stockist Enquiries Are Handled
                  </h3>
                  <p className="mt-2 text-sm leading-[1.7] text-slate-600">
                    USA Pharma supplies verified pharmaceutical and nutraceutical preparations
                    through healthcare professionals, pharmacies, and authorized regional
                    stockists. Once you submit this enquiry form, our team reviews your selected
                    formulation and territory requirements from our Dehradun Operations Hub or
                    Bangalore Head Office and responds directly via email or phone during business
                    hours.
                  </p>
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
