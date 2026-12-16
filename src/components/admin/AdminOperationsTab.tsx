"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Users,
  Stethoscope,
  Map,
  ClipboardCheck,
  Calendar,
  CheckCircle2,
  XCircle,
  Plus,
  Edit3,
  Trash2,
  Mail,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface TerritoryItem {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  region: string | null;
  description: string | null;
  isActive: boolean;
  _count: { employees: number; doctorsChemists: number; assignments: number };
}

interface EmployeeItem {
  id: string;
  name: string;
  email: string;
  employeeCode: string | null;
  phone: string | null;
  roleCode: string;
  status?: string;
  designation: string;
  managerName: string | null;
  isActive: boolean;
  dailyVisitTarget: number;
  monthlyVisitTarget: number;
  territoryId: string | null;
  territory: { id: string; name: string } | null;
  todayAttendance: { status: string; checkInAt: string | null } | null;
  metrics: { approvedVisits: number; pendingVisits: number; rejectedVisits: number; totalAssignments: number };
}

interface PartnerItem {
  id: string;
  type: "DOCTOR" | "CHEMIST" | "STOCKIST";
  name: string;
  specialtyOrStoreType: string | null;
  qualification: string | null;
  clinicOrFirmName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string;
  territoryId: string | null;
  registrationNumber: string | null;
  notes: string | null;
  isActive: boolean;
  territory: { id: string; name: string } | null;
}

interface VisitAssignmentItem {
  id: string;
  assignedDate: string;
  priority: string;
  objective: string | null;
  status: string;
  employee: { user: { name: string; employeeCode: string | null } };
  doctorChemist: { name: string; type: string; city: string };
}

interface VisitReportItem {
  id: string;
  visitDate: string;
  checkInTime: string | null;
  feedback: string;
  remarks: string | null;
  followUpDate: string | null;
  approvalStatus: "PENDING" | "APPROVED" | "REJECTED";
  reviewComment: string | null;
  employee: { user: { name: string; employeeCode: string | null }; territory: { name: string } | null };
  doctorChemist: { name: string; type: string; city: string };
}

interface AttendanceLogItem {
  id: string;
  dateKey: string;
  status: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  workLocation: string | null;
  employee: { user: { name: string; employeeCode: string | null }; territory: { name: string } | null };
}

