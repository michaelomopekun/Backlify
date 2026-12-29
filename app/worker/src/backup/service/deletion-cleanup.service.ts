import { promises as fs } from "fs";
import { DeletionRepository } from "db";
import { decryptDatabaseUrl } from "shared/config/encryption";
import { StorageService, type CustomVaultConfig } from "shared/config/storage";
import { logger } from "shared/config/logger";

const TASK_BATCH_SIZE = 25;
const TASK_LEASE_MS = 5 * 60 * 1000;
const MAX_RETRY_DELAY_MS = 24 * 60 * 60 * 1000;

function getRetryDelayMs(attemptCount: number): number {
  return Math.min(60_000 * 2 ** Math.min(attemptCount - 1, 10), MAX_RETRY_DELAY_MS);
}

function getErrorCode(error: unknown): string {
  if (error && typeof error === "object" && "name" in error && typeof error.name === "string") {
    return error.name;
  }
  return "StorageDeletionError";
}

function readCustomStorageConfig(encryptedConfig: string): CustomVaultConfig {
  const parsed: unknown = JSON.parse(decryptDatabaseUrl(encryptedConfig));
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Stored customer storage configuration is invalid.");
  }

  const config = parsed as Record<string, unknown>;
  if (
    typeof config.bucket !== "string" ||
    typeof config.accessKeyId !== "string" ||
    typeof config.secretAccessKey !== "string"
  ) {
    throw new Error("Stored customer storage configuration is incomplete.");
  }

  return {
    provider: typeof config.provider === "string" ? config.provider : "s3",
    endpoint: typeof config.endpoint === "string" ? config.endpoint : null,
    region: typeof config.region === "string" ? config.region : null,
    bucket: config.bucket,
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
  };
}

export class DeletionCleanupService {
  async processDueWork(): Promise<void> {
    const now = new Date();
    const tasks = await DeletionRepository.getDueObjectDeletionTasks(now, TASK_BATCH_SIZE);

    for (const task of tasks) {
      const claimed = await DeletionRepository.claimObjectDeletionTask(
        task.id,
        now,
        new Date(now.getTime() + TASK_LEASE_MS),
      );
      if (!claimed) continue;

      try {
        if (claimed.storageProvider === "local") {
          try {
            await fs.unlink(claimed.filePath);
          } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
          }
        } else {
          const customConfig = claimed.storageConfigEncrypted
            ? readCustomStorageConfig(claimed.storageConfigEncrypted)
            : null;
          const storage = new StorageService(customConfig);
          await storage.deleteFile(claimed.filePath);
        }

        await DeletionRepository.completeObjectDeletionTask(claimed.id);
        logger.info(
          { taskId: claimed.id, storageProvider: claimed.storageProvider },
          "Deleted backup object queued for account or project cleanup",
        );
      } catch (error) {
        const failedAt = new Date();
        const pastDeadline = failedAt >= claimed.deadlineAt;
        const shouldAlert = pastDeadline && !claimed.alertedAt;
        await DeletionRepository.failObjectDeletionTask({
          id: claimed.id,
          nextAttemptAt: new Date(failedAt.getTime() + getRetryDelayMs(claimed.attemptCount)),
          errorCode: getErrorCode(error),
          alertNow: shouldAlert,
          now: failedAt,
        });

        logger[shouldAlert ? "error" : "warn"](
          {
            taskId: claimed.id,
            storageProvider: claimed.storageProvider,
            attemptCount: claimed.attemptCount,
            deadlineAt: claimed.deadlineAt,
            error,
          },
          shouldAlert
            ? "Backup object deletion exceeded its configured deadline; retries will continue"
            : "Backup object deletion failed; a retry has been scheduled",
        );
      }
    }

    const purgedMetadataCount = await DeletionRepository.purgeExpiredJobMetadata(now);
    if (purgedMetadataCount > 0) {
      logger.info({ count: purgedMetadataCount }, "Purged expired deleted-job metadata");
    }
  }
}
