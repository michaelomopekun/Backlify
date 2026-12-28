import { randomUUID } from "crypto";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "../../client";
import { apiKeys } from "../../schema/api-key";
import { backupFiles } from "../../schema/backup-file";
import { backupJobs } from "../../schema/backup-job";
import { backupObjectDeletionTasks } from "../../schema/backup-object-deletion-task";
import { deletedJobMetadata } from "../../schema/deleted-job-metadata";
import { organizationMembers, organizations } from "../../schema/organization";
import { projects } from "../../schema/project";
import { restoreJobs } from "../../schema/restore-job";
import { users } from "../../schema/user";
import { encryptDatabaseUrl, decryptDatabaseUrl } from "shared/config/encryption";
import { RETENTION_CONFIG } from "shared/config/retention";
import { logger } from "shared/config/logger";

type Executor = Pick<typeof db, "select" | "insert" | "delete" | "update">;
type ProjectRow = typeof projects.$inferSelect;

const DAY_MS = 24 * 60 * 60 * 1000;

function metadataExpiry(now: Date): Date {
  return new Date(now.getTime() + RETENTION_CONFIG.deletedJobMetadataRetentionDays * DAY_MS);
}

function encryptedCustomStorageConfig(project: ProjectRow): string | null {
  if (!project.useCustomVault) return null;
  if (!project.vaultBucket || !project.vaultAccessKeyId || !project.vaultSecretKey) {
    throw new Error(`Project ${project.id} has incomplete customer storage credentials; deletion was not started.`);
  }

  return encryptDatabaseUrl(JSON.stringify({
    provider: project.vaultProvider || "s3",
    endpoint: project.vaultEndpoint,
    region: project.vaultRegion,
    bucket: project.vaultBucket,
    accessKeyId: project.vaultAccessKeyId,
    secretAccessKey: decryptDatabaseUrl(project.vaultSecretKey),
  }));
}

async function archiveProjectData(
  executor: Executor,
  project: ProjectRow,
  now: Date,
  backupJobId?: string,
): Promise<void> {
  const backups = await executor
    .select({
      status: backupJobs.status,
      triggerType: backupJobs.triggerType,
      createdAt: backupJobs.createdAt,
      completedAt: backupJobs.completedAt,
      fileSize: backupFiles.fileSize,
      storageProvider: backupFiles.storageProvider,
      filePath: backupFiles.filePath,
    })
    .from(backupJobs)
    .leftJoin(backupFiles, eq(backupFiles.backupJobId, backupJobs.id))
    .where(backupJobId
      ? and(eq(backupJobs.projectId, project.id), eq(backupJobs.id, backupJobId))
      : eq(backupJobs.projectId, project.id));

  const restores = await executor
    .select({
      status: restoreJobs.status,
      createdAt: restoreJobs.createdAt,
      completedAt: restoreJobs.completedAt,
    })
    .from(restoreJobs)
    .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
    .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
    .where(backupJobId
      ? and(eq(backupJobs.projectId, project.id), eq(backupJobs.id, backupJobId))
      : eq(backupJobs.projectId, project.id));

  const expiresAt = metadataExpiry(now);
  const metadataRows = [
    ...backups.map((backup) => ({
      id: randomUUID(),
      jobType: "backup",
      status: backup.status,
      triggerType: backup.triggerType,
      createdAt: backup.createdAt,
      completedAt: backup.completedAt,
      fileSize: backup.fileSize,
      deletedAt: now,
      expiresAt,
    })),
    ...restores.map((restore) => ({
      id: randomUUID(),
      jobType: "restore",
      status: restore.status,
      triggerType: null,
      createdAt: restore.createdAt,
      completedAt: restore.completedAt,
      fileSize: null,
      deletedAt: now,
      expiresAt,
    })),
  ];

  if (metadataRows.length > 0) {
    await executor.insert(deletedJobMetadata).values(metadataRows);
  }

  const storageConfigEncrypted = encryptedCustomStorageConfig(project);
  const deadlineAt = new Date(now.getTime() + RETENTION_CONFIG.objectDeletionDeadlineDays * DAY_MS);
  const deletionTasks = backups
    .filter((backup) => backup.storageProvider && backup.filePath)
    .map((backup) => ({
      id: randomUUID(),
      storageProvider: backup.storageProvider!,
      filePath: backup.filePath!,
      storageConfigEncrypted,
      deadlineAt,
      nextAttemptAt: now,
      createdAt: now,
    }));

  if (deletionTasks.length > 0) {
    await executor.insert(backupObjectDeletionTasks).values(deletionTasks);
  }
}

