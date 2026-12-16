# USA Pharma — Production Deployment, Email Auth, Storage & SEO Guide

## 1. Environments & Configuration Files
Separate configuration templates are included in the repository:
- **Development**: `.env.example` → copy to `.env` (`SQLite`, `APP_ENV="development"`).
- **Staging**: `.env.staging.example` → deploy as `.env.staging` (`PostgreSQL`, `APP_ENV="staging"`, `FORCE_STRICT_SECRETS="true"`, `FORCE_SECURE_COOKIES="true"`).
- **Production**: `.env.production.example` → deploy as `.env.production` (`PostgreSQL`, `APP_ENV="production"`, strict CORS `ALLOWED_ORIGINS`, HTTPS cookies, transactional email).

Generate a strong 256-bit `AUTH_TOKEN_SECRET`:
```bash
openssl rand -hex 32
```

---

## 2. Production Database & Migrations (PostgreSQL 16)
1. Provision a managed PostgreSQL 16 instance (or use the `postgres` service in `docker-compose.yml`).
2. Use `prisma/schema.postgresql.prisma` for PostgreSQL builds:
   ```bash
   npx prisma generate --schema prisma/schema.postgresql.prisma
   npx prisma db push --schema prisma/schema.postgresql.prisma
   ```
   *(For SQLite local/single-node deployments, run `npx prisma migrate deploy`.)*
3. Seed verified master roles, territories, CMS sections, and the 6 verified formulations:
   ```bash
   npm run db:seed
   ```
4. Provision the first real Administrator account using `BOOTSTRAP_ADMIN_EMAIL` (either with an email activation link or an initial strong password):
   ```bash
   BOOTSTRAP_ADMIN_EMAIL="admin@usapharma.co.in" npm run db:bootstrap-admin
   ```

---

## 3. Transactional Email & Sending-Domain Authentication
USA Pharma supports **Resend HTTPS API** (`RESEND_API_KEY`) and **SMTP** (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) via `src/lib/email.ts`.

Before sending live production invitations, OTPs, and password resets from `noreply@usapharma.co.in`:
1. Verify `usapharma.co.in` (or `mail.usapharma.co.in`) in your transactional email provider (Resend / Postmark / AWS SES / Brevo).
2. Add the provider-issued DNS records on your domain registrar:
   - **SPF** (`TXT`): authorize your email provider (`include:amazonses.com` / provider SPF).
   - **DKIM** (`CNAME` or `TXT`): publish the 2048-bit DKIM signing records provided by your ESP.
   - **DMARC** (`TXT` at `_dmarc.usapharma.co.in`): start with `v=DMARC1; p=quarantine; rua=mailto:usapharma07@gmail.com; pct=100` and move to `p=reject` after verifying alignment.
3. Configure `EMAIL_FROM`, `EMAIL_REPLY_TO`, and `ADMIN_ALERT_EMAIL` in `.env.production`.

---

## 4. Persistent File Storage, Automated Backups & Monitoring
- **Persistent Volumes**: `docker-compose.yml` mounts persistent named volumes at `/app/storage/uploads` (uploaded product packaging images served via `/api/files/[filename]`) and `/app/storage/backups`.
- **Automated Daily Backups**: The `pg_backup` service in `docker-compose.yml` executes compressed `pg_dump` snapshots every 24 hours with 30-day retention. You can also run `npm run db:backup` on a host cron job.
- **Health Check & Logging**: `/api/health` verifies database connectivity and upload storage readiness without exposing secrets. `src/lib/logger.ts` emits structured JSON logs with automatic redaction of passwords, tokens, OTPs, and API keys.
- **Reverse Proxy**: Terminate TLS at Nginx/Caddy/Cloudflare in front of port `3000`, enforce HTTPS redirects, and configure `client_max_body_size 10M`.

---

## 5. Google Search Console & Analytics Setup
1. Set `NEXT_PUBLIC_SITE_URL="https://usapharma.co.in"` and `NEXT_PUBLIC_GSC_VERIFICATION="<token>"` in `.env.production`.
2. Submit `https://usapharma.co.in/sitemap.xml` in Google Search Console.
3. Verify `/robots.txt` and response `X-Robots-Tag: noindex, nofollow, noarchive` headers keep `/admin`, `/employee`, `/login`, `/activate`, `/forgot-password`, `/reset-password`, and `/api/` out of search results.
4. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID="G-XXXXXXXXXX"` to enable GA4 automatically via `src/app/layout.tsx`.
