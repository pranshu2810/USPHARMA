import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAllowedOrigins, getAuthSecret } from "@/lib/env";

export const CSRF_COOKIE_NAME = "usa_pharma_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

export function signCsrfNonce(nonce: string): string {
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(`csrf:${nonce}`)
    .digest("hex");
  return `${nonce}.${sig}`;
}

export function createCsrfToken(): string {
  const nonce = crypto.randomBytes(24).toString("hex");
  return signCsrfNonce(nonce);
}

export function isValidCsrfToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig || nonce.length < 16) return false;
  const expected = signCsrfNonce(nonce);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isRequestOriginAllowed(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");

  const allowed = new Set(getAllowedOrigins());
  if (host) {
    allowed.add(`https://${host}`);
    allowed.add(`http://${host}`);
  }

  if (origin) {
    return allowed.has(origin.replace(/\/$/, ""));
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return allowed.has(refOrigin);
    } catch {
      return false;
    }
  }

  // No Origin/Referer header (e.g. non-browser API client or same-origin test harness)
  return true;
}

export async function verifyCsrfProtection(
  request: Request,
  options?: { requireTokenCookie?: boolean }
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  if (!isRequestOriginAllowed(request)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cross-site request origin is not permitted." },
        { status: 403 }
      ),
    };
  }

  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME);

  // When a CSRF cookie exists in the browser, or when explicitly required, enforce double-submit match
  if (cookieToken || options?.requireTokenCookie) {
    if (!cookieToken || !headerToken || !isValidCsrfToken(cookieToken)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Missing or invalid CSRF security token. Please refresh and try again." },
          { status: 403 }
        ),
      };
    }
    const a = Buffer.from(cookieToken);
    const b = Buffer.from(headerToken);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "CSRF token verification failed." },
          { status: 403 }
        ),
      };
    }
  }

  return { ok: true };
}
