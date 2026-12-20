# Project Audit — USA Pharma Platform

**Audit Date:** 2026-12-20  
**Repository:** `c:\Users\prans\OneDrive\Desktop\USAPHARMA`  
**Stack:** Next.js 15.5.29 (App Router, TypeScript), Tailwind CSS v4, Three.js, Framer Motion, Prisma 6.19.3 (SQLite dev / PostgreSQL 16 prod), Argon2id (`@node-rs/argon2`), Nodemailer / Resend.

---

## 1. Phase One Findings Summary

| Area | Finding | Severity | Resolution Status |
| :--- | :--- | :--- | :--- |
| Domain Mismatch | Prompt specifies `usapharma.org`, while existing codebase, `.env.example`, and `email.ts` default to `usapharma.co.in` | **ACTION REQUIRED** | Preserved `usapharma.co.in` pending business-owner confirmation (`NEXT_PUBLIC_SITE_URL` env-driven) |
| Missing Privacy & DPDP Notice | No `/privacy-policy` page and no explicit enquiry consent / non-clinical data boundary on `/contact` | **High** | **Resolved** — Created `/privacy-policy` + added `consentAccepted` checkbox & server Zod validation |
| Content-Security-Policy | Missing `Content-Security-Policy` HTTP response header on HTML routes | **High** | **Resolved** — Added CSP header in `src/middleware.ts` (`object-src 'none'`, `frame-ancestors 'self'`, `base-uri 'self'`) |
| JSON Payload Size Limit | Unbounded `request.json()` calls on public/auth endpoints | **Medium** | **Resolved** — Added `readJsonWithLimit` returning `413` on oversized JSON bodies |
| `/health` Minimal Route | Only `/api/health` existed; returned extra `environment` & `database` fields | **Medium** | **Resolved** — Added `GET /health` returning strictly `{ status, timestamp }` and trimmed `/api/health` |
| Technical SEO Completeness | Missing `twitter` card metadata, `WebSite` JSON-LD, `BreadcrumbList` JSON-LD, and `manifest.ts` | **Medium** | **Resolved** — Added `src/lib/seo.ts`, `src/app/manifest.ts`, `WebSite` + `BreadcrumbList` JSON-LD |
| Hero 3D Bundle Size | Static import of `three` in `/` increased initial JS load (`144 kB` route chunk) | **Medium** | **Resolved** — Lazy-loaded via `next/dynamic(..., { ssr: false })` in `HomeMolecularStage.tsx` |
| Accessibility | Missing skip-to-content link, global `:focus-visible` ring, and some `htmlFor` form bindings | **Medium** | **Resolved** — Added skip link, `:focus-visible` outline, `role="alert"`, and `htmlFor`/`id` pairs |
| Dependency Advisories | `npm audit` reported 7 prod-graph advisories (`zod`, `postcss`, `@prisma/config`) & 3 dev-only (`vitest`/`tinypool`) | **High** | **Mitigated / Documented** — `critical: 0` in prod deps; mitigated by server input size limits; see `SECURITY_FINDINGS.md` |
| Unverified `/services` Route | Master prompt lists "Services", which does not exist as a dedicated page in the repository | **Low** | Documented as `ACTION REQUIRED` rather than fabricating unverified service offerings |

## 2. Preserved Business Capabilities
- Public corporate website (`/`, `/about`, `/products`, `/products/[slug]`, `/quality-assurance`, `/contact`, `/privacy-policy`).
- Admin Control Center (`/admin`) for products/approvals/archives/deletions, employees/invitations/status, doctors/chemists/stockists, territories, visit assignments/approvals, attendance, enquiries, CMS, RBAC roles, audit logs, and DB backups.
- Field Employee Portal (`/employee`) with strict self-scoped assignments, daily check-in/out attendance, visit report submission, and approved-only target metrics.
