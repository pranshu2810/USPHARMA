import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { ShieldCheck, Target, Compass, ArrowRight, MapPin, Building2 } from "lucide-react";
import { getSiteContentSection } from "@/lib/site-content";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About USA Pharma — Mission, Vision & Pharmaceutical Integrity",
  description:
    "Learn about USA Pharma, our commitment to safe and verified medicinal preparations, operations in Dehradun, Uttarakhand, and Head Office in Bangalore.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const [about, offices] = await Promise.all([
    getSiteContentSection("about.company"),
    getSiteContentSection("contact.offices"),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <main className="flex-1">
        <section className="bento-blueprint border-b border-slate-200 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              About USA Pharma
            </p>
            <h1 className="text-gradient-brand mt-2 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              {about.heroTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-lg font-medium text-slate-700">
              {about.heroSubtitle}
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="space-y-6 lg:col-span-7">
              <div className="glass-panel rounded-3xl p-8 space-y-5">
                <h2 className="text-2xl font-extrabold text-slate-900">Who We Are</h2>
                <p className="text-base font-medium leading-relaxed text-slate-700">
                  {about.whoWeAre}
                </p>

                <h3 className="pt-2 text-xl font-extrabold text-slate-900">Our Commitment</h3>
                <p className="text-base font-medium leading-relaxed text-slate-700">
                  {about.commitment}
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="glass-tile rounded-3xl p-6">
                  <div className="inline-flex rounded-xl bg-blue-50 p-2.5 text-blue-700">
                    <Target className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-slate-900">Our Mission</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-slate-700">
                    {about.mission}
                  </p>
                </div>
                <div className="glass-tile rounded-3xl p-6">
                  <div className="inline-flex rounded-xl bg-sky-50 p-2.5 text-sky-700">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-slate-900">Our Vision</h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-slate-700">
                    {about.vision}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-5">
              <div className="glass-dark rounded-3xl p-8 text-white">
                <ShieldCheck className="h-8 w-8 text-sky-300" />
                <h3 className="mt-4 text-xl font-extrabold">Why Choose USA Pharma?</h3>
                <ul className="mt-5 space-y-4">
                  {about.pillars.map((pillar, i) => (
                    <li key={i} className="border-b border-white/15 pb-3 last:border-0 last:pb-0">
                      <p className="font-bold text-white">{pillar.title}</p>
                      <p className="mt-1 text-sm text-slate-300">{pillar.description}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="glass-panel rounded-3xl p-6 space-y-3">
                <h3 className="text-base font-extrabold text-slate-900">Offices</h3>
                <div className="flex items-start gap-2.5 text-sm font-medium text-slate-700">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>{offices.operationsAddress}</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm font-medium text-slate-700">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                  <span>{offices.headOffice}</span>
                </div>
                <Link
                  href="/products"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline"
                >
                  Explore Products <ArrowRight className="h-4 w-4" />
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
