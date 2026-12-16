import { NextResponse, type NextRequest } from "next/server";

const PRIVATE_PREFIXES = [
  "/admin",
  "/employee",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/activate",
  "/api",
];

function getAllowedCorsOrigins(request: NextRequest): Set<string> {
  const raw = process.env.ALLOWED_ORIGINS || process.env.NEXT_PUBLIC_SITE_URL || "";
  const list = raw
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (host) {
    list.push(`https://${host}`, `http://${host}`);
  }
  if (process.env.NODE_ENV !== "production") {
    list.push("http://localhost:3000", "http://127.0.0.1:3000");
  }
  return new Set(list);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const origin = request.headers.get("origin")?.replace(/\/$/, "");
  const allowedOrigins = getAllowedCorsOrigins(request);
  const originAllowed = Boolean(origin && allowedOrigins.has(origin));

  // Handle CORS preflight requests for API routes
  if (pathname.startsWith("/api/") && request.method === "OPTIONS") {
    if (origin && !originAllowed) {
      return new NextResponse(null, { status: 403 });
    }
    const preflightHeaders = new Headers();
    if (origin && originAllowed) {
      preflightHeaders.set("Access-Control-Allow-Origin", origin);
      preflightHeaders.set("Access-Control-Allow-Credentials", "true");
      preflightHeaders.set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
      preflightHeaders.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-CSRF-Token"
      );
      preflightHeaders.set("Vary", "Origin");
    }
    return new NextResponse(null, { status: 204, headers: preflightHeaders });
  }

  const response = NextResponse.next();

  // Keep private portals, auth endpoints, and APIs strictly out of search indexing
  if (PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  if (pathname.startsWith("/api/") && origin && originAllowed) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/).*)",
  ],
};
