import { RestoreJobStatusType, RESTORE_JOB_STATUS } from "shared/constants/restoreJobStatus";

import { db } from "../../client";
import { and, eq, desc, gte, ilike, or, sql, inArray } from "drizzle-orm";

import { restoreJobs } from "../../schema/restore-job";
import { backupFiles } from "../../schema/backup-file";
import { backupJobs } from "../../schema/backup-job";
import { projects } from "../../schema/project";

import { logger } from "shared/config/logger";


export interface CreateRestoreJobParams {

    jobId: string;

    backupFileId: string;

    targetDatabaseUrl: string;
    
    jobStatus: RestoreJobStatusType;
}


export class RestoreRepository {

    static async saveRestoreJob(params: CreateRestoreJobParams) {

        try{

            logger.info({ jobId: params.jobId }, "Saving restore job to database");

            const result = await db.insert(restoreJobs).values({

                id: params.jobId,

                backupFileId: params.backupFileId,

                targetDatabaseUrl: params.targetDatabaseUrl,

                status: RESTORE_JOB_STATUS.PENDING as any,

                createdAt: new Date(),

            }).returning({

                id: restoreJobs.id,
                
                targetDatabaseUrl: restoreJobs.targetDatabaseUrl,
                
                status: restoreJobs.status,

            });

            logger.info({ jobId: params.jobId }, "Restore job saved");

            return result[0];

        } catch (error) {

            logger.error({ jobId: params.jobId, error }, "Failed to save restore job");

            throw error;

        }

    }

    static async updateJobStatus(jobId: string, initialJobStatus: RestoreJobStatusType, newJobStatus: RestoreJobStatusType) {

        try{

            logger.info({ jobId, initialJobStatus, newJobStatus }, "Updating restore job status");

            const result = await db.update(restoreJobs)

                .set({
                    status: newJobStatus as any,
                    ...(newJobStatus === RESTORE_JOB_STATUS.IN_PROGRESS ? { startedAt: new Date() } : {}),
                    ...(newJobStatus === RESTORE_JOB_STATUS.COMPLETED || newJobStatus === RESTORE_JOB_STATUS.FAILED ? { completedAt: new Date() } : {}),
                } as any)
                
                .where(
                
                    and(
                    
                        eq(restoreJobs.id, jobId),
                    
                        eq(restoreJobs.status, initialJobStatus as any)
                
                    )
                
                )
                
                .returning({
                
                    id: restoreJobs.id,
                
                    status: restoreJobs.status,
                
                });

            logger.info({ jobId }, "Restore job status updated");

            return result[0];

        } catch (error) {

            logger.error({ jobId, error }, "Failed to update restore job status");

            throw error;

        }

    } 

    static async getJobById(jobId: string) {
        try {
            logger.info({ jobId }, "Fetching restore job");
            const result = await db.select().from(restoreJobs).where(eq(restoreJobs.id, jobId));
            if (!result || result.length === 0) {
                return null;
            }
            return result[0];
        } catch (error) {
            logger.error({ jobId, error }, "Failed to fetch restore job");
            throw error;
        }
    }

    static async updateJobDetails(jobId: string, params: {
        status?: RestoreJobStatusType;
        startedAt?: Date;
        completedAt?: Date;
        errorMessage?: string;
    }) {
        try {
            logger.info({ jobId, params }, "Updating restore job details");
            const updatePayload: Record<string, unknown> = {};
            if (params.status) updatePayload.status = params.status;
            if (params.startedAt) updatePayload.startedAt = params.startedAt;
            if (params.completedAt) updatePayload.completedAt = params.completedAt;
            if (params.errorMessage !== undefined) updatePayload.errorMessage = params.errorMessage;

            const result = await db.update(restoreJobs)
                .set(updatePayload as any)
                .where(eq(restoreJobs.id, jobId))
                .returning();

            return result[0] || null;
        } catch (error) {
            logger.error({ jobId, error }, "Failed to update restore job details");
            throw error;
        }
    }

    static async listRestoreJobsByProjectId(projectId: string) {
        try {
            logger.info({ projectId }, "Listing restore and drill jobs for project");
            const rows = await db
                .select({
                    id: restoreJobs.id,
                    backupFileId: restoreJobs.backupFileId,
                    targetDatabaseUrl: restoreJobs.targetDatabaseUrl,
                    status: restoreJobs.status,
                    startedAt: restoreJobs.startedAt,
                    completedAt: restoreJobs.completedAt,
                    errorMessage: restoreJobs.errorMessage,
                    createdAt: restoreJobs.createdAt,
                    fileName: backupFiles.fileName,
                    fileSize: backupFiles.fileSize,
                    checksum: backupFiles.checksum,
                    backupJobId: backupFiles.backupJobId,
                })
                .from(restoreJobs)
                .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
                .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
                .where(eq(backupJobs.projectId, projectId))
                .orderBy(desc(restoreJobs.createdAt));

            return rows;
        } catch (error) {
            logger.error({ projectId, error }, "Failed to list restore jobs by project ID");
            return [];
        }
    }

