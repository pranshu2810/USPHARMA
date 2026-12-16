"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  Pill,
  Users,
  ShieldCheck,
  LogOut,
  ExternalLink,
  TrendingUp,
  ArrowUpRight,
  ClipboardCheck,
  Database,
  Stethoscope,
} from "lucide-react";
import { AdminProductsTab } from "@/components/admin/AdminProductsTab";
import { AdminOperationsTab } from "@/components/admin/AdminOperationsTab";
import { AdminGovernanceTab } from "@/components/admin/AdminGovernanceTab";
import { apiFetch } from "@/lib/api-client";

interface OverviewData {
  kpis: {
    publishedProducts: number;
    productsByStatus: { approvalStatus: string; _count: number }[];
    activeEmployees: number;
    activeDoctors: number;
    activeChemists: number;
    activeTerritories: number;
    visitReports: { pending: number; approved: number; rejected: number };
    todayAttendanceCount: number;
    enquiriesByStatus: { status: string; _count: number }[];
  };
  employeePerformance: {
    id: string;
    name: string;
    employeeCode: string | null;
    designation: string;
    territoryName: string;
    monthlyTarget: number;
    approvedVisits: number;
    pendingVisits: number;
    rejectedVisits: number;
    assignedVisits: number;
    attainmentPct: number;
  }[];
  recentAudits: {
    id: string;
    action: string;
    summary: string;
    createdAt: string;
    actor: { name: string } | null;
  }[];
}

