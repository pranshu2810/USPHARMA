"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { m, AnimatePresence } from "framer-motion";
import { Menu, X, ArrowUpRight, LockKeyhole } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Products" },
  { href: "/quality-assurance", label: "Quality Assurance" },
  { href: "/contact", label: "Contact" },
];

interface PublicOfficesProps {
  email?: string;
  operationsAddress?: string;
  headOffice?: string;
}

export function PublicHeader({ offices }: { offices?: PublicOfficesProps }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const contactEmail = offices?.email || "usapharma07@gmail.com";

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/75 bg-white/88 backdrop-blur-xl">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-full focus:bg-[#0A1628] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Subtle architectural corporate utility line */}
      <div className="border-b border-slate-100 bg-[#FAFBFD]/90 text-[11px] tracking-wide text-slate-500">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-1.5 sm:px-8 lg:px-10">
          <div className="flex items-center gap-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            <span className="font-medium text-slate-700">USA Pharma</span>
            <span className="hidden text-slate-300 sm:inline">/</span>
            <span className="hidden text-slate-500 sm:inline">
              Dehradun Operations &amp; {offices?.headOffice || "Bangalore Head Office"}
            </span>
          </div>
          <a
            href={`mailto:${contactEmail}`}
            className="font-medium text-slate-600 transition-colors hover:text-[#0A1628]"
          >
            {contactEmail}
          </a>
        </div>
      </div>

      {/* Main editorial navigation */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-3.5 sm:px-8 lg:px-10">
        <Link
          href="/"
          aria-label="USA Pharma Home"
          className="flex shrink-0 items-center focus:outline-none"
        >
          <Image
            src="/images/brand/usa-pharma-logo.png"
            alt="USA Pharma — Unique System Association"
            width={185}
            height={96}
            priority
            className="h-12 w-auto object-contain sm:h-14"
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-2 text-[14px] font-medium tracking-[-0.01em] transition-colors ${
                  active ? "text-[#0A1628]" : "text-slate-600 hover:text-[#0A1628]"
                }`}
              >
                {item.label}
                {active && (
                  <m.span
                    layoutId="usa-pharma-nav-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-[#0A1628]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <Link
            href="/login"
            rel="nofollow"
            className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold tracking-wide text-slate-600 transition-colors hover:text-[#0A1628]"
          >
            <LockKeyhole className="h-3.5 w-3.5 text-slate-400" />
            Staff Login
          </Link>
          <Link
            href="/contact"
            className="group inline-flex items-center gap-1.5 rounded-full bg-[#0A1628] px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition-all hover:bg-[#142B4F]"
          >
            Enquiry
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2.5 text-[#0A1628] transition hover:bg-slate-50 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <m.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-slate-200/80 bg-white lg:hidden"
          >
            <nav className="flex flex-col gap-1 px-5 py-5">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-4 py-3 text-sm font-medium transition ${
                      active
                        ? "bg-slate-100 font-semibold text-[#0A1628]"
                        : "text-slate-600 hover:bg-slate-50 hover:text-[#0A1628]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4">
                <Link
                  href="/login"
                  rel="nofollow"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-slate-200 px-4 py-2.5 text-center text-sm font-medium text-slate-700"
                >
                  Staff Login
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-[#0A1628] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Business Enquiry
                </Link>
              </div>
            </nav>
          </m.div>
        )}
      </AnimatePresence>
    </header>
  );
}
