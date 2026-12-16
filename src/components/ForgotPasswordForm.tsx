"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle, KeyRound } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to process password reset request.");
        return;
      }
      setMessage(data.message);
      setSubmitted(true);
    } catch {
      setError("Network error while requesting password reset.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-panel w-full max-w-md rounded-3xl p-8 sm:p-9">
      <div className="flex flex-col items-center border-b border-slate-200/80 pb-6 text-center">
        <Link href="/">
          <Image
            src="/images/brand/usa-pharma-logo.png"
            alt="USA Pharma — Unique System Association"
            width={180}
            height={94}
            priority
            className="h-14 w-auto object-contain"
          />
        </Link>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
          Reset Password
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Enter your registered email to receive a reset link and 6-digit OTP.
        </p>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {submitted ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
          <p className="text-sm font-semibold leading-relaxed text-slate-800">{message}</p>
          <Link
            href={`/reset-password?email=${encodeURIComponent(email)}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A1628] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#142B4F]"
          >
            <KeyRound className="h-4 w-4" />
            Enter 6-Digit OTP to Reset
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
              Registered Email Address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@usapharma.co.in"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1628] to-[#1D4ED8] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
          >
            <Mail className="h-4 w-4" />
            {loading ? "Sending Instructions..." : "Send Reset Link & OTP"}
          </button>
        </form>
      )}

      <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 text-xs font-bold">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
        <Link href="/reset-password" className="text-blue-700 hover:underline">
          Already have an OTP?
        </Link>
      </div>
    </div>
  );
}
