import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin, Building2 } from "lucide-react";

interface PublicFooterOffices {
  email?: string;
  operationsAddress?: string;
  headOffice?: string;
}

export function PublicFooter({ offices }: { offices?: PublicFooterOffices }) {
  const contactEmail = offices?.email || "usapharma07@gmail.com";
  const operationsAddress =
    offices?.operationsAddress || "Sahastradhara Road, Dehradun - 248001, Uttarakhand";
  const headOffice = offices?.headOffice || "Bangalore (Head Office)";

  return (
    <footer className="border-t border-slate-200/80 bg-[#071120] text-slate-300">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-5 lg:col-span-4">
            <div className="inline-block rounded-xl bg-white px-4 py-2.5 shadow-sm">
              <Image
                src="/images/brand/usa-pharma-logo.png"
                alt="USA Pharma — Unique System Association"
                width={170}
                height={88}
                className="h-11 w-auto object-contain"
              />
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-slate-400">
              Complementing Your Healing Touch with reliable, safe, and verified pharmaceutical
              and nutraceutical preparations.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              Verified Healthcare Formulations
            </div>
          </div>

          {/* Corporate Pages */}
          <div className="lg:col-span-2">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Company
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              <li>
                <Link href="/" className="transition-colors hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-white">
                  About USA Pharma
                </Link>
              </li>
              <li>
                <Link href="/products" className="transition-colors hover:text-white">
                  Product Catalogue
                </Link>
              </li>
              <li>
                <Link href="/quality-assurance" className="transition-colors hover:text-white">
                  Quality Assurance
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Contact &amp; Enquiries
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources & Portals */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Access
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              <li>
                <Link href="/products" className="transition-colors hover:text-white">
                  Browse Formulations
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-white">
                  Distribution &amp; Partner Desk
                </Link>
              </li>
              <li>
                <Link href="/login" rel="nofollow" className="transition-colors hover:text-white">
                  Employee / Admin Portal
                </Link>
              </li>
              <li>
                <Link href="/quality-assurance" className="transition-colors hover:text-white">
                  Quality &amp; Verification
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Presence & Contact */}
          <div className="lg:col-span-3">
            <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Locations &amp; Desk
            </h3>
            <ul className="mt-5 space-y-4 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Dehradun Operations
                  </p>
                  <p className="mt-0.5 text-slate-200">{operationsAddress}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Head Office
                  </p>
                  <p className="mt-0.5 text-slate-200">{headOffice}</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <a href={`mailto:${contactEmail}`} className="text-slate-200 hover:text-white">
                  {contactEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} USA PHARMA — Unique System Association.</p>
          <p>Consult a qualified healthcare professional before use.</p>
        </div>
      </div>
    </footer>
  );
}
