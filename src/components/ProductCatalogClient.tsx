"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, SlidersHorizontal, ArrowUpRight, Pill, PackageCheck } from "lucide-react";

export interface CatalogProductItem {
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
    <div className="space-y-8">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name or key ingredient..."
              aria-label="Search verified products"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm font-semibold text-slate-900 placeholder:text-slate-500 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by product category"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-600"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "ALL" ? "All Categories" : c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 md:col-span-4">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-blue-600" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort products"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-blue-600"
            >
              <option value="name-asc">Name (A – Z)</option>
              <option value="name-desc">Name (Z – A)</option>
              <option value="mrp-asc">MRP (Low to High)</option>
              <option value="mrp-desc">MRP (High to Low)</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            {dosageForms.map((form) => {
              const active = dosageFilter === form;
              return (
                <button
                  key={form}
                  type="button"
                  onClick={() => setDosageFilter(form)}
                  className={`rounded-xl px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-[#0F172A] text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {form === "ALL" ? "All Dosage Forms" : form}
                </button>
              );
            })}
          </div>
          <p className="text-xs font-bold text-slate-700">
            Showing <span className="text-blue-700">{filtered.length}</span> of{" "}
            {products.length} products
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <Pill className="mx-auto h-10 w-10 text-blue-600" />
          <h3 className="mt-3 text-lg font-extrabold text-slate-900">No matching products</h3>
          <p className="mt-1 text-sm font-medium text-slate-600">
            Try clearing your search or selecting a different dosage form filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDosageFilter("ALL");
              setCategoryFilter("ALL");
            }}
            className="mt-4 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-bold text-white"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <article
              key={product.id}
              className="glass-tile group flex flex-col overflow-hidden rounded-3xl"
            >
              <Link
                href={`/products/${product.slug}`}
                className="relative flex aspect-square max-h-64 items-center justify-center bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-6"
              >
                {product.primaryImageUrl ? (
                  <Image
                    src={product.primaryImageUrl}
                    alt={`${product.name} packaging`}
                    width={320}
                    height={320}
                    className="h-full w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <PackageCheck className="h-16 w-16 text-slate-300" />
                )}
                <span className="absolute left-4 top-4 rounded-xl bg-[#0F172A] px-3 py-1 text-xs font-bold text-white shadow-sm">
                  {product.dosageForm}
                </span>
                {product.productType && (
                  <span className="absolute right-4 top-4 rounded-xl border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800">
                    {product.productType}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  {product.category}
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                  <Link href={`/products/${product.slug}`} className="hover:text-blue-700">
                    {product.name}
                  </Link>
                </h2>

                {product.shortSummary && (
                  <p className="mt-2.5 line-clamp-2 text-sm font-medium leading-relaxed text-slate-600">
                    {product.shortSummary}
                  </p>
                )}

                <div className="mt-auto pt-5">
                  <div className="flex items-center justify-between border-t border-slate-200/70 pt-4 text-xs">
                    <div>
                      <span className="font-semibold text-slate-500">Pack / MRP</span>
                      <p className="mt-0.5 font-mono text-sm font-extrabold text-slate-900">
                        {product.packSize ? `${product.packSize} • ` : ""}
                        {product.mrpLabel || "On Request"}
                      </p>
                    </div>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-800">
                      {product.ingredientsCount} items
                    </span>
                  </div>

                  <Link
                    href={`/products/${product.slug}`}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
                  >
                    View Composition
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
