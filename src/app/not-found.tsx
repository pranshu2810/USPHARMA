import React from "react";
import Link from "next/link";
import { ArrowRight, FileQuestion } from "lucide-react";
import { DEFAULT_SITE_CONTENT } from "@/lib/site-content";
import { PublicHeader } from "@/components/PublicHeader";
import { PublicFooter } from "@/components/PublicFooter";

export default function NotFound() {
  const offices = DEFAULT_SITE_CONTENT["contact.offices"];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] text-[#0A1628]">
      <PublicHeader offices={offices} />

      <main id="main-content" className="flex flex-1 items-center justify-center px-5 py-20 sm:px-8">
        <div className="editorial-surface max-w-xl rounded-2xl p-8 text-center sm:p-12">
          <FileQuestion className="mx-auto h-12 w-12 text-blue-700" strokeWidth={1.5} />
          <p className="mt-5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-slate-500">
            404 / Page Not Found
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#0A1628]">
            The Requested Page Could Not Be Found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            The URL may have moved or is no longer available. Browse our verified formulations or
            contact our Dehradun and Bangalore desk directly.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-full bg-[#0A1628] px-6 py-3 text-xs font-semibold tracking-wide text-white transition hover:bg-[#142B4F]"
            >
              Browse Formulations
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center rounded-full border border-slate-300 bg-white px-6 py-3 text-xs font-semibold text-[#0A1628] transition hover:border-[#0A1628]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter offices={offices} />
    </div>
  );
}
