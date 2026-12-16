"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Edit3,
  Upload,
  CheckCircle2,
  XCircle,
  Globe,
  EyeOff,
  Archive,
  History,
  Send,
  Trash2,
  AlertCircle,
  LayoutGrid,
  List,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface IngredientRow {
  section: string;
  name: string;
  strength: string;
  unit: string;
}

interface ProductAuditItem {
  id: string;
  action: string;
  notes: string | null;
  previousSnapshot: string | null;
  newSnapshot: string | null;
  createdAt: string;
  actor: { name: string; role: { code: string } } | null;
}

interface AdminProduct {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  genericName: string | null;
  productType: string | null;
  dosageForm: string;
  category: string;
  packSize: string | null;
  mrpLabel: string | null;
  mrpAmount: number | null;
  shortSummary: string | null;
  description: string | null;
  indications: string | null;
  dosageInstructions: string | null;
  sideEffects: string | null;
  warnings: string | null;
  storageInstructions: string | null;
  regulatoryInfo: string | null;
  manufacturerInfo: string | null;
  isPrescriptionRequired: boolean;
  primaryImageUrl: string | null;
  approvalStatus: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "ARCHIVED";
  isPublished: boolean;
  version: number;
  verificationNote: string | null;
  approvedBy: { name: string; email: string } | null;
  approvedAt: string | null;
  ingredients: { id: string; section: string; name: string; strength: string | null; unit: string | null }[];
  auditLogs: ProductAuditItem[];
}

