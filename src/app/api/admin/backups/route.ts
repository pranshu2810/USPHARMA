import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getRequestClientMeta, requireApiAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

function getBackupDir(): string {
  return path.resolve(process.cwd(), process.env.BACKUP_STORAGE_DIR || "./storage/backups");
}

function getSqlitePath(): string | null {
  const dbUrl = process.env.DATABASE_URL || "file:./dev.db";
  if (!dbUrl.startsWith("file:")) return null;
  const rel = dbUrl.replace(/^file:/, "");
  return path.resolve(process.cwd(), "prisma", rel);
}

export async function GET(request: Request) {
  const guard = await requireApiAuth(["backups:manage"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const downloadFile = searchParams.get("file");
  const backupDir = getBackupDir();

  if (downloadFile) {
    if (!/^usapharma-db-[a-zA-Z0-9_-]+\.db$/.test(downloadFile)) {
      return NextResponse.json({ error: "Invalid backup filename" }, { status: 400 });
    }
    try {
      const target = path.join(backupDir, downloadFile);
      const data = await fs.readFile(target);
      return new NextResponse(data, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename="${downloadFile}"`,
        },
      });
    } catch {
      return NextResponse.json({ error: "Backup file not found" }, { status: 404 });
    }
  }

  await fs.mkdir(backupDir, { recursive: true });
  const entries = await fs.readdir(backupDir, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((e) => e.isFile() && e.name.endsWith(".db"))
      .map(async (e) => {
        const stat = await fs.stat(path.join(backupDir, e.name));
        return {
          name: e.name,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
        };
      })
  );

  files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({
    engine: getSqlitePath() ? "sqlite" : "postgresql",
    backups: files,
  });
}

export async function POST(request: Request) {
  const guard = await requireApiAuth(["backups:manage"], request);
  if (!guard.ok) return guard.response;

  const sqlitePath = getSqlitePath();
  if (!sqlitePath) {
    return NextResponse.json(
      {
        error: "External PostgreSQL configured: schedule pg_dump on host or use scripts/backup-db.ts.",
      },
      { status: 400 }
    );
  }

  try {
    const backupDir = getBackupDir();
    await fs.mkdir(backupDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `usapharma-db-${stamp}.db`;
    const dest = path.join(backupDir, filename);
    await fs.copyFile(sqlitePath, dest);
    const stat = await fs.stat(dest);

    const meta = await getRequestClientMeta();
    await logAudit({
      actorId: guard.auth.user.id,
      entityType: "DatabaseBackup",
      entityId: filename,
      action: "BACKUP_CREATED",
      summary: `Created database backup ${filename} (${stat.size} bytes)`,
      ipAddress: meta.ipAddress,
    });

    return NextResponse.json(
      { backup: { name: filename, sizeBytes: stat.size, createdAt: stat.mtime.toISOString() } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Backup creation error:", error);
    return NextResponse.json({ error: "Unable to create database backup." }, { status: 500 });
  }
}
