import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { ShieldCheck, FileCheck2, LockKeyhole, ClipboardCheck, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Quality Assurance — USA Pharma",
  description:
    "USA Pharma's commitment to pharmaceutical quality, transparent composition information, and reliable healthcare distribution.",
  alternates: { canonical: "/quality-assurance" },
};

export default function QualityAssurancePage() {
  const pillars = [
    {
      icon: FileCheck2,
      title: "Verified Composition Transparency",
      detail:
        "Every published formulation presents exact, company-confirmed ingredient compositions, strengths, and pack details.",
      gradient: "from-[#0F172A] to-[#1E3A8A]",
    },
    {
      icon: ShieldCheck,
      title: "Strict Quality Standards",
      detail:
        "We uphold rigorous manufacturing and safety standards so healthcare professionals and partners can rely on every unit.",
      gradient: "from-[#1E3A8A] to-[#2563EB]",
    },
    {
      icon: ClipboardCheck,
      title: "Responsible Healthcare Information",
      detail:
        "Medical accuracy always takes precedence—only verified product specifications are communicated publicly.",
      gradient: "from-[#0369A1] to-[#0EA5E9]",
    },
    {
      icon: LockKeyhole,
      title: "Safe Storage & Distribution",
      detail:
        "Products are distributed through authorized stockists and healthcare networks following proper storage practices.",
      gradient: "from-[#1E293B] to-[#334155]",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <main className="flex-1">
        <section className="bento-blueprint border-b border-slate-200 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F172A] px-4 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <ShieldCheck className="h-4 w-4 text-sky-300" />
              Quality Assurance
            </span>
            <h1 className="text-gradient-brand mt-4 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              Uncompromised Quality in Every Formulation
            </h1>
            <p className="mt-4 max-w-2xl text-lg font-medium leading-relaxed text-slate-700">
              At USA Pharma, quality and healthcare accuracy stand at the center of our
              formulations, packaging, and partner distribution.
            </p>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 md:grid-cols-2">
              {pillars.map((p, idx) => {
                const Icon = p.icon;
                return (
                  <div key={idx} className="glass-tile rounded-3xl p-8">
                    <div
                      className={`inline-flex rounded-2xl bg-gradient-to-br ${p.gradient} p-3 text-white shadow-sm`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-xl font-extrabold text-slate-900">{p.title}</h2>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-slate-700">
                      {p.detail}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="glass-dark mt-12 rounded-3xl p-8 text-white sm:p-10">
              <h2 className="text-2xl font-extrabold">
                Need Quality Documentation or Product Information?
              </h2>
              <p className="mt-2 max-w-2xl text-sm font-medium text-slate-300">
                For authorized distributor documentation or product specifications, submit an
                enquiry directly to our team.
              </p>
              <Link
                href="/contact"
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-slate-900 shadow-sm hover:bg-slate-100"
              >
                Contact Quality &amp; Regulatory Desk
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
