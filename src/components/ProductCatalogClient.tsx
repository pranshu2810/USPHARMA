"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { m } from "framer-motion";
import { Search, SlidersHorizontal, ArrowUpRight, Pill, PackageCheck } from "lucide-react";

interface CatalogProductItem {
  id: string;
  slug: string;
  name: string;
  genericName: string | null;
  productType: string | null;
  dosageForm: string;
  category: string;
  packSize: string | null;
  mrpLabel: string | null;
  mrpAmount: number | null;
  shortSummary: string | null;
  primaryImageUrl: string | null;
  ingredientsCount: number;
  ingredientSearchText: string;
}

export function ProductCatalogClient({ products }: { products: CatalogProductItem[] }) {
  const [query, setQuery] = useState("");
  const [dosageFilter, setDosageFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"name-asc" | "name-desc" | "mrp-asc" | "mrp-desc">("name-asc");

  const dosageForms = useMemo(
    () => ["ALL", ...Array.from(new Set(products.map((p) => p.dosageForm))).sort()],
    [products]
  );

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(products.map((p) => p.category))).sort()],
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (dosageFilter !== "ALL" && p.dosageForm !== dosageFilter) return false;
      if (categoryFilter !== "ALL" && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.genericName?.toLowerCase().includes(q) ?? false) ||
        (p.shortSummary?.toLowerCase().includes(q) ?? false) ||
        p.dosageForm.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.ingredientSearchText.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "name-desc") return b.name.localeCompare(a.name);
      if (sortBy === "mrp-asc") return (a.mrpAmount ?? 0) - (b.mrpAmount ?? 0);
      return (b.mrpAmount ?? 0) - (a.mrpAmount ?? 0);
    });
  }, [products, query, dosageFilter, categoryFilter, sortBy]);

  return (
    <div className="space-y-12">
      {/* Architectural Search & Filter Toolbar */}
      <div className="editorial-surface rounded-2xl p-6 sm:p-7">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name or key ingredient..."
              aria-label="Search verified products"
              className="w-full rounded-full border border-slate-200 bg-[#FAFBFD] py-2.5 pl-11 pr-4 text-sm font-medium text-[#0A1628] placeholder:text-slate-400 outline-none transition focus:border-[#0A1628] focus:bg-white"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by product category"
              className="w-full rounded-full border border-slate-200 bg-[#FAFBFD] px-4 py-2.5 text-sm font-medium text-[#0A1628] outline-none transition focus:border-[#0A1628] focus:bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "ALL" ? "All Categories" : c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5 md:col-span-4">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort products"
              className="w-full rounded-full border border-slate-200 bg-[#FAFBFD] px-4 py-2.5 text-sm font-medium text-[#0A1628] outline-none transition focus:border-[#0A1628] focus:bg-white"
            >
              <option value="name-asc">Name (A – Z)</option>
              <option value="name-desc">Name (Z – A)</option>
              <option value="mrp-asc">MRP (Low to High)</option>
              <option value="mrp-desc">MRP (High to Low)</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            {dosageForms.map((form) => {
              const active = dosageFilter === form;
              return (
                <button
                  key={form}
                  type="button"
                  onClick={() => setDosageFilter(form)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium tracking-wide transition-all ${
                    active
                      ? "bg-[#0A1628] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0A1628]"
                  }`}
                >
                  {form === "ALL" ? "All Dosage Forms" : form}
                </button>
              );
            })}
          </div>
          <p className="font-mono text-xs text-slate-500">
            Showing <span className="font-semibold text-[#0A1628]">{filtered.length}</span> of{" "}
            {products.length} formulations
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="editorial-surface rounded-2xl p-14 text-center">
          <Pill className="mx-auto h-10 w-10 text-slate-400" strokeWidth={1.5} />
          <h3 className="mt-4 text-lg font-semibold text-[#0A1628]">No matching formulations</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            Try clearing your search or selecting a different dosage form filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDosageFilter("ALL");
              setCategoryFilter("ALL");
            }}
            className="mt-6 rounded-full bg-[#0A1628] px-6 py-2.5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#142B4F]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product, idx) => (
            <m.article
              key={product.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: [0.22, 1, 0.36, 1] }}
              className="group flex flex-col"
            >
              <Link
                href={`/products/${product.slug}`}
                className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F3F6FA] p-8 transition-all duration-500 group-hover:border-slate-300 group-hover:bg-white group-hover:shadow-[0_24px_48px_-24px_rgba(10,22,40,0.16)]"
              >
                {product.primaryImageUrl ? (
                  <Image
                    src={product.primaryImageUrl}
                    alt={`${product.name} — ${product.dosageForm} packaging`}
                    width={380}
                    height={320}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 360px"
                    loading={idx < 3 ? "eager" : "lazy"}
                    className="h-56 w-auto object-contain transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] sm:h-60"
                  />
                ) : (
                  <PackageCheck className="h-16 w-16 text-slate-300" />
                )}
                <span className="absolute left-5 top-5 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                  {product.dosageForm}
                </span>
                {product.productType && (
                  <span className="absolute right-5 top-5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-emerald-700">
                    {product.productType}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col pt-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-blue-700">
                    {product.category}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {product.ingredientsCount} Ingredients
                  </span>
                </div>

                <h2 className="mt-2 text-xl font-semibold tracking-[-0.02em] text-[#0A1628]">
                  <Link
                    href={`/products/${product.slug}`}
                    className="transition-colors hover:text-blue-700"
                  >
                    {product.name}
                  </Link>
                </h2>

                {product.shortSummary && (
                  <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                    {product.shortSummary}
                  </p>
                )}

                <div className="mt-auto pt-6">
                  <div className="flex items-center justify-between border-t border-slate-200/80 pt-4 text-xs">
                    <span className="font-mono font-medium text-slate-700">
                      {product.packSize ? `${product.packSize} · ` : ""}
                      {product.mrpLabel || "On Request"}
                    </span>
                    <Link
                      href={`/products/${product.slug}`}
                      className="inline-flex items-center gap-1 font-medium text-[#0A1628] transition-colors group-hover:text-blue-700"
                    >
                      View Composition
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </m.article>
          ))}
        </div>
      )}
    </div>
  );
}
