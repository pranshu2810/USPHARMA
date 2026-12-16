"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

interface ProductOption {
  id: string;
  name: string;
}

export function EnquiryForm({
  products,
  initialProductId = "",
  initialSubject = "",
}: {
  products: ProductOption[];
  initialProductId?: string;
  initialSubject?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [enquiryType, setEnquiryType] = useState<
    "GENERAL" | "BUSINESS_PARTNERSHIP" | "PRODUCT_ENQUIRY" | "QUALITY_REGULATORY"
  >(initialProductId ? "PRODUCT_ENQUIRY" : "GENERAL");
  const [productId, setProductId] = useState(initialProductId);
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await apiFetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone || null,
          organization: organization || null,
          enquiryType,
          productId: productId || null,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your enquiry. Please verify all fields.");
        return;
      }
      setSubmittedId(data.enquiry?.id || "LOGGED");
      setName("");
      setEmail("");
      setPhone("");
      setOrganization("");
      setSubject("");
      setMessage("");
    } catch {
      setError("Network error while submitting your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedId) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-8 text-center">
        <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-700" strokeWidth={1.6} />
        <h3 className="mt-4 text-xl font-semibold text-[#0A1628]">
          Enquiry Submitted Successfully
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Thank you for contacting USA Pharma. Your reference ID is{" "}
          <span className="font-mono font-semibold text-[#0A1628]">{submittedId}</span>. Our
          team will review and respond promptly.
        </p>
        <button
          type="button"
          onClick={() => setSubmittedId(null)}
          className="mt-6 rounded-full bg-[#0A1628] px-6 py-2.5 text-xs font-semibold tracking-wide text-white transition hover:bg-[#142B4F]"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-4 py-3 text-sm font-medium text-[#0A1628] placeholder:text-slate-400 outline-none transition focus:border-[#0A1628] focus:bg-white focus:ring-2 focus:ring-slate-200/70";
  const labelClass =
    "mb-2 block font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-slate-600";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Full Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dr. / Mr. / Ms. Full Name"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Email Address *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organization.com"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Phone Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91-XXXXXXXXXX"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Clinic / Pharmacy / Firm Name</label>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Optional organization name"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Enquiry Category *</label>
          <select
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value as typeof enquiryType)}
            className={inputClass}
          >
            <option value="GENERAL">General Corporate Enquiry</option>
            <option value="BUSINESS_PARTNERSHIP">Stockist / Distribution Partnership</option>
            <option value="PRODUCT_ENQUIRY">Verified Product Information</option>
            <option value="QUALITY_REGULATORY">Quality &amp; Regulatory Affairs</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Related Product (Optional)</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className={inputClass}
          >
            <option value="">Not specific to one product</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={labelClass}>Subject *</label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Brief subject of your enquiry"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Message *</label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your location, enquiry details, or distribution territory..."
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#0A1628] px-7 py-3.5 text-sm font-medium tracking-wide text-white transition hover:bg-[#142B4F] disabled:opacity-60 sm:w-auto"
      >
        <Send className="h-4 w-4" />
        {submitting ? "Submitting Enquiry..." : "Submit Business Enquiry"}
      </button>
    </form>
  );
}
