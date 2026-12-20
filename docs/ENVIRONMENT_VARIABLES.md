# Environment Variables Inventory — USA Pharma

All secrets and environment-specific settings are read server-side in `src/lib/env.ts` and never embedded in `NEXT_PUBLIC_*` client bundles (except intentionally public metadata/analytics IDs).

| Variable | Exposure | Required (Prod) | Purpose |
| :--- | :--- | :--- | :--- |
| `APP_ENV` | Server only | Yes | Environment mode (`development`, `staging`, `production`) |
| `NODE_ENV` | Server only | Yes | Node runtime mode (`production` in deployed builds) |
| `DATABASE_URL` | Server only | Yes | SQLite (`file:./dev.db`) locally; PostgreSQL connection string in staging/prod |
| `NEXT_PUBLIC_SITE_URL` | Public | Yes | Canonical site base URL used for SEO metadata, `sitemap.xml`, `robots.txt`, JSON-LD, and email links |
| `ALLOWED_ORIGINS` | Server only | Yes | Comma-separated strict CORS & CSRF origin allowlist |
| `AUTH_TOKEN_SECRET` | Server only | Yes | Minimum 32-char cryptographic HMAC secret for CSRF tokens, OTP hashes, and reset/invite tokens |
| `SESSION_COOKIE_NAME` | Server only | No | Session cookie name (default: `usa_pharma_session`) |
| `SESSION_TTL_HOURS` | Server only | No | Session expiration window in hours (default: `24`, recommended `12` in prod) |
| `FORCE_SECURE_COOKIES` | Server only | Yes (`true`) | Enforces `Secure` flag on session & CSRF cookies over HTTPS |
| `FORCE_INSECURE_LOCAL_COOKIES` | Server only | No (`false`) | Temporary escape hatch only for initial IP-based HTTP testing before DNS TLS is active |
| `FORCE_STRICT_SECRETS` | Server only | Yes (`true`) | Causes startup failure if `AUTH_TOKEN_SECRET` is missing/weak in production |
| `EMAIL_PROVIDER` | Server only | Yes | `"resend"` or `"smtp"` in production (`"console"` dev-only, `"test"` Vitest) |
| `EMAIL_FROM` | Server only | Yes | Verified sender address (e.g., `USA Pharma <noreply@usapharma.co.in>`) |
| `EMAIL_REPLY_TO` | Server only | No | Corporate reply-to address |
| `ADMIN_ALERT_EMAIL` | Server only | Yes | Destination inbox for new website enquiry alerts |
| `RESEND_API_KEY` | Server only | Conditional | Required if `EMAIL_PROVIDER="resend"` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Server only | Conditional | Required if `EMAIL_PROVIDER="smtp"` |
| `UPLOAD_STORAGE_DIR` | Server only | Yes | Persistent directory for uploaded product images |
| `BACKUP_STORAGE_DIR` | Server only | Yes | Persistent directory for database backups |
| `BACKUP_RETENTION_DAYS` | Server only | No | Days before `scripts/backup-db.ts` prunes expired backups (default `14`/`30`) |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_PASSWORD` | CLI only | Setup only | One-time CLI variables for `scripts/bootstrap-admin.ts`; unset after setup |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_EMPLOYEE_PASSWORD` | CLI only | Optional | Optional overrides for `prisma/seed.ts` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Public | Optional | Google Analytics 4 measurement ID (`G-...`), loaded only when configured |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Public | Optional | Google Search Console HTML meta verification token |