export function AdminProductsTab({ permissions }: { permissions: string[] }) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [viewMode, setViewMode] = useState<"tiles" | "table">("tiles");
  const [auditModalProduct, setAuditModalProduct] = useState<AdminProduct | null>(null);

  // Form fields
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [genericName, setGenericName] = useState("");
  const [productType, setProductType] = useState("Nutraceutical Product");
  const [dosageForm, setDosageForm] = useState("Tablet");
  const [category, setCategory] = useState("Medicine");
  const [packSize, setPackSize] = useState("");
  const [mrpLabel, setMrpLabel] = useState("");
  const [mrpAmount, setMrpAmount] = useState("");
  const [shortSummary, setShortSummary] = useState("");
  const [description, setDescription] = useState("");
  const [indications, setIndications] = useState("");
  const [dosageInstructions, setDosageInstructions] = useState("");
  const [sideEffects, setSideEffects] = useState("");
  const [warnings, setWarnings] = useState("");
  const [storageInstructions, setStorageInstructions] = useState("");
  const [regulatoryInfo, setRegulatoryInfo] = useState("");
  const [manufacturerInfo, setManufacturerInfo] = useState("");
  const [verificationNote, setVerificationNote] = useState("");
  const [primaryImageUrl, setPrimaryImageUrl] = useState("");
  const [isPrescriptionRequired, setIsPrescriptionRequired] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const [ingredients, setIngredients] = useState<IngredientRow[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const canWrite = permissions.includes("products:write");
  const canApprove = permissions.includes("products:approve");
  const canPublish = permissions.includes("products:publish");
  const canArchive = permissions.includes("products:archive");
  const canDelete = permissions.includes("products:delete");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) setProducts(data.products || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setSku("");
    setGenericName("");
    setProductType("Nutraceutical Product");
    setDosageForm("Tablet");
    setCategory("Medicine");
    setPackSize("");
    setMrpLabel("");
    setMrpAmount("");
    setShortSummary("");
    setDescription("");
    setIndications("");
    setDosageInstructions("");
    setSideEffects("");
    setWarnings("");
    setStorageInstructions("");
    setRegulatoryInfo("");
    setManufacturerInfo("");
    setVerificationNote("");
    setPrimaryImageUrl("");
    setIsPrescriptionRequired(false);
    setChangeNote("New verified product draft");
    setIngredients([{ section: "Key Ingredients", name: "", strength: "", unit: "" }]);
    setShowForm(true);
    setStatusMsg(null);
  }

  function openEdit(p: AdminProduct) {
    setEditing(p);
    setName(p.name);
    setSlug(p.slug);
    setSku(p.sku || "");
    setGenericName(p.genericName || "");
    setProductType(p.productType || "");
    setDosageForm(p.dosageForm);
    setCategory(p.category);
    setPackSize(p.packSize || "");
    setMrpLabel(p.mrpLabel || "");
    setMrpAmount(p.mrpAmount !== null && p.mrpAmount !== undefined ? String(p.mrpAmount) : "");
    setShortSummary(p.shortSummary || "");
    setDescription(p.description || "");
    setIndications(p.indications || "");
    setDosageInstructions(p.dosageInstructions || "");
    setSideEffects(p.sideEffects || "");
    setWarnings(p.warnings || "");
    setStorageInstructions(p.storageInstructions || "");
    setRegulatoryInfo(p.regulatoryInfo || "");
    setManufacturerInfo(p.manufacturerInfo || "");
    setVerificationNote(p.verificationNote || "");
    setPrimaryImageUrl(p.primaryImageUrl || "");
    setIsPrescriptionRequired(p.isPrescriptionRequired);
    setChangeNote("");
    setIngredients(
      p.ingredients.map((i) => ({
        section: i.section,
        name: i.name,
        strength: i.strength || "",
        unit: i.unit || "",
      }))
    );
    setShowForm(true);
    setStatusMsg(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "err", text: data.error || "Image upload failed." });
        return;
      }
      setPrimaryImageUrl(data.url);
      setStatusMsg({ type: "ok", text: `Uploaded secure image: ${data.filename}` });
    } catch {
      setStatusMsg({ type: "err", text: "Image upload failed." });
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSaveProduct(submitForApproval: boolean) {
    setSaving(true);
    setStatusMsg(null);
    try {
      const cleanedIngredients = ingredients
        .filter((i) => i.name.trim().length > 0)
        .map((i, idx) => ({
          section: i.section.trim() || "Key Ingredients",
          name: i.name.trim(),
          strength: i.strength.trim() || null,
          unit: i.unit.trim() || null,
          sortOrder: idx,
        }));

      const payload = {
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        sku: sku || null,
        genericName: genericName || null,
        productType: productType || null,
        dosageForm,
        category,
        packSize: packSize || null,
        mrpLabel: mrpLabel || null,
        mrpAmount: mrpAmount ? Number(mrpAmount) : null,
        shortSummary: shortSummary || null,
        description: description || null,
        indications: indications || null,
        dosageInstructions: dosageInstructions || null,
        sideEffects: sideEffects || null,
        warnings: warnings || null,
        storageInstructions: storageInstructions || null,
        regulatoryInfo: regulatoryInfo || null,
        manufacturerInfo: manufacturerInfo || null,
        isPrescriptionRequired,
        primaryImageUrl: primaryImageUrl || null,
        verificationNote: verificationNote || null,
        ingredients: cleanedIngredients,
        submitForApproval,
        changeNote: changeNote || null,
      };

      const url = editing ? `/api/admin/products/${editing.id}` : "/api/admin/products";
      const method = editing ? "PATCH" : "POST";

      const res = await apiFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "err", text: data.error || "Failed to save product." });
        return;
      }

      setStatusMsg({
        type: "ok",
        text: submitForApproval
          ? "Product saved and submitted for Admin approval."
          : "Product saved as draft / updated with audit log.",
      });
      setShowForm(false);
      await loadProducts();
    } catch {
      setStatusMsg({ type: "err", text: "Network error saving product." });
    } finally {
      setSaving(false);
    }
  }

  async function runWorkflow(
    productId: string,
    action: "SUBMIT_FOR_APPROVAL" | "APPROVE" | "REJECT" | "PUBLISH" | "UNPUBLISH" | "ARCHIVE"
  ) {
    const notes =
      action === "REJECT" || action === "ARCHIVE"
        ? window.prompt(`Optional audit note for ${action}:`) || undefined
        : undefined;

    const res = await apiFetch(`/api/admin/products/${productId}/workflow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, notes }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({ type: "err", text: data.error || "Workflow action failed." });
      return;
    }
    setStatusMsg({ type: "ok", text: `Product action "${action}" completed and logged.` });
    await loadProducts();
  }

  async function handlePermanentDelete(p: AdminProduct) {
    if (
      !window.confirm(
        `Permanently delete "${p.name}" and all its ingredients, images, and product audit records? This cannot be undone. (Use Archive instead if you want to keep history.)`
      )
    ) {
      return;
    }
    const res = await apiFetch(`/api/admin/products/${p.id}?permanent=true`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg({ type: "err", text: data.error || "Failed to delete product." });
      return;
    }
    setStatusMsg({ type: "ok", text: `Permanently deleted product "${p.name}".` });
    await loadProducts();
  }

  async function openAuditHistory(p: AdminProduct) {
    const res = await fetch(`/api/admin/products/${p.id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setAuditModalProduct(data.product);
    } else {
      setAuditModalProduct(p);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0B1F3A]">
            Pharmaceutical Product Catalogue &amp; Approval Governance
          </h2>
          <p className="text-xs font-bold text-slate-800">
            New and edited products require Admin approval before publishing. Only verified company
            data should be entered; leave unconfirmed medical fields blank.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode("tiles")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                viewMode === "tiles"
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Tiles
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold ${
                viewMode === "table"
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <List className="h-3.5 w-3.5" /> Table
            </button>
          </div>

          {canWrite && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              Add Verified Product
            </button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            statusMsg.type === "ok"
              ? "border-teal-200 bg-teal-50 text-teal-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Product Add/Edit Form */}
      {showForm && (
        <div className="rounded-2xl border border-slate-300 bg-white p-6 shadow-md space-y-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <h3 className="text-lg font-bold text-[#0B1F3A]">
              {editing ? `Edit Product: ${editing.name} (v${editing.version})` : "Add New Verified Product"}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              Close Form
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Product Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editing) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                    );
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">URL Slug *</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">SKU / Ref Code</label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Dosage Form *</label>
              <select
                value={dosageForm}
                onChange={(e) => setDosageForm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Tablet">Tablet</option>
                <option value="Capsule">Capsule</option>
                <option value="Syrup">Syrup</option>
                <option value="Powder">Powder</option>
                <option value="Gel / Ointment">Gel / Ointment</option>
                <option value="Injection">Injection</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Category *</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Product Type</label>
              <input
                type="text"
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
                placeholder="e.g. Nutraceutical Product"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Pack Size</label>
              <input
                type="text"
                value={packSize}
                onChange={(e) => setPackSize(e.target.value)}
                placeholder="e.g. 1x10x10"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Display MRP Label</label>
              <input
                type="text"
                value={mrpLabel}
                onChange={(e) => setMrpLabel(e.target.value)}
                placeholder="e.g. ₹200 / Strip"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Numeric MRP (V2 Ready)
              </label>
              <input
                type="number"
                step="0.01"
                value={mrpAmount}
                onChange={(e) => setMrpAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Generic / Salt Name</label>
              <input
                type="text"
                value={genericName}
                onChange={(e) => setGenericName(e.target.value)}
                placeholder="Leave blank if unavailable"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Secure Image Upload */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
              Product Packaging Image (PNG / JPEG / WEBP, max 5 MB)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100">
                <Upload className="h-4 w-4" />
                {uploadingImage ? "Uploading..." : "Upload Product Photo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={primaryImageUrl}
                onChange={(e) => setPrimaryImageUrl(e.target.value)}
                placeholder="/images/products/... or uploaded /api/files/..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs"
              />
              {primaryImageUrl && (
                <img
                  src={primaryImageUrl}
                  alt="Preview"
                  className="h-14 w-14 rounded-lg border border-slate-200 bg-white object-contain p-1"
                />
              )}
            </div>
          </div>

          {/* Verified Optional Clinical Fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Verified Short Summary (leave blank if unconfirmed)
              </label>
              <textarea
                rows={2}
                value={shortSummary}
                onChange={(e) => setShortSummary(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Verified Description (leave blank if unconfirmed)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Verified Indications (optional — omitted if blank)
              </label>
              <textarea
                rows={2}
                value={indications}
                onChange={(e) => setIndications(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Verified Dosage Instructions (optional — omitted if blank)
              </label>
              <textarea
                rows={2}
                value={dosageInstructions}
                onChange={(e) => setDosageInstructions(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Verified Side Effects (optional — omitted if blank)
              </label>
              <textarea
                rows={2}
                value={sideEffects}
                onChange={(e) => setSideEffects(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Warnings / Storage / Regulatory Info (optional)
              </label>
              <textarea
                rows={2}
                value={warnings}
                onChange={(e) => setWarnings(e.target.value)}
                placeholder="Warnings"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Storage Instructions (optional)
              </label>
              <input
                type="text"
                value={storageInstructions}
                onChange={(e) => setStorageInstructions(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Regulatory / License Info (only verified numbers)
              </label>
              <input
                type="text"
                value={regulatoryInfo}
                onChange={(e) => setRegulatoryInfo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Composition / Key Ingredients Editor */}
          <div className="space-y-3 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0B1F3A]">
                Verified Ingredients / Composition ({ingredients.length})
              </h4>
              <button
                type="button"
                onClick={() =>
                  setIngredients((prev) => [
                    ...prev,
                    { section: "Key Ingredients", name: "", strength: "", unit: "" },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-200"
              >
                <Plus className="h-3.5 w-3.5" /> Add Ingredient Row
              </button>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {ingredients.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={row.section}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, section: e.target.value } : r))
                      )
                    }
                    placeholder="Section"
                    className="col-span-3 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                      )
                    }
                    placeholder="Ingredient name"
                    className="col-span-5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={row.strength}
                    onChange={(e) =>
                      setIngredients((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, strength: e.target.value } : r))
                      )
                    }
                    placeholder="Strength"
                    className="col-span-2 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                  />
                  <div className="col-span-2 flex gap-1">
                    <input
                      type="text"
                      value={row.unit}
                      onChange={(e) =>
                        setIngredients((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, unit: e.target.value } : r))
                        )
                      }
                      placeholder="Unit"
                      className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setIngredients((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      aria-label="Remove row"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Internal Verification / Audit Change Note
              </label>
              <input
                type="text"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="Reason for addition or edit (logged in Product Audit History)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isPrescriptionRequired}
                  onChange={(e) => setIsPrescriptionRequired(e.target.checked)}
                />
                Prescription Required (Rx)
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProduct(false)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Draft / Changes"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProduct(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F52BA] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0B3E91] disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              Save &amp; Submit for Approval
            </button>
          </div>
        </div>
      )}

      {/* Product Governance Bento Tiles or Table */}
      {loading ? (
        <div className="glass-panel rounded-3xl p-8 text-center text-sm font-extrabold text-[#0A2240]">
          Loading products...
        </div>
      ) : viewMode === "tiles" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div
              key={p.id}
              className="glass-tile flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                      p.approvalStatus === "APPROVED"
                        ? "bg-emerald-100 text-emerald-950"
                        : p.approvalStatus === "PENDING_APPROVAL"
                          ? "bg-amber-100 text-amber-950"
                          : p.approvalStatus === "ARCHIVED"
                            ? "bg-slate-200 text-slate-800"
                            : "bg-blue-100 text-[#0A2240]"
                    }`}
                  >
                    {p.approvalStatus}
                  </span>
                  {p.isPublished ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      <Globe className="h-3 w-3" /> Published
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                      <EyeOff className="h-3 w-3" /> Hidden
                    </span>
                  )}
                </div>

                <div className="my-4 flex h-36 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                  {p.primaryImageUrl ? (
                    <img
                      src={p.primaryImageUrl}
                      alt={p.name}
                      className="h-full w-auto object-contain"
                    />
                  ) : (
                    <span className="text-xs font-bold text-slate-500">No Image</span>
                  )}
                </div>

                <h3 className="text-base font-extrabold text-slate-900">{p.name}</h3>
                <p className="mt-0.5 font-mono text-xs font-bold text-blue-700">
                  {p.dosageForm} • {p.mrpLabel || "MRP blank"} • v{p.version}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-600">
                  {p.ingredients.length} verified ingredients
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-200 pt-3">
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                )}
                {canWrite && p.approvalStatus === "DRAFT" && (
                  <button
                    type="button"
                    onClick={() => runWorkflow(p.id, "SUBMIT_FOR_APPROVAL")}
                    className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-extrabold text-white"
                  >
                    Submit
                  </button>
                )}
                {canApprove && p.approvalStatus === "PENDING_APPROVAL" && (
                  <>
                    <button
                      type="button"
                      onClick={() => runWorkflow(p.id, "APPROVE")}
                      className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-xs font-extrabold text-white"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => runWorkflow(p.id, "REJECT")}
                      className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-extrabold text-white"
                    >
                      Reject
                    </button>
                  </>
                )}
                {canPublish && p.approvalStatus === "APPROVED" && !p.isPublished && (
                  <button
                    type="button"
                    onClick={() => runWorkflow(p.id, "PUBLISH")}
                    className="rounded-lg bg-[#0A2240] px-2.5 py-1 text-xs font-extrabold text-white"
                  >
                    Publish
                  </button>
                )}
                {canPublish && p.isPublished && (
                  <button
                    type="button"
                    onClick={() => runWorkflow(p.id, "UNPUBLISH")}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-extrabold text-[#0A2240]"
                  >
                    Unpublish
                  </button>
                )}
                {canArchive && p.approvalStatus !== "ARCHIVED" && (
                  <button
                    type="button"
                    onClick={() => runWorkflow(p.id, "ARCHIVE")}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-900"
                  >
                    <Archive className="h-3.5 w-3.5" /> Archive
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handlePermanentDelete(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-extrabold text-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openAuditHistory(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-extrabold text-[#0A2240]"
                >
                  <History className="h-3.5 w-3.5" /> Audit
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-panel overflow-x-auto rounded-3xl">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-teal-50 text-xs uppercase text-[#0B1F3A]">
              <tr>
                <th className="px-4 py-3.5 font-extrabold">Product</th>
                <th className="px-4 py-3.5 font-extrabold">Form / Pack</th>
                <th className="px-4 py-3.5 font-extrabold">Approval Status</th>
                <th className="px-4 py-3.5 font-extrabold">Public Visibility</th>
                <th className="px-4 py-3.5 text-right font-extrabold">Governance Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {p.primaryImageUrl ? (
                        <img
                          src={p.primaryImageUrl}
                          alt={p.name}
                          className="h-11 w-11 rounded-lg border border-slate-200 object-contain p-1"
                        />
                      ) : (
                        <div className="h-11 w-11 rounded-lg border border-dashed border-slate-300 bg-slate-50" />
                      )}
                      <div>
                        <p className="font-bold text-slate-900">{p.name}</p>
                        <p className="font-mono text-xs text-slate-500">
                          {p.slug} • v{p.version} • {p.ingredients.length} ingredients
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-xs">
                    <p className="font-semibold text-slate-800">{p.dosageForm}</p>
                    <p className="text-slate-500">{p.mrpLabel || "MRP blank"}</p>
                  </td>

                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                        p.approvalStatus === "APPROVED"
                          ? "bg-teal-50 text-teal-800"
                          : p.approvalStatus === "PENDING_APPROVAL"
                            ? "bg-amber-50 text-amber-800"
                            : p.approvalStatus === "ARCHIVED"
                              ? "bg-slate-200 text-slate-700"
                              : "bg-blue-50 text-blue-800"
                      }`}
                    >
                      {p.approvalStatus}
                    </span>
                  </td>

                  <td className="px-4 py-3.5">
                    {p.isPublished ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                        <Globe className="h-3.5 w-3.5" /> Published
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        <EyeOff className="h-3.5 w-3.5" /> Hidden
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {canWrite && (
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                      )}

                      {canWrite && p.approvalStatus === "DRAFT" && (
                        <button
                          type="button"
                          onClick={() => runWorkflow(p.id, "SUBMIT_FOR_APPROVAL")}
                          className="rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          Submit
                        </button>
                      )}

                      {canApprove && p.approvalStatus === "PENDING_APPROVAL" && (
                        <>
                          <button
                            type="button"
                            onClick={() => runWorkflow(p.id, "APPROVE")}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => runWorkflow(p.id, "REJECT")}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}

                      {canPublish && p.approvalStatus === "APPROVED" && !p.isPublished && (
                        <button
                          type="button"
                          onClick={() => runWorkflow(p.id, "PUBLISH")}
                          className="rounded-lg bg-[#0F52BA] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B3E91]"
                        >
                          Publish
                        </button>
                      )}

                      {canPublish && p.isPublished && (
                        <button
                          type="button"
                          onClick={() => runWorkflow(p.id, "UNPUBLISH")}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Unpublish
                        </button>
                      )}

                      {canArchive && p.approvalStatus !== "ARCHIVED" && (
                        <button
                          type="button"
                          onClick={() => runWorkflow(p.id, "ARCHIVE")}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                        >
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </button>
                      )}

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handlePermanentDelete(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openAuditHistory(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <History className="h-3.5 w-3.5" /> Audit
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Product Audit History Modal */}
      {auditModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0B1F3A]">
                  Audit History: {auditModalProduct.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Immutable log of changes, approvals, and publication status transitions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuditModalProduct(null)}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                Close
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {auditModalProduct.auditLogs.length === 0 ? (
                <p className="text-sm text-slate-500">No audit entries recorded yet.</p>
              ) : (
                auditModalProduct.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[#0B1F3A] px-2.5 py-0.5 font-bold text-white">
                        {log.action}
                      </span>
                      <span className="text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-2 font-medium text-slate-800">
                      Actor: {log.actor?.name || "System"} ({log.actor?.role.code || "SYSTEM"})
                    </p>
                    {log.notes && <p className="mt-1 text-slate-600">{log.notes}</p>}
                    {log.newSnapshot && (
                      <pre className="mt-2 overflow-x-auto rounded-lg bg-white p-2 font-mono text-[11px] text-slate-700">
                        {log.newSnapshot}
                      </pre>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
