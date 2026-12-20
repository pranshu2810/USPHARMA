"use client";

import React, { useState } from "react";
import Link from "next/link";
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
  const [consentAccepted, setConsentAccepted] = useState(false);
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
          consentAccepted,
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
      setConsentAccepted(false);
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
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="enquiry-name" className={labelClass}>
            Full Name *
          </label>
          <input
            id="enquiry-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dr. / Mr. / Ms. Full Name"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="enquiry-email" className={labelClass}>
            Email Address *
          </label>
          <input
            id="enquiry-email"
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
          <label htmlFor="enquiry-phone" className={labelClass}>
            Phone Number
          </label>
          <input
            id="enquiry-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91-XXXXXXXXXX"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="enquiry-org" className={labelClass}>
            Clinic / Pharmacy / Firm Name
          </label>
          <input
            id="enquiry-org"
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
          <label htmlFor="enquiry-category" className={labelClass}>
            Enquiry Category *
          </label>
          <select
            id="enquiry-category"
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
          <label htmlFor="enquiry-product" className={labelClass}>
            Related Product (Optional)
          </label>
          <select
            id="enquiry-product"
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
        <label htmlFor="enquiry-subject" className={labelClass}>
          Subject *
        </label>
        <input
          id="enquiry-subject"
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Brief subject of your enquiry"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enquiry-message" className={labelClass}>
          Message *
        </label>
        <textarea
          id="enquiry-message"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share your location, business enquiry details, or distribution territory (do not include personal patient medical records)..."
          className={inputClass}
        />
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4">
        <label htmlFor="enquiry-consent" className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-600">
          <input
            id="enquiry-consent"
            type="checkbox"
            required
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0A1628]"
          />
          <span>
            I consent to USA Pharma processing these contact details to respond to this enquiry in
            accordance with the{" "}
            <Link href="/privacy-policy" className="font-semibold text-blue-700 underline">
              Privacy Policy
            </Link>
            , and confirm that no personal patient medical records or prescriptions are included.
          </span>
        </label>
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
