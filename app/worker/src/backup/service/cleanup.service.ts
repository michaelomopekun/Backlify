import { ProjectRepository, BackupRepository, BackupFileRepository } from "db";
import { OrganizationRepository } from "db";
import { StorageService } from "shared/config/storage";
import { logger } from "shared/config/logger";
import { RETENTION_CONFIG, getRollupCutoff } from "shared/config/retention";
import { getOrganizationMaxRetentionLimit } from "shared/config/billing";

export class CleanupService {
    /**
     * Computes an ISO week key (YYYY-Www) for a given date.
     */
    private getWeekKey(date: Date): string {
        const d = new Date(date.getTime());
        d.setHours(0, 0, 0, 0);
        const day = d.getDay() || 7;
        d.setDate(d.getDate() + 4 - day);
        const yearStart = new Date(d.getFullYear(), 0, 1);
        const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
        return `${d.getFullYear()}-W${String(weekNo).padStart(2, "0")}`;
    }

    /**
     * Computes a calendar month key (YYYY-MM) for a given date.
     */
    private getMonthKey(date: Date): string {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    }

    /**
     * Enforces the project's tiered retention policy (GFS: Grandfather-Father-Son):
     * The primary retention value is interpreted as days or snapshot count according
     * to BACKUP_RETENTION_MODE. Pro accounts may additionally keep weekly/monthly rollups.
     * 
     * Older snapshots that do not qualify for any tier have their cloud storage files pruned,
     * while preserving the PostgreSQL database records for audit history and telemetry.
     */
    public async enforceRetentionPolicy(projectId: string): Promise<void> {
        try {
            const project = await ProjectRepository.getProjectById(projectId);
            if (!project) {
                logger.warn({ projectId }, "Project not found for cleanup");
                return;
            }

            const billing = project.orgId
                ? await OrganizationRepository.getBillingContextForOrganization(project.orgId)
                : null;
            const isPro = billing?.isPro ?? false;
            const retentionLimit = getOrganizationMaxRetentionLimit({
                plan: isPro ? "pro" : "free",
            });
            const retentionValue = Math.min(
                project.retentionValue ?? retentionLimit,
                retentionLimit,
            );
            const keepWeekly = isPro && (project.keepWeekly ?? true) && RETENTION_CONFIG.weeklyRollupWeeks > 0;
            const keepMonthly = isPro && (project.keepMonthly ?? true) && RETENTION_CONFIG.monthlyRollupMonths > 0;
            const activeBackups = await BackupRepository.getActiveRetainedBackupsForProject(projectId);
            const now = new Date();
            const protectedIds = new Set<string>();

            if (RETENTION_CONFIG.mode === "snapshot_count") {
                for (const backup of activeBackups.slice(0, retentionValue)) {
                    protectedIds.add(backup.id);
                }
            } else {
                const primaryCutoff = new Date(now.getTime() - retentionValue * 24 * 60 * 60 * 1000);
                for (const backup of activeBackups) {
                    if (new Date(backup.createdAt) >= primaryCutoff) {
                        protectedIds.add(backup.id);
                    }
                }
            }

            if (keepWeekly) {
                const weeklyMap = new Map<string, typeof activeBackups[0]>();
                for (const b of activeBackups) {
                    const d = new Date(b.createdAt);
                    if (d >= getRollupCutoff(now, {
                        unit: "weeks",
                        amount: RETENTION_CONFIG.weeklyRollupWeeks,
                    })) {
                        const weekKey = this.getWeekKey(d);
                        if (!weeklyMap.has(weekKey)) {
                            weeklyMap.set(weekKey, b);
                        }
                    }
                }
                for (const b of weeklyMap.values()) {
                    protectedIds.add(b.id);
                }
            }

            if (keepMonthly) {
                const monthlyMap = new Map<string, typeof activeBackups[0]>();
                for (const b of activeBackups) {
                    const d = new Date(b.createdAt);
                    if (d >= getRollupCutoff(now, {
                        unit: "months",
                        amount: RETENTION_CONFIG.monthlyRollupMonths,
                    })) {
                        const monthKey = this.getMonthKey(d);
                        if (!monthlyMap.has(monthKey)) {
                            monthlyMap.set(monthKey, b);
                        }
                    }
                }
                for (const b of monthlyMap.values()) {
                    protectedIds.add(b.id);
                }
            }

            // Any active backup outside the protected pool is pruned
            const backupsToPrune = activeBackups.filter((backup) => !protectedIds.has(backup.id));

            if (backupsToPrune.length === 0) {
                logger.info(
                    { projectId, totalActive: activeBackups.length, protectedCount: protectedIds.size },
                    "All active backups protected by tiered retention policy (FIFO + Weekly + Monthly)"
                );
                return;
            }

            logger.info(
                { projectId, countToPrune: backupsToPrune.length, protectedCount: protectedIds.size },
                "Found old backups to prune from storage after applying tiered retention"
            );

            for (const backupJob of backupsToPrune) {
                await this.pruneBackup(backupJob.id, project);
            }

            logger.info({ projectId }, "Tiered retention policy enforcement completed");
        } catch (error) {
            logger.error({ projectId, error }, "Failed to enforce retention policy");
        }
    }

    private async pruneBackup(
        jobId: string,
        project: NonNullable<Awaited<ReturnType<typeof ProjectRepository.getProjectById>>>,
    ): Promise<void> {
        try {
            logger.info({ jobId }, "Pruning old backup storage file");

            const backupFile = await BackupFileRepository.getBackupFileByJobId(jobId);

            if (backupFile) {
                if (backupFile.storageProvider !== "local") {
                    try {
                        const customConfig = project.useCustomVault
                            ? {
                                provider: project.vaultProvider,
                                endpoint: project.vaultEndpoint,
                                region: project.vaultRegion,
                                bucket: project.vaultBucket,
                                accessKeyId: project.vaultAccessKeyId,
                                secretAccessKey: project.vaultSecretKey,
                            }
                            : null;
                        const storageService = new StorageService(customConfig);
                        await storageService.deleteFile(backupFile.filePath);
                        logger.info({ jobId, cloudKey: backupFile.filePath }, "Deleted backup file from cloud storage");
                    } catch (storageErr) {
                        logger.error({ jobId, error: storageErr }, "Failed to delete backup file from cloud storage");
                        throw storageErr;
                    }
                } else {
                    const { promises: fs } = await import("fs");
                    try {
                        await fs.unlink(backupFile.filePath);
                    } catch (error) {
                        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
                    }
                }

                // Mark the file as purged in the database while preserving fileSize and metadata
                await BackupFileRepository.markAsPurgedByJobId(jobId);
                logger.info({ jobId }, "Marked backup file DB record as purged");
            }

            // NOTE: We intentionally preserve the backup_jobs row so historical telemetry,
            // success rates, and audit logs remain accurate.
        } catch (error) {
            logger.error({ jobId, error }, "Failed to prune backup during cleanup");
        }
    }
 
}
 
