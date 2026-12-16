import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function pruneOldBackups(backupDir: string, retentionDays: number) {
  if (retentionDays <= 0) return;
  const cutoff = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
  const entries = await fs.readdir(backupDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.startsWith("usapharma-db-")) continue;
    const fullPath = path.join(backupDir, entry.name);
    const stat = await fs.stat(fullPath);
    if (stat.mtimeMs < cutoff) {
      await fs.unlink(fullPath);
      console.log(`Pruned expired backup: ${entry.name}`);
    }
  }
}

async function runBackup() {
  const backupDir = path.resolve(process.cwd(), process.env.BACKUP_STORAGE_DIR || "./storage/backups");
  await fs.mkdir(backupDir, { recursive: true });
  const retentionDays = Number(process.env.BACKUP_RETENTION_DAYS || "14");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");

  const dbUrl = process.env.DATABASE_URL || "file:./dev.db";
  if (dbUrl.startsWith("file:")) {
    const relativePath = dbUrl.replace(/^file:/, "");
    const sourcePath = path.resolve(process.cwd(), "prisma", relativePath);
    const destPath = path.join(backupDir, `usapharma-db-${stamp}.db`);
    await fs.copyFile(sourcePath, destPath);
    console.log(`SQLite backup created: ${destPath}`);
  } else if (dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://")) {
    const destPath = path.join(backupDir, `usapharma-db-${stamp}.sql`);
    await execFileAsync("pg_dump", ["--no-owner", "--no-privileges", "-f", destPath, dbUrl]);
    console.log(`PostgreSQL backup created: ${destPath}`);
  } else {
    throw new Error("Unsupported DATABASE_URL scheme for automated backup.");
  }

  await pruneOldBackups(backupDir, retentionDays);
}

runBackup().catch((err) => {
  console.error("Backup failed:", err);
  process.exit(1);
});
