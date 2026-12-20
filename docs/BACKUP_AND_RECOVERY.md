# Backup & Recovery Runbook — USA Pharma

## 1. Automated & Manual Backup Mechanisms
1. **Docker Production Daily Backups (`docker-compose.yml` → `pg_backup` service):**
   - Runs every `86400` seconds (`24h`) using `pg_dump` compressed with `gzip`.
   - Writes timestamped files (`usapharma-db-YYYY-MM-DDTHH-MM-SSZ.sql.gz`) to persistent volume `/backups` (`app_backups`).
   - Automatically prunes backup archives older than `30` days.
2. **CLI Backup Script (`scripts/backup-db.ts` via `npm run db:backup`):**
   - Supports both SQLite (`file:...` copy) and PostgreSQL (`pg_dump --no-owner --no-privileges`) with configurable `BACKUP_RETENTION_DAYS` pruning.
3. **Admin Portal Snapshots (`/api/admin/backups`):**
   - Restricted strictly to `ADMIN` with `backups:manage` permission and filename regex validation (`^usapharma-db-[a-zA-Z0-9_-]+\.db$`).

## 2. Recovery Verification Procedure
### PostgreSQL Restore (`*.sql.gz`)
```bash
gunzip -c /app/storage/backups/usapharma-db-TIMESTAMP.sql.gz | \
  docker compose exec -T postgres psql -U usapharma -d usapharma_prod
```
### Persistent Media Restore (`/app/storage/uploads`)
Back up the `app_uploads` Docker volume alongside database snapshots:
```bash
docker run --rm -v usapharma_app_uploads:/data -v $(pwd):/backup alpine \
  tar czf /backup/uploads-$(date +%F).tar.gz -C /data .
```
### Status
- Local SQLite backup creation (`npm run db:backup`): **PASS**
- PostgreSQL `pg_backup` container restore test on target host: **NOT TESTED** (execute on live PostgreSQL deployment before go-live).
