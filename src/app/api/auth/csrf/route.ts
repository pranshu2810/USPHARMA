import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { CSRF_COOKIE_NAME, createCsrfToken, isValidCsrfToken } from "@/lib/csrf";
import { getAppEnvironment } from "@/lib/env";

async function shouldUseSecureCookie(): Promise<boolean> {
  if (process.env.FORCE_SECURE_COOKIES === "true") return true;
  if (getAppEnvironment() === "production" && process.env.FORCE_INSECURE_LOCAL_COOKIES !== "true") {
    return true;
  }
  try {
    const hdrs = await headers();
    const proto = hdrs.get("x-forwarded-proto");
    if (proto) return proto.split(",")[0]?.trim() === "https";
    const origin = hdrs.get("origin") || hdrs.get("referer");
    if (origin) return origin.startsWith("https://");
  } catch {
    // ignore
  }
  return false;
}

export async function GET() {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  const token = isValidCsrfToken(existing) && existing ? existing : createCsrfToken();

  const secure = await shouldUseSecureCookie();
  cookieStore.set(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // Readable by same-origin client script for double-submit x-csrf-token header
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  return NextResponse.json(
    { csrfToken: token },
    { headers: { "Cache-Control": "no-store" } }
  );
}
