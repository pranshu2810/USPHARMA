import type { Metadata } from "next";
import React from "react";
import { Mail, MapPin, Building2, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getSiteContentSection } from "@/lib/site-content";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";
import { EnquiryForm } from "@/components/EnquiryForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact USA Pharma — Dehradun & Bangalore Offices",
  description:
    "Contact USA Pharma (Sahastradhara Road, Dehradun - 248001, Uttarakhand and Head Office Bangalore) for product information, stockist partnerships, and business enquiries.",
  alternates: { canonical: "/contact" },
};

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

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Contact &amp; Business Enquiries
            </p>
            <h1 className="text-gradient-brand mt-2 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Get in Touch with USA Pharma
            </h1>
            <p className="mt-3 text-base font-medium text-slate-700">{offices.enquiryPrompt}</p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="glass-panel rounded-3xl p-7 space-y-6">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Office &amp; Contact Details
                </h2>

                <div className="flex items-start gap-3.5">
                  <div className="rounded-xl bg-[#0F172A] p-2.5 text-white shadow-sm">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      Dehradun Operations
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {offices.operationsAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="rounded-xl bg-[#1E3A8A] p-2.5 text-white shadow-sm">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      Head Office
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">{offices.headOffice}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="rounded-xl bg-[#2563EB] p-2.5 text-white shadow-sm">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      Email
                    </p>
                    <a
                      href={`mailto:${offices.email}`}
                      className="mt-1 inline-block text-sm font-bold text-blue-700 hover:underline"
                    >
                      {offices.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="rounded-xl bg-slate-800 p-2.5 text-white shadow-sm">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Business Hours
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {offices.businessHours}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="glass-panel rounded-3xl p-7 sm:p-9">
                <h2 className="mb-6 text-xl font-extrabold text-slate-900">Submit an Enquiry</h2>
                <EnquiryForm
                  products={products}
                  initialProductId={sp.product || ""}
                  initialSubject={sp.subject || ""}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