async function getOtherMemberOrganizationNames(
  executor: Executor,
  ownedOrganizations: Array<typeof organizations.$inferSelect>,
  userId: string,
  email: string,
): Promise<string[]> {
  const names: string[] = [];
  for (const organization of ownedOrganizations) {
    const members = await executor
      .select({
        userId: organizationMembers.userId,
        email: organizationMembers.email,
      })
      .from(organizationMembers)
      .where(eq(organizationMembers.orgId, organization.id));
    if (members.some((member) =>
      member.userId !== userId && member.email.trim().toLowerCase() !== email
    )) {
      names.push(organization.name);
    }
  }
  return names;
}

export class DeletionRepository {
  static async enqueueObjectDeletion(params: {
    storageProvider: string;
    filePath: string;
    storageConfigEncrypted?: string | null;
  }): Promise<void> {
    const now = new Date();
    await db.insert(backupObjectDeletionTasks).values({
      id: randomUUID(),
      storageProvider: params.storageProvider,
      filePath: params.filePath,
      storageConfigEncrypted: params.storageConfigEncrypted ?? null,
      deadlineAt: new Date(now.getTime() + RETENTION_CONFIG.objectDeletionDeadlineDays * DAY_MS),
      nextAttemptAt: now,
      createdAt: now,
    });
  }

  static async getDueObjectDeletionTasks(now: Date, limit: number) {
    return db
      .select()
      .from(backupObjectDeletionTasks)
      .where(and(
        lte(backupObjectDeletionTasks.nextAttemptAt, now),
        or(
          isNull(backupObjectDeletionTasks.leaseExpiresAt),
          lte(backupObjectDeletionTasks.leaseExpiresAt, now),
        ),
      ))
      .limit(limit);
  }

  static async claimObjectDeletionTask(id: string, now: Date, leaseExpiresAt: Date) {
    const [claimed] = await db
      .update(backupObjectDeletionTasks)
      .set({
        leaseExpiresAt,
        lastAttemptAt: now,
        attemptCount: sql`${backupObjectDeletionTasks.attemptCount} + 1`,
      })
      .where(and(
        eq(backupObjectDeletionTasks.id, id),
        lte(backupObjectDeletionTasks.nextAttemptAt, now),
        or(
          isNull(backupObjectDeletionTasks.leaseExpiresAt),
          lte(backupObjectDeletionTasks.leaseExpiresAt, now),
        ),
      ))
      .returning();
    return claimed ?? null;
  }

  static async completeObjectDeletionTask(id: string): Promise<void> {
    await db.delete(backupObjectDeletionTasks).where(eq(backupObjectDeletionTasks.id, id));
  }

  static async failObjectDeletionTask(params: {
    id: string;
    nextAttemptAt: Date;
    errorCode: string;
    alertNow: boolean;
    now: Date;
  }): Promise<void> {
    await db
      .update(backupObjectDeletionTasks)
      .set({
        leaseExpiresAt: null,
        nextAttemptAt: params.nextAttemptAt,
        lastErrorCode: params.errorCode.slice(0, 100),
        ...(params.alertNow ? { alertedAt: params.now } : {}),
      })
      .where(eq(backupObjectDeletionTasks.id, params.id));
  }

  static async purgeExpiredJobMetadata(now: Date): Promise<number> {
    const removed = await db
      .delete(deletedJobMetadata)
      .where(lte(deletedJobMetadata.expiresAt, now))
      .returning({ id: deletedJobMetadata.id });
    return removed.length;
  }

