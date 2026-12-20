# Production Deployment Guide — USA Pharma

*(See also [DEPLOYMENT_AND_SEO.md](DEPLOYMENT_AND_SEO.md) for full Oracle Cloud Always Free & DNS commands.)*

## 1. Hosting Architecture Options
- **Full Persistent Production (Recommended, \$0 on Oracle Cloud Always Free or VPS):** Docker Compose (`postgres` + `web` + `caddy` HTTPS + `pg_backup`) using `prisma/schema.postgresql.prisma` and `./scripts/oracle-cloud-setup.sh`.
- **Fast No-Card Preview / Staging:** Vercel (Hobby) + Neon PostgreSQL + Resend (`npx prisma generate --schema prisma/schema.postgresql.prisma && npm run build`). Requires cloud object storage if `/admin` image uploads must persist across serverless deployments.

## 2. Production Startup & Health Verification
- **Start Command:** `npm run start` (`next start -p $PORT` with `scripts/docker-entrypoint.sh` syncing PostgreSQL schema on boot when `RUN_DB_SYNC_ON_START=true`).
- **Health Endpoints:**
  - Minimal check: `GET /health` -> `200 {"status":"ok","timestamp":"..."}` (`503` if DB unreachable).
  - API check: `GET /api/health` -> `200 {"status":"ok","timestamp":"..."}`.
- **Admin Provisioning:** Never deploy default passwords; create your live Administrator via:
  ```bash
  BOOTSTRAP_ADMIN_EMAIL="admin@<your-domain>" \
  BOOTSTRAP_ADMIN_NAME="USA Pharma Admin" \
  BOOTSTRAP_ADMIN_PASSWORD="<strong-unique-password>" \
  npm run db:bootstrap-admin
  ```
