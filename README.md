# USA Pharma — Corporate Website & Business Management System

Production-grade corporate website, pharmaceutical product governance platform, Admin Control Center, and Field Employee Portal for **USA Pharma** (`https://usapharma.co.in/`).

## Key Architecture & Capabilities

### 1. Public Corporate Website & SEO
- **Pages**: Home (`/`), About Us (`/about`), Products Catalogue (`/products`), Product Details (`/products/[slug]`), Quality Assurance (`/quality-assurance`), Contact & Business Enquiry (`/contact`).
- **Editorial Experience**: Minimalist alabaster/navy/blue/green palette with a Three.js molecular structure visual and Framer Motion scroll transitions.
- **Pharmaceutical Accuracy Governance**: Displays only **approved and published** products (`approvalStatus = "APPROVED"`, `isPublished = true`) with verified compositions, pack details, and imagery.
- **Technical SEO**: Page-specific titles/descriptions, canonical URLs, `Organization` and `Product` JSON-LD structured data, dynamic `sitemap.xml`, `robots.txt`, and `X-Robots-Tag: noindex, nofollow` HTTP headers keeping `/admin`, `/employee`, `/login`, `/activate`, `/forgot-password`, `/reset-password`, and `/api/*` out of search indexing.

### 2. Authentication, Security & Account Lifecycle
- **Password Hashing**: **Argon2id** (`@node-rs/argon2`, `19 MiB` memory cost) with transparent upgrade of any legacy hashes.
- **Account Invitation & Verification**: Admins invite staff via email (`POST /api/admin/employees` / `POST /api/admin/employees/[id]/invite`). Employees activate via single-use token link (`/activate?token=...`) or 6-digit OTP and choose their own strong password. No hardcoded passwords are required.
- **Forgot Password & OTP Verification**: `/forgot-password` and `/reset-password` support single-use token links and 6-digit OTPs with expiry, attempt limits, mass session revocation, and non-enumerating responses.
- **Account Governance**: Admins can invite, activate, suspend, deactivate, or delete accounts (`status`: `INVITED`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED`), automatically revoking active sessions on suspension/deactivation.
- **CSRF, Rate Limiting & Headers**: Double-submit HMAC-signed CSRF token (`x-csrf-token`) + `Origin` verification, database-backed `RateLimitBucket` protection against brute force and OTP/enquiry abuse, `HttpOnly`/`SameSite=Lax`/`Secure` session cookies, strict upload magic-byte verification, `Content-Security-Policy` on uploaded files, and `AuditLog` tracking.

### 3. Role-Based Access Control (RBAC)
- Enforced server-side on every API route (`requireApiAuth` + permission matrix + CSRF checks):
  1. **Public Viewer**: Corporate pages and rate-limited enquiry submission.
  2. **Employee (`/employee`)**: Territory-scoped assigned visits, attendance check-in/out, and visit report submission (strictly isolated to own records; only Admin-approved reports count toward targets).
  3. **Admin (`/admin`)**: Full product workflow/approvals, employee invitations & lifecycle, doctors/chemists/stockists, territories, visit assignments/approvals, CMS editing, enquiries, RBAC permissions, audit logs, and backups.

---

## Local Development Setup

1. Copy `.env.example` to `.env` and set your secrets (`AUTH_TOKEN_SECRET`, database URL, and optional SMTP/Resend credentials).
2. Install dependencies, apply Prisma migrations, and seed verified master data:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```

3. Bootstrap or invite your initial administrator via environment variables (never hardcoded):

```bash
BOOTSTRAP_ADMIN_EMAIL="admin@usapharma.co.in" \
BOOTSTRAP_ADMIN_NAME="USA Pharma Administrator" \
BOOTSTRAP_ADMIN_PASSWORD="YourStrongUniquePassword#2026" \
npm run db:bootstrap-admin
```

4. Start the server:

```bash
npm run dev
```

---

## Verification & Testing

```bash
npx tsc --noEmit
npm run test
npm run build
```

See [docs/DEPLOYMENT_AND_SEO.md](docs/DEPLOYMENT_AND_SEO.md) for staging/production environment configuration, PostgreSQL deployment, transactional email DNS authentication (SPF/DKIM/DMARC), persistent volumes, backups, and Google Search Console setup.
