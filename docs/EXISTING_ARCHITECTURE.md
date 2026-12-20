# Existing Architecture — USA Pharma Platform

## 1. Framework & Runtime Stack
Contrary to the prompt's generic assumption of a React + Vite SPA, inspection of `package.json`, `next.config.ts`, and `src/app/` confirms this application is a **full-stack Next.js 15 App Router** monorepo with integrated server-rendered pages, REST API routes, and relational database persistence:

- **Framework:** Next.js `15.5.29` (`next`, App Router with Server Components + Client Components)
- **Language:** TypeScript `5.x` (`react`, `react-dom` v19)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`) + custom editorial tokens in `src/app/globals.css`
- **3D & Motion:** Three.js (`three`) and Framer Motion (`framer-motion`)
- **Database ORM:** Prisma `6.19.3` (`@prisma/client`)
- **Database Engines:**
  - Local development: SQLite (`prisma/schema.prisma`, `prisma/dev.db`)
  - Staging / Production: PostgreSQL 16 (`prisma/schema.postgresql.prisma`)
- **Authentication & Security:**
  - Password hashing: Argon2id (`@node-rs/argon2`, `19 MiB` memory cost) with transparent legacy `scrypt$` rehash on login
  - Sessions: Database-backed `Session` table with SHA-256 hashed tokens and `HttpOnly`, `SameSite=Lax`, adaptive `Secure` cookies
  - Email / OTP / Invites: `AuthToken` table + `nodemailer` (SMTP) / Resend HTTPS API (`src/lib/email.ts`)
  - Rate Limiting: Database-backed `RateLimitBucket` (`src/lib/rate-limit.ts`)
  - CSRF: Double-submit HMAC-SHA-256 token (`usa_pharma_csrf` cookie + `x-csrf-token` header) + `Origin`/`Referer` validation (`src/lib/csrf.ts`)

## 2. Directory Map

```text
src/
├── middleware.ts                     # CORS allowlist + X-Robots-Tag noindex headers
├── app/
│   ├── layout.tsx                    # Root layout, Google Fonts, global metadata, GA4/GSC scripts
│   ├── globals.css                   # Tailwind v4 + editorial & portal design tokens
│   ├── robots.ts                     # Dynamic robots.txt
│   ├── sitemap.ts                    # Dynamic sitemap.xml (approved & published products)
│   ├── page.tsx                      # Public Homepage (SSR + 3D MolecularStructure)
│   ├── about/page.tsx                # Public About Us (SSR + DB CMS)
│   ├── products/page.tsx             # Public Product Catalogue (SSR + client filter/search)
│   ├── products/[slug]/page.tsx      # Public Product Detail & Composition (SSR + Product JSON-LD)
│   ├── quality-assurance/page.tsx    # Public Quality Assurance (SSR)
│   ├── contact/page.tsx              # Public Contact & Enquiry (SSR + EnquiryForm)
│   ├── login/page.tsx                # Staff/Admin Portal Login (noindex)
│   ├── forgot-password/page.tsx      # Password reset request (noindex)
│   ├── reset-password/page.tsx       # Token/OTP password reset (noindex)
│   ├── activate/page.tsx             # Invited employee account activation (noindex)
│   ├── admin/page.tsx                # Protected Admin Control Center (noindex)
│   ├── employee/page.tsx             # Protected Field Officer Portal (noindex)
│   └── api/
│       ├── health/route.ts           # Service & DB health check
│       ├── products/route.ts         # Public approved products GET endpoint
│       ├── enquiries/route.ts        # Public enquiry POST endpoint (rate-limited + email alert)
│       ├── files/[filename]/route.ts # Safe uploaded product image reader (nosniff + CSP)
│       ├── auth/*                    # csrf, login, logout, me, activate, forgot/reset-password, otp/*
│       ├── employee/*                # dashboard, attendance, visit-reports (self-scoped)
│       └── admin/*                   # overview, products, employees, doctors, territories, visits, attendance, enquiries, content, roles, backups, upload
├── components/                       # Shared UI, 3D visual, motion primitives, forms, portals
└── lib/                              # Auth, tokens, CSRF, rate-limit, email, env, logger, audit, upload, validators, permissions, prisma
```

## 3. Data Models (`prisma/schema.prisma`)
1. **Identity & Access:** `Role`, `User`, `Session`, `AuthToken`, `RateLimitBucket`, `AuditLog`
2. **Product Catalog & Governance:** `Product`, `ProductIngredient`, `ProductImage`, `ProductAuditLog`
3. **Field Operations & CRM:** `Territory`, `EmployeeProfile`, `DoctorChemist`, `VisitAssignment`, `VisitReport`, `AttendanceLog`, `EmployeeTarget`
4. **Website CMS & Enquiries:** `SiteContent`, `ContactEnquiry`
