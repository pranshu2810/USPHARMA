"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, LockKeyhole } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/products", label: "Products" },
  { href: "/quality-assurance", label: "Quality Assurance" },
  { href: "/contact", label: "Contact" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="bg-[#0F172A] text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-sky-300">USA PHARMA</span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span className="hidden sm:inline text-slate-300">
              Dehradun Operations &amp; Bangalore Head Office
            </span>
          </div>
          <a
            href="mailto:usapharma07@gmail.com"
            className="font-semibold text-slate-200 hover:text-white transition-colors"
          >
            usapharma07@gmail.com
          </a>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center focus:outline-none">
          <Image
            src="/images/brand/usa-pharma-logo.png"
            alt="USA Pharma — Unique System Association"
            width={180}
            height={94}
            priority
            className="h-14 w-auto object-contain sm:h-16"
          />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition-all ${
                  active
                    ? "bg-[#0F172A] text-white shadow-sm"
                    : "text-slate-800 hover:bg-slate-100 hover:text-[#0F172A]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
          >
            <LockKeyhole className="h-3.5 w-3.5 text-slate-600" />
            Staff Login
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#2563EB] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
          >
            Enquiry
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-800 hover:bg-slate-100 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white/95 px-4 pb-5 pt-3 backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-bold ${
                    active ? "bg-[#0F172A] text-white" : "text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-center text-sm font-bold text-slate-800"
              >
                Staff Login
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#2563EB] px-3 py-2.5 text-center text-sm font-bold text-white"
              >
                Business Enquiry
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