export function AdminOperationsTab() {
  const [subTab, setSubTab] = useState<"visits" | "employees" | "doctors" | "territories" | "attendance">("visits");
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [partners, setPartners] = useState<PartnerItem[]>([]);
  const [territories, setTerritories] = useState<TerritoryItem[]>([]);
  const [assignments, setAssignments] = useState<VisitAssignmentItem[]>([]);
  const [reports, setReports] = useState<VisitReportItem[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLogItem[]>([]);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Visit assignment form
  const [assignEmpId, setAssignEmpId] = useState("");
  const [assignPartnerId, setAssignPartnerId] = useState("");
  const [assignDate, setAssignDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assignPriority, setAssignPriority] = useState("NORMAL");
  const [assignObjective, setAssignObjective] = useState("");

  // Create Employee form
  const [empName, setEmpName] = useState("");
  const [empEmail, setEmpEmail] = useState("");
  const [empCode, setEmpCode] = useState("");
  const [empPhone, setEmpPhone] = useState("");
  const [empPassword, setEmpPassword] = useState("");
  const [empSendInvite, setEmpSendInvite] = useState(true);
  const [empTerritoryId, setEmpTerritoryId] = useState("");
  const [empTarget, setEmpTarget] = useState("160");

  // Edit Employee modal state
  const [editingEmp, setEditingEmp] = useState<EmployeeItem | null>(null);
  const [editEmpForm, setEditEmpForm] = useState({
    name: "",
    email: "",
    employeeCode: "",
    phone: "",
    password: "",
    designation: "",
    territoryId: "",
    dailyVisitTarget: "8",
    monthlyVisitTarget: "160",
    managerName: "",
    status: "ACTIVE" as "INVITED" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED",
    isActive: true,
  });

  // Create Doctor/Chemist form
  const [docType, setDocType] = useState<"DOCTOR" | "CHEMIST" | "STOCKIST">("DOCTOR");
  const [docName, setDocName] = useState("");
  const [docFirm, setDocFirm] = useState("");
  const [docCity, setDocCity] = useState("Dehradun");
  const [docTerritoryId, setDocTerritoryId] = useState("");
  const [docPhone, setDocPhone] = useState("");

  // Edit Doctor/Chemist modal state
  const [editingPartner, setEditingPartner] = useState<PartnerItem | null>(null);
  const [editPartnerForm, setEditPartnerForm] = useState({
    type: "DOCTOR" as "DOCTOR" | "CHEMIST" | "STOCKIST",
    name: "",
    specialtyOrStoreType: "",
    qualification: "",
    clinicOrFirmName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    territoryId: "",
    registrationNumber: "",
    notes: "",
    isActive: true,
  });

  // Territory create / edit
  const [terrCode, setTerrCode] = useState("");
  const [terrName, setTerrName] = useState("");
  const [terrCity, setTerrCity] = useState("");
  const [terrState, setTerrState] = useState("");
  const [editingTerritory, setEditingTerritory] = useState<TerritoryItem | null>(null);

  const loadAll = useCallback(async () => {
    const [eRes, dRes, tRes, vRes, aRes] = await Promise.all([
      fetch("/api/admin/employees", { cache: "no-store" }),
      fetch("/api/admin/doctors", { cache: "no-store" }),
      fetch("/api/admin/territories", { cache: "no-store" }),
      fetch("/api/admin/visits", { cache: "no-store" }),
      fetch("/api/admin/attendance", { cache: "no-store" }),
    ]);

    if (eRes.ok) setEmployees((await eRes.json()).employees || []);
    if (dRes.ok) setPartners((await dRes.json()).partners || []);
    if (tRes.ok) setTerritories((await tRes.json()).territories || []);
    if (vRes.ok) {
      const vData = await vRes.json();
      setAssignments(vData.assignments || []);
      setReports(vData.reports || []);
    }
    if (aRes.ok) setAttendanceLogs((await aRes.json()).logs || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function notify(text: string, type: "ok" | "err" = "ok") {
    setMessage({ type, text });
  }

  // --- Visit Assignments & Reports ---
  async function handleAssignVisit(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch("/api/admin/visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: assignEmpId,
        doctorChemistId: assignPartnerId,
        assignedDate: assignDate,
        priority: assignPriority,
        objective: assignObjective,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Failed to assign visit", "err");
    notify("Visit assignment created.");
    setAssignObjective("");
    await loadAll();
  }

  async function handleReviewReport(id: string, approvalStatus: "APPROVED" | "REJECTED") {
    const reviewComment =
      approvalStatus === "REJECTED"
        ? window.prompt("Reason for rejection (visible to employee):") || "Needs clarification"
        : "Verified and approved.";
    const res = await apiFetch("/api/admin/visits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitReportId: id, approvalStatus, reviewComment }),
    });
    if (res.ok) {
      notify(`Visit report marked ${approvalStatus}.`);
      await loadAll();
    }
  }

  async function handleDeleteVisitReport(id: string) {
    if (!window.confirm("Delete this visit report? The linked visit assignment will return to PENDING.")) return;
    const res = await apiFetch(`/api/admin/visits?visitReportId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("Visit report deleted.");
      await loadAll();
    }
  }

  async function handleDeleteAssignment(id: string) {
    if (!window.confirm("Delete this visit assignment?")) return;
    const res = await apiFetch(`/api/admin/visits?assignmentId=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("Visit assignment removed.");
      await loadAll();
    }
  }

  // --- Employees ---
  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch("/api/admin/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: empName,
        email: empEmail,
        employeeCode: empCode,
        phone: empPhone || null,
        sendInvite: empSendInvite,
        ...(empSendInvite ? {} : { password: empPassword }),
        territoryId: empTerritoryId || null,
        monthlyVisitTarget: Number(empTarget) || 160,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Failed to create employee.", "err");
    notify(
      data.invited
        ? `Invited ${empName} (${empEmail}). Activation link issued.`
        : `Employee ${empName} created.`
    );
    setEmpName("");
    setEmpEmail("");
    setEmpCode("");
    setEmpPhone("");
    setEmpPassword("");
    await loadAll();
  }

  async function handleResendInvite(emp: EmployeeItem) {
    const res = await apiFetch(`/api/admin/employees/${encodeURIComponent(emp.id)}/invite`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Unable to send invitation.", "err");
    notify(data.message || `Invitation sent to ${emp.email}.`);
    await loadAll();
  }

  function startEditEmployee(emp: EmployeeItem) {
    setEditingEmp(emp);
    setEditEmpForm({
      name: emp.name,
      email: emp.email,
      employeeCode: emp.employeeCode || "",
      phone: emp.phone || "",
      password: "",
      designation: emp.designation,
      territoryId: emp.territoryId || "",
      dailyVisitTarget: String(emp.dailyVisitTarget),
      monthlyVisitTarget: String(emp.monthlyVisitTarget),
      managerName: emp.managerName || "",
      status: (emp.status as "INVITED" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED") || (emp.isActive ? "ACTIVE" : "DEACTIVATED"),
      isActive: emp.isActive,
    });
  }

  async function handleSaveEmployeeEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEmp) return;
    const res = await apiFetch("/api/admin/employees", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId: editingEmp.id,
        name: editEmpForm.name,
        email: editEmpForm.email,
        employeeCode: editEmpForm.employeeCode,
        phone: editEmpForm.phone || null,
        password: editEmpForm.password || undefined,
        designation: editEmpForm.designation,
        territoryId: editEmpForm.territoryId || null,
        dailyVisitTarget: Number(editEmpForm.dailyVisitTarget) || 8,
        monthlyVisitTarget: Number(editEmpForm.monthlyVisitTarget) || 160,
        managerName: editEmpForm.managerName || null,
        status: editEmpForm.status,
        isActive: editEmpForm.status === "ACTIVE",
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Unable to update employee.", "err");
    notify(`Updated employee ${editEmpForm.name}.`);
    setEditingEmp(null);
    await loadAll();
  }

  async function handleDeleteEmployee(emp: EmployeeItem) {
    if (
      !window.confirm(
        `Delete employee "${emp.name}" (${emp.employeeCode || emp.email}) and ALL of their attendance, targets, visit assignments, and visit reports? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await apiFetch(`/api/admin/employees?id=${encodeURIComponent(emp.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Unable to delete employee.", "err");
    notify(`Deleted employee "${emp.name}" and their associated records.`);
    await loadAll();
  }

  // --- Doctors & Chemists ---
  async function handleCreatePartner(e: React.FormEvent) {
    e.preventDefault();
    const res = await apiFetch("/api/admin/doctors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: docType,
        name: docName,
        clinicOrFirmName: docFirm || null,
        city: docCity,
        territoryId: docTerritoryId || null,
        phone: docPhone || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Failed to add doctor/chemist.", "err");
    notify(`Added ${docType}: ${docName}`);
    setDocName("");
    setDocFirm("");
    setDocPhone("");
    await loadAll();
  }

  function startEditPartner(p: PartnerItem) {
    setEditingPartner(p);
    setEditPartnerForm({
      type: p.type,
      name: p.name,
      specialtyOrStoreType: p.specialtyOrStoreType || "",
      qualification: p.qualification || "",
      clinicOrFirmName: p.clinicOrFirmName || "",
      phone: p.phone || "",
      email: p.email || "",
      address: p.address || "",
      city: p.city,
      territoryId: p.territoryId || "",
      registrationNumber: p.registrationNumber || "",
      notes: p.notes || "",
      isActive: p.isActive,
    });
  }

  async function handleSavePartnerEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingPartner) return;
    const res = await apiFetch("/api/admin/doctors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingPartner.id,
        ...editPartnerForm,
        territoryId: editPartnerForm.territoryId || null,
        email: editPartnerForm.email || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Unable to update doctor/chemist.", "err");
    notify(`Updated ${editPartnerForm.type}: ${editPartnerForm.name}`);
    setEditingPartner(null);
    await loadAll();
  }

  async function handleDeletePartner(p: PartnerItem) {
    if (
      !window.confirm(
        `Delete ${p.type} "${p.name}" and all associated visit assignments/reports? This cannot be undone.`
      )
    ) {
      return;
    }
    const res = await apiFetch(`/api/admin/doctors?id=${encodeURIComponent(p.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || "Unable to delete record.", "err");
    notify(`Deleted ${p.type}: ${p.name}.`);
    await loadAll();
  }

  // --- Territories ---
  async function handleCreateOrUpdateTerritory(e: React.FormEvent) {
    e.preventDefault();
    if (editingTerritory) {
      const res = await apiFetch("/api/admin/territories", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingTerritory.id,
          code: terrCode,
          name: terrName,
          city: terrCity,
          state: terrState,
        }),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || "Failed to update territory.", "err");
      notify(`Updated territory ${terrName}.`);
      setEditingTerritory(null);
    } else {
      const res = await apiFetch("/api/admin/territories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: terrCode,
          name: terrName,
          city: terrCity,
          state: terrState,
        }),
      });
      const data = await res.json();
      if (!res.ok) return notify(data.error || "Failed to add territory.", "err");
      notify(`Territory ${terrName} created.`);
    }
    setTerrCode("");
    setTerrName("");
    setTerrCity("");
    setTerrState("");
    await loadAll();
  }

  async function handleDeleteTerritory(t: TerritoryItem) {
    if (!window.confirm(`Delete territory "${t.name}" (${t.code})? Linked employees/doctors will become unassigned.`)) {
      return;
    }
    const res = await apiFetch(`/api/admin/territories?id=${encodeURIComponent(t.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify(`Deleted territory ${t.name}.`);
      await loadAll();
    }
  }

  async function handleDeleteAttendance(id: string) {
    if (!window.confirm("Remove this attendance log entry?")) return;
    const res = await apiFetch(`/api/admin/attendance?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      notify("Attendance entry removed.");
      await loadAll();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "visits", label: "Visit Assignments & Approvals", icon: ClipboardCheck },
          { key: "employees", label: "Employees & Targets", icon: Users },
          { key: "doctors", label: "Doctors & Chemists", icon: Stethoscope },
          { key: "territories", label: "Territories", icon: Map },
          { key: "attendance", label: "Attendance Logs", icon: Calendar },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key as typeof subTab)}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition ${
                subTab === t.key
                  ? "bg-[#0F172A] text-white shadow-sm"
                  : "glass-tile text-slate-800"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {message && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-sm font-medium ${
            message.type === "err"
              ? "border-red-200 bg-red-50 text-red-900"
              : "border-blue-200 bg-blue-50 text-blue-900"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Visit Assignments & Approvals */}
      {subTab === "visits" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAssignVisit}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-5"
          >
            <select
              required
              value={assignEmpId}
              onChange={(e) => setAssignEmpId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Select Employee...</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.employeeCode})
                </option>
              ))}
            </select>
            <select
              required
              value={assignPartnerId}
              onChange={(e) => setAssignPartnerId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Select Doctor/Chemist...</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.type}] {p.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={assignDate}
              onChange={(e) => setAssignDate(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={assignObjective}
              onChange={(e) => setAssignObjective(e.target.value)}
              placeholder="Visit objective"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <select
                value={assignPriority}
                onChange={(e) => setAssignPriority(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-2 text-xs"
              >
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                <option value="LOW">Low</option>
              </select>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0F52BA] px-3 py-2 text-xs font-bold text-white hover:bg-[#0B3E91]"
              >
                Assign
              </button>
            </div>
          </form>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Submitted Visit Reports ({reports.length})
            </h3>
            {reports.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{r.employee.user.name}</span>
                    <span className="text-xs text-slate-500">visited</span>
                    <span className="font-bold text-[#0F52BA]">{r.doctorChemist.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold">
                      {r.doctorChemist.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Date: {new Date(r.visitDate).toLocaleDateString()} • Territory:{" "}
                    {r.employee.territory?.name || "N/A"}
                    {r.followUpDate
                      ? ` • Follow-up: ${new Date(r.followUpDate).toLocaleDateString()}`
                      : ""}
                  </p>
                  <p className="text-sm text-slate-700">{r.feedback}</p>
                  {r.reviewComment && (
                    <p className="text-xs text-slate-500">Review note: {r.reviewComment}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      r.approvalStatus === "APPROVED"
                        ? "bg-teal-50 text-teal-800"
                        : r.approvalStatus === "REJECTED"
                          ? "bg-red-50 text-red-800"
                          : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {r.approvalStatus}
                  </span>
                  {r.approvalStatus === "PENDING" && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleReviewReport(r.id, "APPROVED")}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReviewReport(r.id, "REJECTED")}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteVisitReport(r.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Visit Assignments ({assignments.length})
            </h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Employee</th>
                    <th className="px-4 py-3">Doctor / Chemist</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignments.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-mono">
                        {new Date(a.assignedDate).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 font-semibold">{a.employee.user.name}</td>
                      <td className="px-4 py-3">
                        [{a.doctorChemist.type}] {a.doctorChemist.name}
                      </td>
                      <td className="px-4 py-3 font-bold">{a.status}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(a.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Employees & Targets */}
      {subTab === "employees" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateEmployee}
            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="grid gap-3 sm:grid-cols-6">
              <input
                type="text"
                required
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="Full Name *"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="email"
                required
                value={empEmail}
                onChange={(e) => setEmpEmail(e.target.value)}
                placeholder="Email *"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                value={empCode}
                onChange={(e) => setEmpCode(e.target.value)}
                placeholder="Code (EMP-DDN-03)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={empPhone}
                onChange={(e) => setEmpPhone(e.target.value)}
                placeholder="Phone"
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={empTerritoryId}
                onChange={(e) => setEmpTerritoryId(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Territory...</option>
                {territories.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={empTarget}
                  onChange={(e) => setEmpTarget(e.target.value)}
                  placeholder="Target"
                  className="w-16 rounded-lg border border-slate-300 px-2 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#0F52BA] px-3 py-2 text-xs font-bold text-white"
                >
                  <Plus className="inline h-3.5 w-3.5" /> {empSendInvite ? "Invite" : "Add"}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-2 text-xs">
              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={empSendInvite}
                  onChange={(e) => setEmpSendInvite(e.target.checked)}
                />
                Send secure email activation link (recommended — employee sets password)
              </label>
              {!empSendInvite && (
                <input
                  type="password"
                  required
                  value={empPassword}
                  onChange={(e) => setEmpPassword(e.target.value)}
                  placeholder="Strong Initial Password (min 8 chars) *"
                  className="w-72 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              )}
            </div>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {employees.map((e) => (
              <div
                key={e.id}
                className="glass-tile flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#2563EB] font-bold text-white">
                        {e.name
                          .split(" ")
                          .map((p) => p[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                      <div>
                        <p className="font-extrabold text-slate-900">{e.name}</p>
                        <p className="font-mono text-xs font-bold text-blue-700">
                          {e.employeeCode}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        (e.status || (e.isActive ? "ACTIVE" : "DEACTIVATED")) === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-800"
                          : e.status === "INVITED"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-red-50 text-red-800"
                      }`}
                    >
                      {e.status || (e.isActive ? "ACTIVE" : "DEACTIVATED")}
                    </span>
                  </div>

                  <p className="mt-3 text-xs font-semibold text-slate-700">{e.email}</p>
                  <p className="text-xs font-bold text-blue-700">
                    {e.territory?.name || "Unassigned Territory"}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
                    <div className="rounded-xl bg-blue-50 py-2 text-blue-900">
                      <p className="font-mono text-sm">{e.metrics.approvedVisits}</p>
                      <p>Approved</p>
                    </div>
                    <div className="rounded-xl bg-amber-50 py-2 text-amber-900">
                      <p className="font-mono text-sm">{e.metrics.pendingVisits}</p>
                      <p>Pending</p>
                    </div>
                    <div className="rounded-xl bg-slate-100 py-2 text-slate-900">
                      <p className="font-mono text-sm">{e.monthlyVisitTarget}</p>
                      <p>Goal</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                  {e.status === "INVITED" && (
                    <button
                      type="button"
                      onClick={() => handleResendInvite(e)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100"
                    >
                      <Mail className="h-3.5 w-3.5" /> Resend Invite
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEditEmployee(e)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEmployee(e)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-extrabold text-red-800 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Doctors & Chemists */}
      {subTab === "doctors" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreatePartner}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-6"
          >
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as typeof docType)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="DOCTOR">Doctor</option>
              <option value="CHEMIST">Chemist</option>
              <option value="STOCKIST">Stockist</option>
            </select>
            <input
              type="text"
              required
              value={docName}
              onChange={(e) => setDocName(e.target.value)}
              placeholder="Doctor / Pharmacy Name *"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={docFirm}
              onChange={(e) => setDocFirm(e.target.value)}
              placeholder="Clinic / Firm Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={docCity}
              onChange={(e) => setDocCity(e.target.value)}
              placeholder="City *"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={docTerritoryId}
              onChange={(e) => setDocTerritoryId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="">Territory...</option>
              {territories.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="text"
                value={docPhone}
                onChange={(e) => setDocPhone(e.target.value)}
                placeholder="Phone"
                className="w-24 rounded-lg border border-slate-300 px-2 py-2 text-xs"
              />
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0F52BA] px-3 py-2 text-xs font-bold text-white"
              >
                Add
              </button>
            </div>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((p) => (
              <div
                key={p.id}
                className="glass-tile flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[#0F172A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {p.type}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        p.isActive ? "bg-blue-50 text-blue-800" : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <h4 className="mt-3 text-base font-extrabold text-slate-900">{p.name}</h4>
                  <p className="text-xs font-bold text-blue-700">
                    {[p.specialtyOrStoreType, p.clinicOrFirmName].filter(Boolean).join(" • ") || "Registered Partner"}
                  </p>
                  <p className="mt-2 text-xs font-medium text-slate-700">
                    {p.city} • {p.territory?.name || "Unassigned Territory"}
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-slate-800">
                    {p.phone || "No phone listed"}
                  </p>
                </div>

                <div className="mt-4 flex gap-2 border-t border-slate-200 pt-3">
                  <button
                    type="button"
                    onClick={() => startEditPartner(p)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePartner(p)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-extrabold text-red-800 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Territories */}
      {subTab === "territories" && (
        <div className="space-y-6">
          <form
            onSubmit={handleCreateOrUpdateTerritory}
            className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-5"
          >
            <input
              type="text"
              required
              value={terrCode}
              onChange={(e) => setTerrCode(e.target.value)}
              placeholder="Code (UK-HDW-01)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={terrName}
              onChange={(e) => setTerrName(e.target.value)}
              placeholder="Territory Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={terrCity}
              onChange={(e) => setTerrCity(e.target.value)}
              placeholder="City"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={terrState}
              onChange={(e) => setTerrState(e.target.value)}
              placeholder="State"
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[#0F52BA] px-3 py-2 text-xs font-bold text-white"
              >
                {editingTerritory ? "Save Territory" : "Create Territory"}
              </button>
              {editingTerritory && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTerritory(null);
                    setTerrCode("");
                    setTerrName("");
                    setTerrCity("");
                    setTerrState("");
                  }}
                  className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="grid gap-4 sm:grid-cols-3">
            {territories.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#0F52BA]">{t.code}</p>
                    <h4 className="mt-1 font-bold text-slate-900">{t.name}</h4>
                    <p className="text-xs text-slate-600">
                      {t.city}, {t.state}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTerritory(t);
                        setTerrCode(t.code);
                        setTerrName(t.name);
                        setTerrCity(t.city);
                        setTerrState(t.state);
                      }}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                      aria-label="Edit territory"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTerritory(t)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Delete territory"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-4 flex gap-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span>Reps: {t._count.employees}</span>
                  <span>Partners: {t._count.doctorsChemists}</span>
                  <span>Visits: {t._count.assignments}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attendance */}
      {subTab === "attendance" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Check-In / Out</th>
                <th className="px-4 py-3">Work Location</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attendanceLogs.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-mono text-xs">{a.dateKey}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {a.employee.user.name}{" "}
                    <span className="font-mono text-xs text-slate-500">
                      ({a.employee.user.employeeCode})
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                      {a.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    {a.checkInAt ? new Date(a.checkInAt).toLocaleTimeString() : "—"} /{" "}
                    {a.checkOutAt ? new Date(a.checkOutAt).toLocaleTimeString() : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-700">{a.workLocation || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteAttendance(a.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit Employee Modal */}
      {editingEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSaveEmployeeEdit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-[#0B1F3A]">
                Edit Employee: {editingEmp.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEmp(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold"
              >
                Close
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">Full Name *</label>
                <input
                  type="text"
                  required
                  value={editEmpForm.name}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Employee Code *</label>
                <input
                  type="text"
                  required
                  value={editEmpForm.employeeCode}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, employeeCode: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Email *</label>
                <input
                  type="email"
                  required
                  value={editEmpForm.email}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Phone</label>
                <input
                  type="text"
                  value={editEmpForm.phone}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Designation</label>
                <input
                  type="text"
                  value={editEmpForm.designation}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, designation: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Territory</label>
                <select
                  value={editEmpForm.territoryId}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, territoryId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {territories.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Daily Visit Target</label>
                <input
                  type="number"
                  value={editEmpForm.dailyVisitTarget}
                  onChange={(e) =>
                    setEditEmpForm({ ...editEmpForm, dailyVisitTarget: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Monthly Visit Target</label>
                <input
                  type="number"
                  value={editEmpForm.monthlyVisitTarget}
                  onChange={(e) =>
                    setEditEmpForm({ ...editEmpForm, monthlyVisitTarget: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Reset Password (Optional)</label>
                <input
                  type="password"
                  value={editEmpForm.password}
                  onChange={(e) => setEditEmpForm({ ...editEmpForm, password: e.target.value })}
                  placeholder="Leave blank to keep existing"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Account Status</label>
                <select
                  value={editEmpForm.status}
                  onChange={(e) => {
                    const next = e.target.value as "INVITED" | "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
                    setEditEmpForm({
                      ...editEmpForm,
                      status: next,
                      isActive: next === "ACTIVE",
                    });
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INVITED">INVITED (Pending Activation)</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="DEACTIVATED">DEACTIVATED</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setEditingEmp(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F52BA] px-5 py-2 text-xs font-bold text-white"
              >
                Save Employee Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Doctor/Chemist Modal */}
      {editingPartner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form
            onSubmit={handleSavePartnerEdit}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-[#0B1F3A]">
                Edit {editingPartner.type}: {editingPartner.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold"
              >
                Close
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">Type *</label>
                <select
                  value={editPartnerForm.type}
                  onChange={(e) =>
                    setEditPartnerForm({
                      ...editPartnerForm,
                      type: e.target.value as "DOCTOR" | "CHEMIST" | "STOCKIST",
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="DOCTOR">DOCTOR</option>
                  <option value="CHEMIST">CHEMIST</option>
                  <option value="STOCKIST">STOCKIST</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Name *</label>
                <input
                  type="text"
                  required
                  value={editPartnerForm.name}
                  onChange={(e) => setEditPartnerForm({ ...editPartnerForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Specialty / Store Type</label>
                <input
                  type="text"
                  value={editPartnerForm.specialtyOrStoreType}
                  onChange={(e) =>
                    setEditPartnerForm({ ...editPartnerForm, specialtyOrStoreType: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Qualification</label>
                <input
                  type="text"
                  value={editPartnerForm.qualification}
                  onChange={(e) =>
                    setEditPartnerForm({ ...editPartnerForm, qualification: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Clinic / Firm Name</label>
                <input
                  type="text"
                  value={editPartnerForm.clinicOrFirmName}
                  onChange={(e) =>
                    setEditPartnerForm({ ...editPartnerForm, clinicOrFirmName: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Phone</label>
                <input
                  type="text"
                  value={editPartnerForm.phone}
                  onChange={(e) => setEditPartnerForm({ ...editPartnerForm, phone: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">City *</label>
                <input
                  type="text"
                  required
                  value={editPartnerForm.city}
                  onChange={(e) => setEditPartnerForm({ ...editPartnerForm, city: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Territory</label>
                <select
                  value={editPartnerForm.territoryId}
                  onChange={(e) =>
                    setEditPartnerForm({ ...editPartnerForm, territoryId: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {territories.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Address</label>
                <input
                  type="text"
                  value={editPartnerForm.address}
                  onChange={(e) =>
                    setEditPartnerForm({ ...editPartnerForm, address: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Reg. / License Number</label>
                <input
                  type="text"
                  value={editPartnerForm.registrationNumber}
                  onChange={(e) =>
                    setEditPartnerForm({ ...editPartnerForm, registrationNumber: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={editPartnerForm.isActive}
                    onChange={(e) =>
                      setEditPartnerForm({ ...editPartnerForm, isActive: e.target.checked })
                    }
                  />
                  Active Partner
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => setEditingPartner(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0F52BA] px-5 py-2 text-xs font-bold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
