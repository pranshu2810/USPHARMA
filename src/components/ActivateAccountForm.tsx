"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowLeft, Eye, EyeOff } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

export function ActivateAccountForm() {
  const searchParams = useSearchParams();
  const urlToken = searchParams.get("token") || "";
  const urlEmail = searchParams.get("email") || "";

  const [mode, setMode] = useState<"token" | "otp">(urlToken ? "token" : "otp");
  const [tokenValid, setTokenValid] = useState<boolean | null>(urlToken ? null : false);
  const [inviteInfo, setInviteInfo] = useState<{ name?: string; email?: string; employeeCode?: string | null }>({});
  const [email, setEmail] = useState(urlEmail);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activated, setActivated] = useState(false);

  useEffect(() => {
    if (!urlToken) return;
    fetch(`/api/auth/activate?token=${encodeURIComponent(urlToken)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setTokenValid(Boolean(d.valid));
        if (d.valid) {
          setInviteInfo({ name: d.name, email: d.email, employeeCode: d.employeeCode });
        }
      })
      .catch(() => setTokenValid(false));
  }, [urlToken]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const payload =
        mode === "token" && urlToken
          ? { token: urlToken, password }
          : { email, otp, password };

      const res = await apiFetch("/api/auth/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to activate account.");
        return;
      }
      setActivated(true);
    } catch {
      setError("Network error while activating account.");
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
          Activate Staff Account
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Verify your email invitation and create your password.
        </p>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {activated ? (
        <div className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700" />
          <p className="text-sm font-semibold text-slate-800">
            Your USA Pharma account is now verified and active.
          </p>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#0A1628] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#142B4F]"
          >
            Sign In to Portal
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {urlToken && (
            <div className="flex gap-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setMode("token")}
                className={`flex-1 rounded-lg py-2 ${mode === "token" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
              >
                Invitation Link
              </button>
              <button
                type="button"
                onClick={() => setMode("otp")}
                className={`flex-1 rounded-lg py-2 ${mode === "otp" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"}`}
              >
                Email + OTP
              </button>
            </div>
          )}

          {mode === "token" && urlToken ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700">
              {tokenValid === null
                ? "Checking invitation token..."
                : tokenValid
                ? `Activating ${inviteInfo.name} (${inviteInfo.email}${inviteInfo.employeeCode ? ` · ${inviteInfo.employeeCode}` : ""})`
                : "This invitation link is invalid, used, or expired. Request a new invitation from your administrator."}
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Invited Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@usapharma.co.in"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  Invitation 6-Digit OTP
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  pattern="\d{6}"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-bold tracking-[0.25em] text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
              Create Password
            </label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper, lower, number, symbol"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
              Confirm Password
            </label>
            <input
              type={showPwd ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm password"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading || (mode === "token" && tokenValid === false)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1628] to-[#1D4ED8] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4" />
            {loading ? "Activating Account..." : "Verify & Activate Account"}
          </button>
        </form>
      )}

      <div className="mt-6 border-t border-slate-200 pt-4 text-center">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-700">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Portal Sign In
        </Link>
      </div>
    </div>
  );
}
