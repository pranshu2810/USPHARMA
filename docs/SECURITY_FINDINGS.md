# Security Findings & Remediation Log — USA Pharma

## 1. Dependency Vulnerability Scan (`npm audit --omit=dev`)
Observed scan on installed runtime dependencies (`71 prod`, `563 total`):
- **Critical (Prod):** `0`
- **High (Prod):** `6` (`zod`, `postcss`, `@prisma/config`, `prisma`, `deepmerge-ts`, `effect`)
- **Moderate (Prod):** `1` (`next` transitive `postcss`)
- **Dev-Only Critical/Moderate:** `vitest` / `@vitest/mocker` / `tinypool` (test runner only; never shipped to production runtime)

### Risk & Mitigation Assessment
- **`zod` (`3.25.76`):** Advisory concerns oversized constrained collection exhaustion. Mitigated server-side via `readJsonWithLimit` (`16 KB`–`32 KB` max JSON body) and explicit `.max(...)` string/array bounds in `src/lib/validators.ts`. Upgrading to Zod v4 is a breaking major change deferred intentionally to preserve schema stability.
- **`postcss` / `next` (`15.5.29`):** Build-time CSS tooling; does not process untrusted user CSS at runtime.
- **`@prisma/config` / `prisma` (`6.19.3`):** CLI/build-time schema tooling only; not invoked from untrusted HTTP input.

## 2. Application & Infrastructure Security Findings

| ID | Finding | Severity | Status | Fix Implemented |
| :--- | :--- | :--- | :--- | :--- |
| SEC-01 | Password hashing, invites, OTP & reset workflows | Critical | **PASS** | Argon2id (`@node-rs/argon2`), single-use HMAC tokens & 6-digit OTPs (`AuthToken`), max `5` attempts, mass session revocation on reset/suspension |
| SEC-02 | Missing `Content-Security-Policy` header | High | **PASS** | Added CSP in `src/middleware.ts` (`object-src 'none'`, `frame-ancestors 'self'`, `base-uri 'self'`, `form-action 'self'`) |
| SEC-03 | Unbounded JSON body parsing on public/auth APIs | Medium | **PASS** | Added `readJsonWithLimit` (`413 Payload Too Large` guard) across `/api/enquiries` and `/api/auth/*` |
| SEC-04 | CSRF & Cross-Origin Mutation Protection | High | **PASS** | Signed `usa_pharma_csrf` double-submit cookie + `x-csrf-token` header + strict `ALLOWED_ORIGINS` verification |
| SEC-05 | Brute-Force Login, OTP & Enquiry Spam | High | **PASS** | DB-backed `RateLimitBucket` (`src/lib/rate-limit.ts`) + 5-failure account lockout + constant-time dummy Argon2 verify (prevents user enumeration) |
| SEC-06 | Employee Horizontal/Territory Privilege Scoping | High | **PASS** | `/api/employee/dashboard` and `/api/employee/visit-reports` restrict records to own `employeeProfileId` and assigned `territoryId` |
| SEC-07 | Uploaded Media Execution Risk | High | **PASS** | Magic-byte PNG/JPEG/WEBP validation (`src/lib/upload.ts`), stored outside `public/`, served with `nosniff` + `Content-Security-Policy: default-src 'none'; sandbox` |
| SEC-08 | `X-Powered-By` Technology Disclosure | Low | **PASS** | Set `poweredByHeader: false` in `next.config.ts` |
| SEC-09 | Raw Health Detail Exposure | Low | **PASS** | Added minimal `GET /health` and trimmed `GET /api/health` to `{ status, timestamp }` |
| SEC-10 | Live Email Provider & Production PostgreSQL | — | **ACTION REQUIRED** | Configure `RESEND_API_KEY` (or SMTP + SPF/DKIM/DMARC) and PostgreSQL 16 credentials before production launch |
