"use client";

export function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function ensureCsrfToken(): Promise<string> {
  const existing = readCookie("usa_pharma_csrf");
  if (existing) return existing;
  try {
    const res = await fetch("/api/auth/csrf", { method: "GET", cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { csrfToken?: string };
      if (data.csrfToken) return data.csrfToken;
    }
  } catch {
    // ignore network error; caller will handle
  }
  return readCookie("usa_pharma_csrf") || "";
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers || {});

  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      headers.set("x-csrf-token", token);
    }
  }

  return fetch(input, {
    ...init,
    headers,
  });
}
