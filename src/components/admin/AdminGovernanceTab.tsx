"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Mail, FileEdit, Shield, Database, Download, Save, Trash2 } from "lucide-react";
import { PERMISSION_GROUPS } from "@/lib/permissions";
import { apiFetch } from "@/lib/api-client";

interface EnquiryItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  organization: string | null;
  enquiryType: string;
  subject: string;
  message: string;
  status: string;
  internalNotes: string | null;
  createdAt: string;
  product: { name: string } | null;
}

interface CmsSectionItem {
  id: string;
  key: string;
  title: string;
  content: string;
  updatedAt: string;
}

interface RoleItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  permissionsList: string[];
  _count: { users: number };
}

interface AuditLogItem {
  id: string;
  entityType: string;
  action: string;
  summary: string;
  createdAt: string;
  actor: { name: string; email: string } | null;
}

interface BackupItem {
  name: string;
  sizeBytes: number;
  createdAt: string;
}

export function AdminGovernanceTab({ permissions }: { permissions: string[] }) {
  const [subTab, setSubTab] = useState<"enquiries" | "cms" | "roles" | "backups">("enquiries");
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [sections, setSections] = useState<CmsSectionItem[]>([]);
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [selectedSectionKey, setSelectedSectionKey] = useState<string>("");
  const [sectionJson, setSectionJson] = useState<string>("");
  const [sectionTitle, setSectionTitle] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const tasks: Promise<void>[] = [];
    if (permissions.includes("enquiries:read")) {
      tasks.push(
        fetch("/api/admin/enquiries", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { enquiries: [] }))
          .then((d) => setEnquiries(d.enquiries || []))
      );
    }
    if (permissions.includes("content:read")) {
      tasks.push(
        fetch("/api/admin/content", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { sections: [] }))
          .then((d) => {
            const list: CmsSectionItem[] = d.sections || [];
            setSections(list);
            if (list.length > 0 && !selectedSectionKey) {
              setSelectedSectionKey(list[0].key);
              setSectionTitle(list[0].title);
              try {
                setSectionJson(JSON.stringify(JSON.parse(list[0].content), null, 2));
              } catch {
                setSectionJson(list[0].content);
              }
            }
          })
      );
    }
    if (permissions.includes("roles:manage") || permissions.includes("audit:read")) {
      tasks.push(
        fetch("/api/admin/roles", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { roles: [], auditLogs: [] }))
          .then((d) => {
            setRoles(d.roles || []);
            setAuditLogs(d.auditLogs || []);
          })
      );
    }
    if (permissions.includes("backups:manage")) {
      tasks.push(
        fetch("/api/admin/backups", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : { backups: [] }))
          .then((d) => setBackups(d.backups || []))
      );
    }
    await Promise.all(tasks);
  }, [permissions, selectedSectionKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function updateEnquiryStatus(id: string, status: string) {
    const res = await apiFetch("/api/admin/enquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setStatusMsg(`Enquiry status updated to ${status}.`);
      await loadData();
    }
  }

  async function deleteEnquiry(id: string) {
    if (!window.confirm("Delete this customer enquiry?")) return;
    const res = await apiFetch(`/api/admin/enquiries?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setStatusMsg("Enquiry deleted.");
      await loadData();
    }
  }

  function selectCmsSection(sec: CmsSectionItem) {
    setSelectedSectionKey(sec.key);
    setSectionTitle(sec.title);
    try {
      setSectionJson(JSON.stringify(JSON.parse(sec.content), null, 2));
    } catch {
      setSectionJson(sec.content);
    }
  }

  async function saveCmsSection() {
    try {
      const parsed = JSON.parse(sectionJson);
      const res = await apiFetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: selectedSectionKey, title: sectionTitle, content: parsed }),
      });
      const data = await res.json();
      if (!res.ok) return setStatusMsg(data.error || "Unable to save CMS section.");
      setStatusMsg(`Updated website section "${sectionTitle}".`);
      await loadData();
    } catch {
      setStatusMsg("Invalid JSON format in CMS editor. Please check syntax.");
    }
  }

  async function toggleRolePermission(role: RoleItem, perm: string) {
    const next = role.permissionsList.includes(perm)
      ? role.permissionsList.filter((p) => p !== perm)
      : [...role.permissionsList, perm];

    const res = await apiFetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId: role.id, permissions: next }),
    });
    const data = await res.json();
    if (!res.ok) return setStatusMsg(data.error || "Unable to update role permissions.");
    setStatusMsg(`Updated permissions for ${role.code}.`);
    await loadData();
  }

  async function createBackup() {
    const res = await apiFetch("/api/admin/backups", { method: "POST" });
    const data = await res.json();
    if (!res.ok) return setStatusMsg(data.error || "Backup failed.");
    setStatusMsg(`Database backup created: ${data.backup.name}`);
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { key: "enquiries", label: "Customer Enquiries", icon: Mail },
          { key: "cms", label: "Website Content (CMS)", icon: FileEdit },
          { key: "roles", label: "Roles & Permissions", icon: Shield },
          { key: "backups", label: "Backups & Audit Logs", icon: Database },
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

      {statusMsg && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-medium text-teal-900">
          {statusMsg}
        </div>
      )}

      {/* Enquiries */}
      {subTab === "enquiries" && (
        <div className="space-y-3">
          {enquiries.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No enquiries recorded yet.
            </div>
          ) : (
            enquiries.map((e) => (
              <div
                key={e.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F52BA]">
                      {e.enquiryType}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(e.createdAt).toLocaleString()}
                    </span>
                    {e.product && (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold">
                        Product: {e.product.name}
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900">{e.subject}</h4>
                  <p className="text-xs text-slate-600">
                    From: <strong>{e.name}</strong> ({e.email}
                    {e.phone ? `, ${e.phone}` : ""}
                    {e.organization ? ` • ${e.organization}` : ""})
                  </p>
                  <p className="text-sm text-slate-700">{e.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <select
                    value={e.status}
                    onChange={(ev) => updateEnquiryStatus(e.id, ev.target.value)}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold"
                  >
                    <option value="NEW">NEW</option>
                    <option value="IN_REVIEW">IN_REVIEW</option>
                    <option value="RESPONDED">RESPONDED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => deleteEnquiry(e.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Website CMS */}
      {subTab === "cms" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {sections.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => selectCmsSection(s)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  selectedSectionKey === s.key
                    ? "border-[#0F52BA] bg-blue-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="font-mono text-xs font-bold text-[#0F52BA]">{s.key}</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{s.title}</p>
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Section Title</label>
              <input
                type="text"
                value={sectionTitle}
                onChange={(e) => setSectionTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Structured Content Payload (JSON)
              </label>
              <textarea
                rows={14}
                value={sectionJson}
                onChange={(e) => setSectionJson(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900"
              />
            </div>
            <button
              type="button"
              onClick={saveCmsSection}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F52BA] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B3E91]"
            >
              <Save className="h-4 w-4" /> Save Website Content
            </button>
          </div>
        </div>
      )}

      {/* Roles & Permissions */}
      {subTab === "roles" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-950">
            <strong>Three-Party Access Model:</strong> (1) <strong>Public Viewer</strong> — no
            login required for browsing public corporate pages &amp; submitting enquiries; (2){" "}
            <strong>Employee</strong> — field officers &amp; staff logged into{" "}
            <code>/employee</code>; (3) <strong>Admin</strong> — manages the public website,
            products, employees, doctors/chemists, and operations in <code>/admin</code>.
          </div>
          {roles.map((role) => (
            <div key={role.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h4 className="text-base font-bold text-[#0B1F3A]">
                    {role.name}{" "}
                    <span className="font-mono text-xs text-slate-500">({role.code})</span>
                  </h4>
                  <p className="text-xs text-slate-600">{role.description}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">
                  {role._count.users} users
                </span>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {PERMISSION_GROUPS.map((grp) => (
                  <div key={grp.group} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      {grp.group}
                    </p>
                    <div className="space-y-1.5">
                      {grp.items.map((item) => {
                        const checked = role.permissionsList.includes(item.key);
                        return (
                          <label
                            key={item.key}
                            className="flex cursor-pointer items-center gap-2 text-xs text-slate-800"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!permissions.includes("roles:manage")}
                              onChange={() => toggleRolePermission(role, item.key)}
                            />
                            <span>{item.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Backups & Audit Logs */}
      {subTab === "backups" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-[#0B1F3A]">Database Backups</h3>
                <p className="text-xs text-slate-600">
                  Create an immediate point-in-time snapshot of the relational database or download
                  previous backups.
                </p>
              </div>
              {permissions.includes("backups:manage") && (
                <button
                  type="button"
                  onClick={createBackup}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0F766E]"
                >
                  <Database className="h-4 w-4" /> Create Backup Now
                </button>
              )}
            </div>

            <div className="mt-4 space-y-2">
              {backups.length === 0 ? (
                <p className="text-xs text-slate-500">No backup files created yet.</p>
              ) : (
                backups.map((b) => (
                  <div
                    key={b.name}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-slate-900">{b.name}</p>
                      <p className="text-slate-500">
                        {(b.sizeBytes / 1024).toFixed(1)} KB •{" "}
                        {new Date(b.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <a
                      href={`/api/admin/backups?file=${encodeURIComponent(b.name)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800 hover:bg-slate-100"
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-base font-bold text-[#0B1F3A]">
              System Security &amp; Activity Audit Log
            </h3>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex items-center justify-between gap-4 py-2.5 text-xs">
                  <div>
                    <span className="mr-2 rounded bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-700">
                      {log.action}
                    </span>
                    <span className="font-medium text-slate-900">{log.summary}</span>
                    <p className="mt-0.5 text-slate-500">
                      By: {log.actor?.name || "System"} ({log.entityType})
                    </p>
                  </div>
                  <span className="shrink-0 text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