export function AdminPortalClient({
  user,
}: {
  user: { name: string; email: string; roleName: string; roleCode: string; permissions: string[] };
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "products" | "operations" | "governance">(
    "overview"
  );
  const [overview, setOverview] = useState<OverviewData | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      setOverview(await res.json());
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="bento-blueprint relative min-h-screen overflow-x-hidden pb-14">
      <div className="pointer-events-none fixed -left-28 top-24 h-80 w-80 rounded-full bg-blue-300/15 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 bottom-12 h-96 w-96 rounded-full bg-sky-300/15 blur-3xl" />

      <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0F172A] text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="rounded-xl bg-white px-2.5 py-1 shadow-sm">
              <Image
                src="/images/brand/usa-pharma-logo.png"
                alt="USA Pharma — Unique System Association"
                width={116}
                height={60}
                className="h-9 w-auto object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">
                USA Pharma Admin Control Center
              </p>
              <p className="text-xs font-medium text-sky-200">
                {user.name} • {user.roleName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
            >
              Public Site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5 text-blue-700" /> Sign Out
            </button>
          </div>
        </div>

        <div className="border-t border-slate-800 bg-[#0B1120]">
          <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
            {[
              { key: "overview", label: "Bento Overview", icon: LayoutDashboard },
              { key: "products", label: "Products & Approvals", icon: Pill },
              { key: "operations", label: "Employees, Doctors & Visits", icon: Users },
              { key: "governance", label: "Enquiries, CMS, Roles & Backups", icon: ShieldCheck },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as typeof activeTab)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    activeTab === tab.key
                      ? "bg-[#2563EB] text-white shadow-sm"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Brand Banner Tile inside Main Dashboard */}
            <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-3xl px-6 py-4">
              <div className="flex items-center gap-4">
                <Image
                  src="/images/brand/usa-pharma-logo.png"
                  alt="USA Pharma — Unique System Association"
                  width={132}
                  height={68}
                  className="h-11 w-auto object-contain"
                />
                <div className="border-l border-slate-200 pl-4">
                  <p className="text-sm font-extrabold text-slate-900">
                    Operations &amp; Website Governance Dashboard
                  </p>
                  <p className="text-xs font-medium text-slate-600">
                    Real-time relational metrics across products, field teams, doctors, and enquiries.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-800">
                Admin Session Active
              </span>
            </div>

            {/* Top 4 Square/Modular KPI Bento Tiles */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="glass-tile flex flex-col justify-between rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Published Products
                  </p>
                  <div className="rounded-xl bg-[#0F172A] p-2 text-white">
                    <Pill className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 font-mono text-4xl font-extrabold text-slate-900">
                  {overview?.kpis.publishedProducts ?? "—"}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  Approved &amp; live on public site
                </p>
              </div>

              <div className="glass-tile flex flex-col justify-between rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                    Pending Visit Reviews
                  </p>
                  <div className="rounded-xl bg-amber-500 p-2 text-white">
                    <ClipboardCheck className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 font-mono text-4xl font-extrabold text-amber-950">
                  {overview?.kpis.visitReports.pending ?? "—"}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  Approved: {overview?.kpis.visitReports.approved ?? 0} • Rejected:{" "}
                  {overview?.kpis.visitReports.rejected ?? 0}
                </p>
              </div>

              <div className="glass-tile flex flex-col justify-between rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                    Field Attendance
                  </p>
                  <div className="rounded-xl bg-[#1E3A8A] p-2 text-white">
                    <Users className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 font-mono text-4xl font-extrabold text-slate-900">
                  {overview?.kpis.todayAttendanceCount ?? 0}
                  <span className="text-base font-bold text-blue-700">
                    /{overview?.kpis.activeEmployees ?? 0}
                  </span>
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-600">Checked in today</p>
              </div>

              <div className="glass-tile flex flex-col justify-between rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-800">
                    Doctors &amp; Chemists
                  </p>
                  <div className="rounded-xl bg-[#2563EB] p-2 text-white">
                    <Stethoscope className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 font-mono text-4xl font-extrabold text-slate-900">
                  {(overview?.kpis.activeDoctors ?? 0) + (overview?.kpis.activeChemists ?? 0)}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {overview?.kpis.activeDoctors ?? 0} doctors •{" "}
                  {overview?.kpis.activeChemists ?? 0} chemists •{" "}
                  {overview?.kpis.activeTerritories ?? 0} territories
                </p>
              </div>
            </div>

            {/* Asymmetric Bento Split */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass-panel rounded-3xl p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Employee Performance Tiles (Approved Visits)
                    </h2>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
                    Live DB metrics
                  </span>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  {(overview?.employeePerformance || []).map((emp) => (
                    <div
                      key={emp.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-extrabold text-slate-900">{emp.name}</p>
                          <p className="font-mono text-[11px] font-bold text-blue-700">
                            {emp.employeeCode} • {emp.territoryName}
                          </p>
                        </div>
                        <span className="rounded-lg bg-[#0F172A] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          {emp.attainmentPct}%
                        </span>
                      </div>

                      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0F172A] to-[#2563EB]"
                          style={{ width: `${Math.min(emp.attainmentPct, 100)}%` }}
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                        <div className="rounded-lg bg-blue-50 py-1.5 text-blue-900">
                          Approved: {emp.approvedVisits}
                        </div>
                        <div className="rounded-lg bg-amber-50 py-1.5 text-amber-900">
                          Pending: {emp.pendingVisits}
                        </div>
                        <div className="rounded-lg bg-slate-100 py-1.5 text-slate-900">
                          Goal: {emp.monthlyTarget}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6 lg:col-span-5">
                <div className="grid grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab("products")}
                    className="glass-dark group flex flex-col justify-between rounded-3xl p-5 text-left text-white transition hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <Pill className="h-5 w-5 text-sky-300" />
                      <ArrowUpRight className="h-4 w-4 text-sky-300" />
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-bold">Products &amp; Approvals</p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-300">
                        Archive, Delete, Approve
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("operations")}
                    className="glass-tile group flex flex-col justify-between rounded-3xl p-5 text-left"
                  >
                    <div className="flex items-center justify-between">
                      <Users className="h-5 w-5 text-blue-600" />
                      <ArrowUpRight className="h-4 w-4 text-slate-700" />
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-bold text-slate-900">Staff &amp; Doctors</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-blue-700">
                        Edit &amp; Delete CRM
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("operations")}
                    className="glass-tile group flex flex-col justify-between rounded-3xl p-5 text-left"
                  >
                    <div className="flex items-center justify-between">
                      <ClipboardCheck className="h-5 w-5 text-slate-800" />
                      <ArrowUpRight className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-bold text-slate-900">Visit Approvals</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-blue-700">
                        {overview?.kpis.visitReports.pending ?? 0} pending review
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab("governance")}
                    className="glass-tile group flex flex-col justify-between rounded-3xl p-5 text-left"
                  >
                    <div className="flex items-center justify-between">
                      <Database className="h-5 w-5 text-blue-600" />
                      <ArrowUpRight className="h-4 w-4 text-slate-700" />
                    </div>
                    <div className="mt-4">
                      <p className="text-sm font-bold text-slate-900">CMS &amp; Backups</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-blue-700">
                        Site content &amp; snapshots
                      </p>
                    </div>
                  </button>
                </div>

                <div className="glass-panel rounded-3xl p-5">
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-800">
                    Recent Activity &amp; Audit Feed
                  </h2>
                  <div className="max-h-64 divide-y divide-slate-200/80 overflow-y-auto pr-1">
                    {(overview?.recentAudits || []).map((a) => (
                      <div key={a.id} className="py-2.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                            {a.action}
                          </span>
                          <span className="font-mono text-[10px] font-medium text-slate-500">
                            {new Date(a.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 font-semibold text-slate-900">{a.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "products" && <AdminProductsTab permissions={user.permissions} />}
        {activeTab === "operations" && <AdminOperationsTab />}
        {activeTab === "governance" && <AdminGovernanceTab permissions={user.permissions} />}
      </main>
    </div>
  );
}
