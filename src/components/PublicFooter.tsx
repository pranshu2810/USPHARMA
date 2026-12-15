import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Building2, ShieldCheck } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-[#0F172A] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="inline-block rounded-2xl bg-white px-4 py-2.5 shadow-sm">
              <Image
                src="/images/brand/usa-pharma-footer.png"
                alt="USA Pharma — Unique System Association"
                width={170}
                height={88}
                className="h-12 w-auto object-contain"
              />
            </div>
            <p className="text-sm font-medium leading-relaxed text-slate-300">
              Complementing Your Healing Touch with reliable, safe, and verified pharmaceutical
              and nutraceutical preparations.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Healthcare Range
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Corporate Pages
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-slate-300">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About USA Pharma
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-white transition-colors">
                  Product Catalogue
                </Link>
              </li>
              <li>
                <Link href="/quality-assurance" className="hover:text-white transition-colors">
                  Quality Assurance
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact &amp; Enquiries
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Quick Access
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm font-medium text-slate-300">
              <li>
                <Link href="/products" className="hover:text-white transition-colors">
                  Browse Formulations
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Business &amp; Distribution Enquiry
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white transition-colors">
                  Employee / Admin Sign In
                </Link>
              </li>
              <li>
                <Link href="/sitemap.xml" className="hover:text-white transition-colors">
                  XML Sitemap
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
              Contact Details
            </h3>
            <ul className="mt-4 space-y-3 text-sm font-medium text-slate-300">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                <a href="mailto:usapharma07@gmail.com" className="hover:text-white">
                  usapharma07@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                <span>Sahastradhara Road, Dehradun - 248001, Uttarakhand</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                <span>Head Office: Bangalore</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} USA PHARMA — Unique System Association.</p>
          <p className="text-center sm:text-right">
            Consult a qualified healthcare professional before use.
          </p>
        </div>
      </div>
    </footer>
  );
}
