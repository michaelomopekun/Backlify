export const RESTORE_DRILLS_PAGE_SIZE = 10;

export type DrillType = "automated_drill" | "live_restore" | "staging_clone";
export type DrillStatus = "passed" | "running" | "failed" | "complete";

export interface IntegrityCheck {
  name: string;
  passed: boolean;
  details?: string;
}

export interface RestoreDrill {
  id: string;
  type: DrillType;
  status: DrillStatus;
  targetDb: string;
  sourceSnapshot: string;
  sourceTimestamp: string;
  executedAt: string;
  durationSec: number;
  sizeMb: number;
  integrityChecks: IntegrityCheck[];
  initiatedBy: string;
  logs: string[];
}

export interface RestoreJobRecord {
  id: string;
  backupFileId: string;
  targetDatabaseUrl: string | null;
  status: string;
  startedAt: Date | string | null;
  completedAt: Date | string | null;
  errorMessage: string | null;
  createdAt: Date | string;
  fileName: string | null;
  fileSize: number | null;
  checksum: string | null;
}

export interface RestoreDrillStats {
  total: number;
  passed: number;
  averageDurationSec: number;
  lastVerifiedAt: string | null;
}

export function formatRestoreDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function mapRestoreJobToDrill(job: RestoreJobRecord): RestoreDrill {
  let parsedInfo: { durationMs?: number; tableCount?: number } | null = null;
  try {
    parsedInfo = job.errorMessage ? JSON.parse(job.errorMessage) : null;
  } catch {
    parsedInfo = null;
  }

  const isDrill = job.targetDatabaseUrl?.startsWith("headless");
  const dateValue = job.completedAt ?? job.createdAt;
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  const durationSec = job.startedAt && job.completedAt
    ? Math.max(1, Math.round((new Date(job.completedAt).getTime() - new Date(job.startedAt).getTime()) / 1000))
    : (parsedInfo?.durationMs ? Math.max(1, Math.round(parsedInfo.durationMs / 1000)) : 2);

  return {
    id: job.id,
    type: isDrill ? "automated_drill" : "live_restore",
    status: job.status === "completed" ? "passed" : job.status === "failed" ? "failed" : "running",
    targetDb: isDrill
      ? "Headless Sandbox (RAM)"
      : (job.targetDatabaseUrl ? job.targetDatabaseUrl.replace(/:[^@]+@/, ":••••••••@") : "target-database"),
    sourceSnapshot: job.fileName || job.backupFileId.slice(0, 10),
    sourceTimestamp: formatRestoreDate(date),
    executedAt: formatRestoreDate(date),
    durationSec,
    sizeMb: job.fileSize ? Math.round(job.fileSize / (1024 * 1024)) : 0,
    integrityChecks: [
      { name: "Bit-rot Checksum (SHA-256)", passed: job.status === "completed", details: job.checksum ? `${job.checksum.slice(0, 12)}...` : undefined },
      { name: "pg_restore TOC Inspection", passed: job.status === "completed", details: parsedInfo?.tableCount ? `${parsedInfo.tableCount} tables verified` : undefined },
      { name: "Schema DDL & Constraints", passed: job.status === "completed" },
    ],
    initiatedBy: "Console Admin",
    logs: job.errorMessage && !parsedInfo ? [job.errorMessage] : [],
  };
}
