"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  XCircle,
  MapPin,
  LogOut,
  ClipboardList,
  TrendingUp,
  CalendarCheck,
  Send,
  AlertCircle,
  ExternalLink,
  Award,
  ArrowUpRight,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface EmployeeDashboardData {
  profile: {
    id: string;
    designation: string;
    dailyVisitTarget: number;
    monthlyVisitTarget: number;
    territory: { name: string; code: string; city: string } | null;
    user: { name: string; email: string; employeeCode: string | null };
  };
  todayAttendance: {
    id: string;
    dateKey: string;
    checkInAt: string | null;
    checkOutAt: string | null;
    status: string;
    workLocation: string | null;
  } | null;
  performance: {
    dailyTarget: number;
    monthlyTarget: number;
    approvedToday: number;
    approvedThisMonth: number;
    approvedTotal: number;
    pendingCount: number;
    rejectedCount: number;
    totalSubmitted: number;
    monthlyAttainmentPct: number;
  };
  assignments: {
    id: string;
    assignedDate: string;
    priority: string;
    objective: string | null;
    status: string;
    doctorChemist: {
      id: string;
      type: string;
      name: string;
      clinicOrFirmName: string | null;
      address: string | null;
      city: string;
      phone: string | null;
    };
  }[];
  reports: {
    id: string;
    visitDate: string;
    checkInTime: string | null;
    locationNote: string | null;
    feedback: string;
    remarks: string | null;
    followUpDate: string | null;
    approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
    reviewComment: string | null;
    doctorChemist: { name: string; type: string; city: string };
  }[];
  partners: {
    id: string;
    type: string;
    name: string;
    city: string;
    clinicOrFirmName: string | null;
  }[];
  products: { id: string; name: string; dosageForm: string }[];
}

