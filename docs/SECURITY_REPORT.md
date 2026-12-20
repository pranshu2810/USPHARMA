# Security Hardening & RBAC Report — USA Pharma

## 1. Verified Security Controls

| Control | Status | Observed Verification |
| :--- | :--- | :--- |
| Password Hashing (Argon2id) | **PASS** | `@node-rs/argon2` (`m=19456, t=2, p=1`); legacy `scrypt$` hashes auto-upgraded on login |
| User Enumeration Defense | **PASS** | Constant-time dummy Argon2id check on missing/invited users; generic `200` on `/api/auth/forgot-password` & `/api/auth/otp/request` |
| Single-Use Tokens & OTPs | **PASS** | HMAC-SHA-256 hashed in `AuthToken`; `15m` reset / `10m` OTP / `48h` invite expiry; max `5` OTP attempts; atomic `usedAt` consumption |
| Brute-Force & Spam Rate Limiting | **PASS** | DB-backed `RateLimitBucket` on login, forgot-password, OTP, activate, and enquiries + 5-failure lockout |
| CSRF & CORS Enforcement | **PASS** | Double-submit signed `usa_pharma_csrf` + `x-csrf-token` + `ALLOWED_ORIGINS` (`403` verified on cross-origin POST) |
| Request Body Size Limits | **PASS** | `readJsonWithLimit` (`16 KB` auth, `32 KB` enquiries) verified returning `413` on oversized JSON |
| HTTP Security Headers & CSP | **PASS** | Verified live: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, `Permissions-Policy`, no `X-Powered-By`, HSTS in prod |
| RBAC Cross-Role Isolation | **PASS** | Verified `401` unauthenticated, `403` Employee -> Admin API, `403` Admin -> Employee field API, territory scoping |
| File Upload Protection | **PASS** | Magic-byte PNG/JPEG/WEBP validation (`<= 5 MB`), stored outside `public/`, served with `nosniff` + `Content-Security-Policy: default-src 'none'; sandbox` |
| Audit Logging & PII Redaction | **PASS** | `AuditLog` + `ProductAuditLog` for sensitive ops; `src/lib/logger.ts` redacts passwords, tokens, OTPs, cookies, API keys |
| Dependency Audit (`npm audit --omit=dev`) | **ACTION REQUIRED** | `0` critical runtime vulns; 7 transitive high/moderate advisories (`zod@3.25.76`, `postcss`/`next`, `prisma` CLI) mitigated by body limits/build-only scope; `vitest` critical advisories are dev-only |

## 2. Healthcare & Data Protection (DPDP Act, 2023 Notice)
- Created `/privacy-policy` documenting minimal contact data collection, purpose limitation, retention, security safeguards, and deletion contact (`usapharma07@gmail.com`).
- Enforced mandatory consent + non-clinical boundary checkbox (`consentAccepted`) on `/contact` and `POST /api/enquiries`.
- Formal legal compliance review with qualified counsel is `ACTION REQUIRED` prior to commercial launch.
