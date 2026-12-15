"use client";

import React, { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";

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
      const res = await fetch("/api/enquiries", {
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
      <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-teal-600" />
        <h3 className="mt-4 text-xl font-bold text-slate-900">Enquiry Submitted Successfully</h3>
        <p className="mt-2 text-sm text-slate-700">
          Thank you for contacting USA Pharma. Your reference ID is{" "}
          <span className="font-mono font-semibold text-slate-900">{submittedId}</span>. Our
          team will review and respond promptly.
        </p>
        <button
          type="button"
          onClick={() => setSubmittedId(null)}
          className="mt-6 rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#13315c]"
        >
          Send Another Enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dr. / Mr. / Ms. Full Name"
            className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-600 outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organization.com"
            className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-600 outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Phone Number
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91-XXXXXXXXXX"
            className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-600 outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Clinic / Pharmacy / Firm Name
          </label>
          <input
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder="Optional organization name"
            className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-600 outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Enquiry Category *
          </label>
          <select
            value={enquiryType}
            onChange={(e) => setEnquiryType(e.target.value as typeof enquiryType)}
            className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-bold text-[#0B1F3A] outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
          >
            <option value="GENERAL">General Corporate Enquiry</option>
            <option value="BUSINESS_PARTNERSHIP">Stockist / Distribution Partnership</option>
            <option value="PRODUCT_ENQUIRY">Verified Product Information</option>
            <option value="QUALITY_REGULATORY">Quality &amp; Regulatory Affairs</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
            Related Product (Optional)
          </label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-bold text-[#0B1F3A] outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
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
        <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
          Subject *
        </label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Brief subject of your enquiry"
          className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-600 outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#0B1F3A]">
          Message *
        </label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your location, enquiry details, or distribution territory..."
          className="w-full rounded-xl border border-blue-200 bg-white/90 px-3.5 py-2.5 text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-600 outline-none focus:border-[#0F52BA] focus:ring-2 focus:ring-blue-200"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#2563EB] px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
      >
        <Send className="h-4 w-4" />
        {submitting ? "Submitting Enquiry..." : "Submit Business Enquiry"}
      </button>
    </form>
  );
}
