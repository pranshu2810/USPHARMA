import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { ShieldCheck, LockKeyhole, Mail, FileText } from "lucide-react";
import { getSiteContentSection } from "@/lib/site-content";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { HeroReveal, Reveal } from "@/components/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy & Data Protection Notice",
  description:
    "How USA Pharma collects, uses, protects, and retains business enquiry and staff information, including non-clinical data boundaries and DPDP rights.",
  path: "/privacy-policy",
});

export default async function PrivacyPolicyPage() {
  const offices = await getSiteContentSection("contact.offices");
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Privacy Policy", path: "/privacy-policy" },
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
          <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-10">
            <HeroReveal delay={0.04} y={12}>
              <div className="inline-flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700">
                  Data Governance &amp; Privacy
                </span>
              </div>
            </HeroReveal>

            <HeroReveal delay={0.12} y={16}>
              <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-[#0A1628] sm:text-5xl">
                Privacy Policy &amp; Data Protection Notice
              </h1>
            </HeroReveal>

            <HeroReveal delay={0.18} y={12}>
              <p className="mt-4 max-w-2xl text-base leading-[1.7] text-slate-600">
                USA Pharma collects only the business contact information necessary to respond to
                product, distribution, and regulatory enquiries.
              </p>
            </HeroReveal>
          </div>
        </section>

        <section className="py-14 sm:py-20">
          <div className="mx-auto max-w-5xl space-y-8 px-5 sm:px-8 lg:px-10">
            <Reveal>
              <article className="editorial-surface rounded-2xl p-8 sm:p-10 space-y-6">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-blue-700" strokeWidth={1.6} />
                  <h2 className="text-xl font-semibold text-[#0A1628]">
                    1. Information We Collect &amp; Purpose Limitation
                  </h2>
                </div>
                <p className="text-sm leading-[1.75] text-slate-600">
                  When you submit an enquiry on our Contact page, we collect only your name, email
                  address, optional phone number, optional firm/clinic name, enquiry category,
                  subject, and message. This information is used strictly to evaluate and respond
                  to your business, stockist, or product specification request.
                </p>

                <div className="border-t border-slate-100 pt-6 flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-emerald-700" strokeWidth={1.6} />
                  <h2 className="text-xl font-semibold text-[#0A1628]">
                    2. Important Non-Clinical Data Boundary
                  </h2>
                </div>
                <p className="text-sm leading-[1.75] text-slate-600">
                  Please <strong>do not submit personal patient medical records, prescriptions,
                  diagnostic reports, or sensitive personal health information</strong> through our
                  public enquiry forms. USA Pharma products should only be used under the guidance
                  of a qualified healthcare professional.
                </p>

                <div className="border-t border-slate-100 pt-6 flex items-center gap-3">
                  <LockKeyhole className="h-5 w-5 text-[#0A1628]" strokeWidth={1.6} />
                  <h2 className="text-xl font-semibold text-[#0A1628]">
                    3. Security, Storage &amp; Access Controls
                  </h2>
                </div>
                <p className="text-sm leading-[1.75] text-slate-600">
                  Enquiry records, internal employee field records, and partner directories are
                  restricted to authorized personnel behind authenticated role-based access controls,
                  TLS encryption in transit, Argon2id credential hashing, CSRF defenses, and audit
                  logging. Personal credentials and secrets are excluded from application logs.
                </p>

                <div className="border-t border-slate-100 pt-6 flex items-center gap-3">
                  <Mail className="h-5 w-5 text-blue-700" strokeWidth={1.6} />
                  <h2 className="text-xl font-semibold text-[#0A1628]">
                    4. Retention, Correction &amp; Erasure Requests (DPDP Act, 2023)
                  </h2>
                </div>
                <p className="text-sm leading-[1.75] text-slate-600">
                  You may request access, correction, withdrawal of consent, or deletion of your
                  submitted enquiry contact information at any time by writing to{" "}
                  <a
                    href={`mailto:${offices.email}`}
                    className="font-medium text-blue-700 hover:underline"
                  >
                    {offices.email}
                  </a>
                  . Formal legal compliance should be reviewed with qualified legal counsel prior to
                  commercial launch.
                </p>

                <div className="border-t border-slate-100 pt-6">
                  <Link
                    href="/contact"
                    className="inline-flex items-center rounded-full bg-[#0A1628] px-6 py-3 text-xs font-semibold tracking-wide text-white transition hover:bg-[#142B4F]"
                  >
                    Return to Contact Desk
                  </Link>
                </div>
              </article>
            </Reveal>
          </div>
        </section>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
