# USA Pharma — Commercial Deployment, SEO & Version 2 Guide

## 1. Client Ownership & Self-Hosting Model
USA Pharma retains full ownership and administrative control over:
- Domain & DNS (`usapharma.co.in`)
- Source code repository (Next.js + Prisma + TypeScript)
- Relational Database & uploaded media (`storage/uploads`)
- Automated backups (`storage/backups`)

---

## 2. Production Deployment (VPS / Docker / Cloud)

### Option A: Node.js + PostgreSQL on Ubuntu VPS
1. Provision a PostgreSQL 16 database (`usapharma_prod`).
2. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
3. Configure `.env` in production:
   ```env
   DATABASE_URL="postgresql://usapharma:STRONG_PASSWORD@localhost:5432/usapharma_prod?schema=public"
   NEXT_PUBLIC_SITE_URL="https://usapharma.co.in"
   UPLOAD_STORAGE_DIR="/var/lib/usapharma/uploads"
   BACKUP_STORAGE_DIR="/var/lib/usapharma/backups"
   ```
4. Build and start:
   ```bash
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   npm run db:seed
   npm run build
   npm run start
   ```
5. Put Nginx or Caddy in front of port `3000` with HTTPS (Let's Encrypt TLS) and `client_max_body_size 10M`.

### Option B: Docker Compose
Run `docker compose up -d --build` using the included `Dockerfile` and `docker-compose.yml`.

---

## 3. Database Backups & Security Checklist
- **Local / SQLite Mode**: Admins can trigger and download point-in-time snapshots directly from **Admin Portal → Governance → Backups & Audit Logs**, or run `npm run db:backup` via cron.
- **PostgreSQL Production Mode**: Schedule daily compressed backups on the server:
  ```bash
  pg_dump "$DATABASE_URL" | gzip > /var/backups/usapharma-$(date +%F).sql.gz
  ```
- **First-Day Security Actions**:
  1. Sign in as `admin@usapharma.co.in` and rotate all default seeded passwords.
  2. Review the 6 seeded products in **Admin Portal → Products & Approvals** and add the 7th medicine + upcoming 3–4 formulations when verified data and pack photos are ready.
  3. Confirm HTTPS is enforced so session cookies carry the `Secure` attribute.

---

## 4. Google Search Console & Analytics (GA4) Setup
1. **Google Search Console**:
   - Open [Google Search Console](https://search.google.com/search-console) and add property `https://usapharma.co.in`.
   - Choose **HTML tag** verification, copy the verification token, and set `NEXT_PUBLIC_GSC_VERIFICATION="your-token"` in `.env` (already wired in `src/app/layout.tsx`).
   - After deployment, submit `https://usapharma.co.in/sitemap.xml` inside Search Console → Sitemaps.
   - Verify `/robots.txt` confirms `/admin`, `/employee`, `/login`, and `/api/` are disallowed.
2. **Google Analytics 4 (GA4)**:
   - Create a GA4 Web Data Stream for `https://usapharma.co.in`.
   - Set `NEXT_PUBLIC_GA_MEASUREMENT_ID="G-XXXXXXXXXX"` in `.env` and redeploy; `src/app/layout.tsx` loads gtag automatically when configured.
3. **Branded Search Optimization**:
   - Target phrases (`USA Pharma`, `USA Pharma Dehradun`, `USA Pharma Products`, verified formulation names) are naturally integrated in page titles, headings, Dehradun/Bangalore address blocks, and `Organization` / `Product` JSON-LD without fabricated claims or ranking guarantees.

---

## 5. Version 2 E-Commerce Expansion Architecture (2–3 Months Later)
Version 1 deliberately excludes customer registration, shopping cart, checkout, and payment gateways while preparing clean structural seams:
- **Catalog Readiness**: `Product` already models `sku`, `mrpAmount`, `gstRate`, `packSize`, and `isPublished`.
- **Additive V2 Models**: Add `CustomerAccount`, `Cart`, `CartItem`, `Order`, `OrderItem`, and `PaymentTransaction` tables referencing `Product.id` via foreign keys without altering V1 field-force or governance workflows.
- **Route Isolation**: Mount V2 customer APIs under `/api/v2/store/*` and storefront routes under `/account`, `/cart`, and `/checkout`, keeping `/admin` and `/employee` completely isolated.