  static async getAccountDeletionBlockers(userId: string): Promise<string[]> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) return [];
    const ownedOrganizations = await db
      .select()
      .from(organizations)
      .where(eq(organizations.userId, userId));
    return getOtherMemberOrganizationNames(db, ownedOrganizations, userId, user.email.toLowerCase());
  }

  static async getAccountSubscriptions(userId: string) {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) return [];

    const ownedOrganizations = await db
      .select()
      .from(organizations)
      .where(eq(organizations.userId, userId));
    const subscriptions = [
      ...(user ? [user] : []),
      ...ownedOrganizations,
    ]
      .filter((record) =>
        record.subscriptionId &&
        record.billingProvider &&
        record.subscriptionStatus !== "canceled"
      )
      .map((record) => ({
        provider: record.billingProvider!,
        subscriptionId: record.subscriptionId!,
      }));

    return [...new Map(
      subscriptions.map((subscription) => [
        `${subscription.provider}:${subscription.subscriptionId}`,
        subscription,
      ])
    ).values()];
  }

  static async deleteProject(projectId: string) {
    return db.transaction(async (tx) => {
      const [project] = await tx.select().from(projects).where(eq(projects.id, projectId)).limit(1);
      if (!project) return null;
      await archiveProjectData(tx, project, new Date());
      const [deleted] = await tx.delete(projects).where(eq(projects.id, projectId)).returning();
      return deleted ?? null;
    });
  }

  static async deleteBackupJob(backupJobId: string) {
    return db.transaction(async (tx) => {
      const [job] = await tx
        .select()
        .from(backupJobs)
        .where(eq(backupJobs.id, backupJobId))
        .limit(1);
      if (!job) return null;

      const [project] = await tx
        .select()
        .from(projects)
        .where(eq(projects.id, job.projectId))
        .limit(1);
      if (!project) return null;

      await archiveProjectData(tx, project, new Date(), backupJobId);
      const [deleted] = await tx
        .delete(backupJobs)
        .where(eq(backupJobs.id, backupJobId))
        .returning();
      return deleted ?? null;
    });
  }

  static async deleteOrganization(organizationId: string) {
    return db.transaction(async (tx) => {
      const [organization] = await tx
        .select()
        .from(organizations)
        .where(eq(organizations.id, organizationId))
        .limit(1);
      if (!organization) return null;

      const organizationProjects = await tx
        .select()
        .from(projects)
        .where(eq(projects.orgId, organizationId));
      const now = new Date();
      for (const project of organizationProjects) {
        await archiveProjectData(tx, project, now);
      }

      await tx.delete(organizationMembers).where(eq(organizationMembers.orgId, organizationId));
      const [deleted] = await tx
        .delete(organizations)
        .where(eq(organizations.id, organizationId))
        .returning();
      return deleted ?? null;
    });
  }

  static async deleteAccount(userId: string): Promise<
    | { deleted: true }
    | { deleted: false; reason: "not_found" | "shared_organizations"; organizations?: string[] }
  > {
    return db.transaction(async (tx) => {
      const [user] = await tx.select().from(users).where(eq(users.id, userId)).limit(1);
      if (!user) return { deleted: false, reason: "not_found" };

      const ownedOrganizations = await tx
        .select()
        .from(organizations)
        .where(eq(organizations.userId, userId));
      const blockers = await getOtherMemberOrganizationNames(
        tx,
        ownedOrganizations,
        userId,
        user.email.toLowerCase(),
      );
      if (blockers.length > 0) {
        return { deleted: false, reason: "shared_organizations", organizations: blockers };
      }

      const now = new Date();
      for (const organization of ownedOrganizations) {
        const organizationProjects = await tx
          .select()
          .from(projects)
          .where(eq(projects.orgId, organization.id));
        for (const project of organizationProjects) {
          await archiveProjectData(tx, project, now);
        }
        await tx.delete(organizationMembers).where(eq(organizationMembers.orgId, organization.id));
      }

      if (ownedOrganizations.length > 0) {
        await tx.delete(organizations).where(eq(organizations.userId, userId));
      }
      await tx.delete(organizationMembers).where(or(
        eq(organizationMembers.userId, userId),
        sql`lower(${organizationMembers.email}) = ${user.email.toLowerCase()}`,
      ));
      await tx.delete(apiKeys).where(eq(apiKeys.userId, userId));
      await tx.delete(users).where(eq(users.id, userId));

      logger.info({ userId, organizationCount: ownedOrganizations.length }, "Deleted account and queued backup cleanup");
      return { deleted: true };
    });
  }
}
