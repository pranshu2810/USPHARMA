import fs from "node:fs/promises";
import path from "node:path";

async function runBackup() {
  const backupDir = path.resolve(process.cwd(), process.env.BACKUP_STORAGE_DIR || "./storage/backups");
  await fs.mkdir(backupDir, { recursive: true });

  const dbUrl = process.env.DATABASE_URL || "file:./dev.db";
  if (!dbUrl.startsWith("file:")) {
    console.log("PostgreSQL backup mode: run pg_dump \"$DATABASE_URL\" > backup.sql");
    return;
  }

  const relativePath = dbUrl.replace(/^file:/, "");
  const sourcePath = path.resolve(process.cwd(), "prisma", relativePath);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const destPath = path.join(backupDir, `usapharma-db-${stamp}.db`);

  await fs.copyFile(sourcePath, destPath);
  console.log(`Database backup created: ${destPath}`);
}

runBackup().catch((err) => {
  console.error("Backup failed:", err);
  process.exit(1);
});