export function EmployeePortalClient() {
  const router = useRouter();
  const [data, setData] = useState<EmployeeDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"assignments" | "submit" | "history">("assignments");

  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>("");
  const [doctorChemistId, setDoctorChemistId] = useState<string>("");
  const [visitDate, setVisitDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [checkInTime, setCheckInTime] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  const [locationNote, setLocationNote] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");
  const [samplesGiven, setSamplesGiven] = useState<string>("");
  const [followUpDate, setFollowUpDate] = useState<string>("");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [attendanceLocation, setAttendanceLocation] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/employee/dashboard", { cache: "no-store" });
      if (res.status === 401 || res.status === 403) {
        router.push("/login");
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to load employee dashboard.");
        return;
      }
      setData(json);
      if (json.profile?.territory?.name && !attendanceLocation) {
        setAttendanceLocation(json.profile.territory.name);
      }
    } catch {
      setError("Network error loading dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router, attendanceLocation]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function startReportForAssignment(assignment: EmployeeDashboardData["assignments"][number]) {
    setSelectedAssignmentId(assignment.id);
    setDoctorChemistId(assignment.doctorChemist.id);
    setLocationNote(
      [assignment.doctorChemist.address, assignment.doctorChemist.city].filter(Boolean).join(", ")
    );
    setActiveTab("submit");
    setToast(null);
  }

  async function handleAttendance(action: "CHECK_IN" | "CHECK_OUT") {
    try {
      const res = await apiFetch("/api/employee/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          workLocation: attendanceLocation || data?.profile.territory?.name || "Field Territory",
          status: "FIELD_WORK",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Attendance update failed." });
        return;
      }
      setToast({
        type: "ok",
        text: action === "CHECK_IN" ? "Daily field check-in recorded." : "Check-out recorded.",
      });
      await loadDashboard();
    } catch {
      setToast({ type: "err", text: "Unable to record attendance." });
    }
  }

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setToast(null);

    try {
      const res = await apiFetch("/api/employee/visit-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignmentId: selectedAssignmentId || null,
          doctorChemistId,
          visitDate,
          checkInTime: checkInTime || null,
          locationNote: locationNote || null,
          feedback,
          remarks: remarks || null,
          productsDetailed: selectedProducts,
          samplesGiven: samplesGiven || null,
          followUpDate: followUpDate || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Failed to submit visit report." });
        return;
      }

      setToast({
        type: "ok",
        text: "Visit report submitted! It will count toward approved performance once approved by admin.",
      });
      setSelectedAssignmentId("");
      setDoctorChemistId("");
      setFeedback("");
      setRemarks("");
      setSamplesGiven("");
      setFollowUpDate("");
      setSelectedProducts([]);
      setActiveTab("history");
      await loadDashboard();
    } catch {
      setToast({ type: "err", text: "Network error submitting report." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm font-bold text-slate-800">
        Loading USA Pharma Field Workspace...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="glass-panel max-w-md rounded-3xl p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
          <p className="mt-3 text-sm font-bold text-slate-900">{error || "Unavailable"}</p>
          <Link href="/login" className="mt-4 inline-block text-sm font-bold text-blue-700">
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  const { profile, performance, todayAttendance, assignments, reports, partners, products } = data;
  const pendingAssignments = assignments.filter((a) => a.status === "PENDING");
  const pct = Math.min(performance.monthlyAttainmentPct, 100);
  const ringCircumference = 2 * Math.PI * 38;
  const ringOffset = ringCircumference - (pct / 100) * ringCircumference;

  return (
    <div className="bento-blueprint relative min-h-screen overflow-x-hidden pb-16">
      <div className="pointer-events-none fixed -left-24 top-20 h-80 w-80 rounded-full bg-blue-300/15 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 bottom-10 h-96 w-96 rounded-full bg-sky-300/15 blur-3xl" />

      {/* Cool Slate-Navy Header */}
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
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold tracking-tight text-white">{profile.user.name}</p>
                <span className="hidden rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200 sm:inline-block">
                  {profile.designation}
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-300">
                {profile.user.employeeCode} • {profile.territory?.name || "Unassigned Territory"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700 sm:inline-flex"
            >
              Website <ExternalLink className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5 text-blue-700" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
        {toast && (
          <div
            className={`glass-panel flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-bold ${
              toast.type === "ok"
                ? "border-blue-300 bg-blue-50/95 text-slate-900"
                : "border-red-300 bg-red-50/95 text-red-900"
            }`}
          >
            {toast.type === "ok" ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* Bento Workspace Matrix */}
        <section className="grid gap-4 lg:grid-cols-12">
          {/* Tile 1: Brand + Officer Identity + Circular Approved Attainment Ring */}
          <div className="glass-dark flex flex-col justify-between rounded-3xl p-6 text-white lg:col-span-4">
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-white px-2.5 py-1">
                <Image
                  src="/images/brand/usa-pharma-logo.png"
                  alt="USA Pharma"
                  width={98}
                  height={50}
                  className="h-7 w-auto object-contain"
                />
              </div>
              <Award className="h-5 w-5 text-sky-300" />
            </div>

            <div className="my-5 flex items-center gap-5">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 92 92">
                  <circle
                    cx="46"
                    cy="46"
                    r="38"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r="38"
                    stroke="#38BDF8"
                    strokeWidth="8"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="absolute font-mono text-lg font-extrabold text-white">
                  {performance.monthlyAttainmentPct}%
                </span>
              </div>

              <div>
                <h1 className="text-xl font-extrabold leading-tight text-white">
                  {profile.user.name}
                </h1>
                <p className="mt-1 text-xs font-semibold text-sky-200">
                  {profile.territory?.name || "Unassigned Territory"}
                </p>
                <p className="mt-2 font-mono text-xs font-bold text-white">
                  {performance.approvedThisMonth} / {performance.monthlyTarget} Approved Visits
                </p>
              </div>
            </div>

            <p className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-[11px] font-medium text-slate-200">
              Only Admin-approved visit reports count toward your approved target metrics.
            </p>
          </div>

          {/* Tile 2: 2x2 Square KPI Tiles */}
          <div className="grid grid-cols-2 gap-4 lg:col-span-4">
            <div className="glass-tile flex flex-col justify-between rounded-3xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Approved Today
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                {performance.approvedToday}
                <span className="text-xs font-bold text-blue-600">
                  /{performance.dailyTarget}
                </span>
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-600">Daily goal</p>
            </div>

            <div className="glass-tile flex flex-col justify-between rounded-3xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Approved Total
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-slate-900">
                {performance.approvedTotal}
              </p>
              <p className="mt-1 text-xs font-semibold text-blue-700">Verified visits</p>
            </div>

            <div className="glass-tile flex flex-col justify-between rounded-3xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Pending Review
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-amber-950">
                {performance.pendingCount}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-600">Awaiting admin</p>
            </div>

            <div className="glass-tile flex flex-col justify-between rounded-3xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-800">
                Open Tasks
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold text-indigo-950">
                {pendingAssignments.length}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-600">Assigned visits</p>
            </div>
          </div>

          {/* Tile 3: Daily Attendance Dock */}
          <div className="glass-panel flex flex-col justify-between rounded-3xl p-6 lg:col-span-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                <CalendarCheck className="h-4 w-4 text-blue-600" />
                Daily Field Attendance
              </span>
              <span
                className={`rounded-full px-3 py-0.5 text-[11px] font-bold ${
                  todayAttendance?.checkInAt
                    ? "bg-blue-600 text-white"
                    : "bg-amber-500 text-white"
                }`}
              >
                {todayAttendance?.checkOutAt
                  ? "Checked Out"
                  : todayAttendance?.checkInAt
                    ? "Checked In"
                    : "Not Checked In"}
              </span>
            </div>

            <div className="my-4 space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Active Field Route / Location
              </label>
              <input
                type="text"
                value={attendanceLocation}
                onChange={(e) => setAttendanceLocation(e.target.value)}
                placeholder="Current field location / route"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleAttendance("CHECK_IN")}
                disabled={Boolean(todayAttendance?.checkInAt)}
                className="rounded-xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110 disabled:opacity-55"
              >
                {todayAttendance?.checkInAt
                  ? `In: ${new Date(todayAttendance.checkInAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Check In Now"}
              </button>
              <button
                type="button"
                onClick={() => handleAttendance("CHECK_OUT")}
                disabled={!todayAttendance?.checkInAt || Boolean(todayAttendance?.checkOutAt)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-55"
              >
                {todayAttendance?.checkOutAt
                  ? `Out: ${new Date(todayAttendance.checkOutAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Check Out"}
              </button>
            </div>
          </div>
        </section>

        {/* Workspace Switcher Tiles */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab("assignments")}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition ${
              activeTab === "assignments"
                ? "bg-[#0F172A] text-white shadow-md"
                : "glass-tile text-slate-800"
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            Assigned Visit Tiles ({assignments.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("submit")}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition ${
              activeTab === "submit"
                ? "bg-[#0F172A] text-white shadow-md"
                : "glass-tile text-slate-800"
            }`}
          >
            <Send className="h-4 w-4" />
            Submit Visit Report
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold transition ${
              activeTab === "history"
                ? "bg-[#0F172A] text-white shadow-md"
                : "glass-tile text-slate-800"
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            Report Status Tiles ({reports.length})
          </button>
        </div>

        {/* Tab 1: Bento Square/Modular Assigned Visit Tiles */}
        {activeTab === "assignments" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {assignments.length === 0 ? (
              <div className="glass-panel col-span-full rounded-3xl p-8 text-center text-sm font-bold text-slate-800">
                No visits assigned yet. Log any field visit under{" "}
                <span className="text-blue-700">Submit Visit Report</span>.
              </div>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className={`glass-tile flex flex-col justify-between rounded-3xl border-t-4 p-5 ${
                    a.priority === "HIGH"
                      ? "border-t-rose-500"
                      : a.status === "APPROVED"
                        ? "border-t-blue-600"
                        : "border-t-slate-800"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {a.doctorChemist.type}
                      </span>
                      <span
                        className={`rounded-lg px-2.5 py-0.5 text-[11px] font-bold ${
                          a.priority === "HIGH"
                            ? "bg-rose-100 text-rose-900"
                            : "bg-blue-50 text-blue-800"
                        }`}
                      >
                        {a.priority}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-extrabold text-slate-900">
                      {a.doctorChemist.name}
                    </h3>
                    {a.doctorChemist.clinicOrFirmName && (
                      <p className="text-xs font-bold text-blue-700">
                        {a.doctorChemist.clinicOrFirmName}
                      </p>
                    )}

                    <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-slate-700">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                      {[a.doctorChemist.address, a.doctorChemist.city].filter(Boolean).join(", ")}
                    </p>

                    {a.objective && (
                      <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-800">
                        {a.objective}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3">
                    <span className="font-mono text-[11px] font-bold text-slate-600">
                      {new Date(a.assignedDate).toLocaleDateString()}
                    </span>

                    {a.status === "PENDING" ? (
                      <button
                        type="button"
                        onClick={() => startReportForAssignment(a)}
                        className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110"
                      >
                        Log Visit <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          a.status === "APPROVED"
                            ? "bg-blue-100 text-blue-900"
                            : a.status === "REJECTED"
                              ? "bg-red-100 text-red-900"
                              : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {a.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Submit Visit Report */}
        {activeTab === "submit" && (
          <form onSubmit={handleSubmitReport} className="glass-panel space-y-5 rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Submit Field Visit Report</h2>
                <p className="text-xs font-semibold text-blue-700">
                  {selectedAssignmentId
                    ? "Linked to your selected assigned visit."
                    : "Logging a field visit for an active doctor, chemist, or stockist."}
                </p>
              </div>
              {selectedAssignmentId && (
                <button
                  type="button"
                  onClick={() => setSelectedAssignmentId("")}
                  className="text-xs font-bold text-slate-700 hover:underline"
                >
                  Clear Assignment Link
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Doctor / Chemist / Stockist *
                </label>
                <select
                  required
                  value={doctorChemistId}
                  onChange={(e) => setDoctorChemistId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="">Select partner visited...</option>
                  {partners.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.type}] {p.name} ({p.city})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                    Visit Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                    Time
                  </label>
                  <input
                    type="text"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    placeholder="11:30 AM"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                Verified Products Detailed
              </label>
              <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                {products.map((prod) => {
                  const checked = selectedProducts.includes(prod.name);
                  return (
                    <label
                      key={prod.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        checked
                          ? "border-blue-600 bg-blue-50 text-slate-900 shadow-sm"
                          : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedProducts((prev) =>
                            prev.includes(prod.name)
                              ? prev.filter((x) => x !== prod.name)
                              : [...prev, prod.name]
                          )
                        }
                      />
                      <span className="truncate">{prod.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Location / Area Note
                </label>
                <input
                  type="text"
                  value={locationNote}
                  onChange={(e) => setLocationNote(e.target.value)}
                  placeholder="Clinic area or pharmacy landmark"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Next Follow-up Date
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                Visit Feedback &amp; Discussion Summary *
              </label>
              <textarea
                required
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Summarize doctor/chemist feedback, availability queries, and response..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Remarks / Action Items
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Any follow-up action needed"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Literature / Samples Shared
                </label>
                <input
                  type="text"
                  value={samplesGiven}
                  onChange={(e) => setSamplesGiven(e.target.value)}
                  placeholder="e.g. Product visual aid card"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting Report..." : "Submit Report for Approval"}
            </button>
          </form>
        )}

        {/* Tab 3: Bento Report History Tiles */}
        {activeTab === "history" && (
          <div className="grid gap-4 md:grid-cols-2">
            {reports.length === 0 ? (
              <div className="glass-panel col-span-full rounded-3xl p-8 text-center text-sm font-bold text-slate-800">
                No visit reports submitted yet.
              </div>
            ) : (
              reports.map((r) => (
                <div
                  key={r.id}
                  className={`glass-tile flex flex-col justify-between rounded-3xl border-l-4 p-5 ${
                    r.approvalStatus === "APPROVED"
                      ? "border-l-blue-600"
                      : r.approvalStatus === "REJECTED"
                        ? "border-l-red-500"
                        : "border-l-amber-500"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {r.doctorChemist.name}
                        </h3>
                        <p className="text-xs font-bold text-blue-700">
                          {r.doctorChemist.type} • {r.doctorChemist.city}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                          r.approvalStatus === "APPROVED"
                            ? "bg-blue-100 text-blue-900"
                            : r.approvalStatus === "REJECTED"
                              ? "bg-red-100 text-red-900"
                              : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {r.approvalStatus === "APPROVED" && <CheckCircle2 className="h-3.5 w-3.5" />}
                        {r.approvalStatus === "PENDING" && <Clock className="h-3.5 w-3.5" />}
                        {r.approvalStatus === "REJECTED" && <XCircle className="h-3.5 w-3.5" />}
                        {r.approvalStatus}
                      </span>
                    </div>

                    <p className="mt-3 text-sm font-medium text-slate-800">{r.feedback}</p>
                    {r.remarks && (
                      <p className="mt-1.5 text-xs font-semibold text-slate-700">
                        <span className="text-blue-700">Remarks:</span> {r.remarks}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-3">
                    <p className="font-mono text-[11px] font-bold text-slate-600">
                      {new Date(r.visitDate).toLocaleDateString()}
                      {r.checkInTime ? ` • ${r.checkInTime}` : ""}
                      {r.followUpDate
                        ? ` • Follow-up: ${new Date(r.followUpDate).toLocaleDateString()}`
                        : ""}
                    </p>
                    {r.reviewComment && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                        Admin Review: {r.reviewComment}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
