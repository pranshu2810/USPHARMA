#!/bin/sh
set -e

if [ "${RUN_DB_SYNC_ON_START:-false}" = "true" ]; then
  echo "[USA Pharma] Syncing PostgreSQL schema..."
  npx prisma db push --schema=prisma/schema.postgresql.prisma --skip-generate

  echo "[USA Pharma] Running idempotent master data seed..."
  npm run db:seed
fi

exec "$@"
