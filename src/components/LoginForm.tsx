"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { LockKeyhole, AlertCircle, ArrowLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

export function LoginForm() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<"password" | "otp">("password");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        return;
      }

      if (data.user?.roleCode === "EMPLOYEE") {
        router.push("/employee");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp() {
    if (!otpEmail.trim()) {
      setError("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      const res = await apiFetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: otpEmail, purpose: "LOGIN_OTP" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not request verification code.");
        return;
      }
      setOtpRequested(true);
      setInfo(data.message);
    } catch {
      setError("Network error while requesting verification code.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: otpEmail, otp: otpCode, purpose: "LOGIN_OTP" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        return;
      }
      if (data.user?.roleCode === "EMPLOYEE") {
        router.push("/employee");
      } else {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setError("Network error verifying code.");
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
          Portal Sign In
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600">
          Sign in with your Employee or Admin credentials.
        </p>
      </div>

      <div className="mt-5 flex gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-bold">
        <button
          type="button"
          onClick={() => {
            setAuthMode("password");
            setError(null);
            setInfo(null);
          }}
          className={`flex-1 rounded-lg py-2 transition ${
            authMode === "password" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
          }`}
        >
          Password Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setAuthMode("otp");
            setError(null);
            setInfo(null);
          }}
          className={`flex-1 rounded-lg py-2 transition ${
            authMode === "otp" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
          }`}
        >
          Email OTP Sign In
        </button>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {info && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {info}
        </div>
      )}

      {authMode === "password" ? (
        <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
              Email or Employee Code
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Enter email or employee code"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-bold text-blue-700 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1628] to-[#1D4ED8] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
          >
            <LockKeyhole className="h-4 w-4" />
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
              Registered Email Address
            </label>
            <input
              type="email"
              required
              value={otpEmail}
              onChange={(e) => setOtpEmail(e.target.value)}
              placeholder="name@usapharma.co.in"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {!otpRequested ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleRequestOtp}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A1628] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#142B4F] disabled:opacity-60"
            >
              <MailCheck className="h-4 w-4" />
              {loading ? "Sending Code..." : "Send 6-Digit Sign-In OTP"}
            </button>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-800">
                  6-Digit Verification OTP
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  pattern="\d{6}"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-bold tracking-[0.25em] text-slate-900 outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A1628] to-[#1D4ED8] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-60"
              >
                <LockKeyhole className="h-4 w-4" />
                {loading ? "Verifying OTP..." : "Verify & Sign In"}
              </button>
              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={loading}
                className="w-full text-center text-xs font-bold text-blue-700 hover:underline"
              >
                Resend OTP
              </button>
            </>
          )}
        </form>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs font-bold">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Public Website
        </Link>
        <Link href="/activate" className="text-blue-700 hover:underline">
          Activate Invited Account
        </Link>
      </div>
    </div>
  );
}