    static async listRestoreJobsByProjectIdPage(
        projectId: string,
        options: { limit: number; offset: number; search?: string }
    ) {
        try {
            logger.info({ projectId, ...options }, "Listing a page of restore and drill jobs");

            const filters = [eq(backupJobs.projectId, projectId)];
            const search = options.search?.trim();
            if (search) {
                const escapedSearch = search.replace(/[\\%_]/g, "\\$&");
                const pattern = `%${escapedSearch}%`;
                filters.push(
                    or(
                        ilike(restoreJobs.targetDatabaseUrl, pattern),
                        sql`left(${restoreJobs.backupFileId}, 10) ilike ${pattern}`,
                        ilike(backupFiles.fileName, pattern)
                    )!
                );
            }

            return await db
                .select({
                    id: restoreJobs.id,
                    backupFileId: restoreJobs.backupFileId,
                    targetDatabaseUrl: restoreJobs.targetDatabaseUrl,
                    status: restoreJobs.status,
                    startedAt: restoreJobs.startedAt,
                    completedAt: restoreJobs.completedAt,
                    errorMessage: restoreJobs.errorMessage,
                    createdAt: restoreJobs.createdAt,
                    fileName: backupFiles.fileName,
                    fileSize: backupFiles.fileSize,
                    checksum: backupFiles.checksum,
                    backupJobId: backupFiles.backupJobId,
                })
                .from(restoreJobs)
                .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
                .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
                .where(and(...filters))
                .orderBy(desc(restoreJobs.createdAt), desc(restoreJobs.id))
                .limit(options.limit)
                .offset(options.offset);
        } catch (error) {
            logger.error({ projectId, ...options, error }, "Failed to list a page of restore jobs");
            throw error;
        }
    }

    static async getRestoreDrillStatsByProjectId(projectId: string) {
        try {
            logger.info({ projectId }, "Getting restore and drill summary for project");

            const [summary] = await db
                .select({
                    total: sql<number>`count(*)::int`.mapWith(Number),
                    passed: sql<number>`count(*) filter (where ${restoreJobs.status} = ${RESTORE_JOB_STATUS.COMPLETED})::int`.mapWith(Number),
                    averageDurationSec: sql<number>`coalesce(avg(case
                        when ${restoreJobs.startedAt} is not null and ${restoreJobs.completedAt} is not null
                        then greatest(1, round(extract(epoch from (${restoreJobs.completedAt} - ${restoreJobs.startedAt}))))
                        else 2
                    end), 0)`.mapWith(Number),
                })
                .from(restoreJobs)
                .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
                .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
                .where(eq(backupJobs.projectId, projectId));

            const [lastVerified] = await db
                .select({
                    completedAt: restoreJobs.completedAt,
                    createdAt: restoreJobs.createdAt,
                })
                .from(restoreJobs)
                .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
                .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
                .where(and(
                    eq(backupJobs.projectId, projectId),
                    eq(restoreJobs.status, RESTORE_JOB_STATUS.COMPLETED)
                ))
                .orderBy(desc(restoreJobs.createdAt))
                .limit(1);

            return { ...summary, lastVerified };
        } catch (error) {
            logger.error({ projectId, error }, "Failed to get restore and drill summary");
            throw error;
        }
    }

    static async countMonthlyDrillsForOrg(orgId: string, sinceDate: Date): Promise<number> {
        return this.countMonthlyDrillsForOrganizations([orgId], sinceDate);
    }

    static async countMonthlyDrillsForOrganizations(orgIds: string[], sinceDate: Date): Promise<number> {
        if (orgIds.length === 0) return 0;
        try {
            logger.info({ orgIds, sinceDate }, "Counting monthly drills for billing account");
            const result = await db
                .select({ count: sql<number>`count(*)::int` })
                .from(restoreJobs)
                .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
                .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
                .innerJoin(projects, eq(backupJobs.projectId, projects.id))
                .where(
                    and(
                        inArray(projects.orgId, orgIds),
                        eq(restoreJobs.targetDatabaseUrl, "headless:drill"),
                        gte(restoreJobs.createdAt, sinceDate)
                    )
                );

            return Number(result[0]?.count || 0);
        } catch (error) {
            logger.error({ orgIds, error }, "Failed to count monthly drills for billing account");
            throw error;
        }
    }

    static async countMonthlyDrillsForProject(projectId: string, sinceDate: Date): Promise<number> {
        try {
            logger.info({ projectId, sinceDate }, "Counting monthly drills for project");
            const result = await db
                .select({ count: sql<number>`count(*)::int` })
                .from(restoreJobs)
                .innerJoin(backupFiles, eq(restoreJobs.backupFileId, backupFiles.id))
                .innerJoin(backupJobs, eq(backupFiles.backupJobId, backupJobs.id))
                .where(
                    and(
                        eq(backupJobs.projectId, projectId),
                        eq(restoreJobs.targetDatabaseUrl, "headless:drill"),
                        gte(restoreJobs.createdAt, sinceDate)
                    )
                );

            return Number(result[0]?.count || 0);
        } catch (error) {
            logger.error({ projectId, error }, "Failed to count monthly drills for project");
            return 0;
        }
    }
}
