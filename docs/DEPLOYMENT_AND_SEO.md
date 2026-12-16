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

## 2. Oracle Cloud Always Free Deployment (Recommended \$0 Forever)

This repository includes turnkey Oracle Cloud Always Free support via [Dockerfile](../Dockerfile), [docker-compose.yml](../docker-compose.yml), [Caddyfile](../Caddyfile), and [oracle-cloud-setup.sh](../scripts/oracle-cloud-setup.sh):

### Step 1: Create an Always Free VM in Oracle Cloud (OCI)
1. Sign in to Oracle Cloud Console → **Compute → Instances → Create Instance**.
2. Choose **Ubuntu 22.04 or 24.04**.
3. Pick an **Always Free-eligible** shape:
   - **VM.Standard.A1.Flex (Ampere ARM64)**: up to 4 OCPUs & 24 GB RAM free (pick e.g. 2 OCPUs / 6–12 GB RAM, or 1 OCPU / 6 GB RAM), **or**
   - **VM.Standard.E2.1.Micro (AMD64)**: 1 OCPU / 1 GB RAM free (if using Micro, add a 2 GB swapfile before `docker compose build`).
4. Download your SSH private key and create the instance.

### Step 2: Open Ports 80 & 443 in OCI VCN Security List
1. Go to your instance's **Virtual Cloud Network (VCN) → Subnet → Security List → Add Ingress Rules**:
   - Source CIDR `0.0.0.0/0`, IP Protocol `TCP`, Destination Port `80`
   - Source CIDR `0.0.0.0/0`, IP Protocol `TCP`, Destination Port `443`

### Step 3: SSH In, Clone & Run Setup
```bash
ssh -i ~/Downloads/ssh-key.key ubuntu@<YOUR_ORACLE_PUBLIC_IP>
git clone https://github.com/pranshu2810/USPHARMA.git
cd USPHARMA
chmod +x scripts/oracle-cloud-setup.sh
./scripts/oracle-cloud-setup.sh
```
The setup script installs Docker, opens Ubuntu `iptables`/`ufw` for ports 80 & 443, generates fresh secrets in `.env` and `.env.production`, builds the containers (`postgres`, `web`, `caddy`, `pg_backup`), automatically pushes the PostgreSQL schema, and seeds the 6 verified products and roles.

### Step 4: Bootstrap Your Real Admin Account
```bash
sudo docker compose exec \
  -e BOOTSTRAP_ADMIN_EMAIL="your.email@usapharma.co.in" \
  -e BOOTSTRAP_ADMIN_NAME="USA Pharma Admin" \
  -e BOOTSTRAP_ADMIN_PASSWORD="YourStrong#Password2026" \
  web npm run db:bootstrap-admin
```
Visit `http://<YOUR_ORACLE_PUBLIC_IP>/login` to verify immediately.

### Step 5: Enable Automatic HTTPS & Live Email
1. Point your domain's DNS `A` record (`usapharma.co.in` and `www.usapharma.co.in`) to `<YOUR_ORACLE_PUBLIC_IP>`.
2. In `.env`, change `SITE_ADDRESS=:80` to `SITE_ADDRESS=usapharma.co.in, www.usapharma.co.in`.
3. In `.env.production`, update:
   - `NEXT_PUBLIC_SITE_URL="https://usapharma.co.in"`
   - `ALLOWED_ORIGINS="https://usapharma.co.in,https://www.usapharma.co.in"`
   - `FORCE_SECURE_COOKIES="true"` and `FORCE_INSECURE_LOCAL_COOKIES="false"`
   - Set `EMAIL_PROVIDER="resend"` and `RESEND_API_KEY="re_..."` (or SMTP settings).
4. Recreate Caddy and Web: `sudo docker compose up -d`. Caddy automatically obtains and renews Let's Encrypt TLS certificates.

---

## 3. Production Database & Migrations (PostgreSQL 16)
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
