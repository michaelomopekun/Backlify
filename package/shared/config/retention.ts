export type BackupRetentionMode = "calendar_days" | "snapshot_count";

function readIntegerEnv(name: string, fallback: number, minimum: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }

  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${name} must be an integer greater than or equal to ${minimum}.`);
  }

  return value;
}

function readRetentionMode(): BackupRetentionMode {
  const value = process.env.BACKUP_RETENTION_MODE?.trim() || "calendar_days";
  if (value !== "calendar_days" && value !== "snapshot_count") {
    throw new Error("BACKUP_RETENTION_MODE must be either calendar_days or snapshot_count.");
  }
  return value;
}

export const RETENTION_CONFIG = {
  mode: readRetentionMode(),
  freePlanLimit: readIntegerEnv("BACKUP_RETENTION_FREE_LIMIT", 7, 1),
  proPlanLimit: readIntegerEnv("BACKUP_RETENTION_PRO_LIMIT", 30, 1),
  weeklyRollupWeeks: readIntegerEnv("BACKUP_RETENTION_WEEKLY_WEEKS", 12, 0),
  monthlyRollupMonths: readIntegerEnv("BACKUP_RETENTION_MONTHLY_MONTHS", 12, 0),
  objectDeletionDeadlineDays: readIntegerEnv("BACKUP_OBJECT_DELETION_DEADLINE_DAYS", 15, 1),
  deletedJobMetadataRetentionDays: readIntegerEnv("DELETED_JOB_METADATA_RETENTION_DAYS", 90, 1),
} as const;

export function getMaxRetentionLimit(isPro: boolean): number {
  return isPro ? RETENTION_CONFIG.proPlanLimit : RETENTION_CONFIG.freePlanLimit;
}

export function getRollupCutoff(date: Date, options: {
  unit: "weeks" | "months";
  amount: number;
}): Date {
  const cutoff = new Date(date);
  if (options.unit === "weeks") {
    cutoff.setDate(cutoff.getDate() - options.amount * 7);
  } else {
    const originalDay = cutoff.getDate();
    cutoff.setDate(1);
    cutoff.setMonth(cutoff.getMonth() - options.amount);
    const lastDay = new Date(cutoff.getFullYear(), cutoff.getMonth() + 1, 0).getDate();
    cutoff.setDate(Math.min(originalDay, lastDay));
  }
  return cutoff;
}
