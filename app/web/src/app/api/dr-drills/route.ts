import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  BackupFileRepository,
  BackupRepository,
  OrganizationRepository,
  RestoreRepository,
} from "db";
import { RESTORE_JOB_STATUS } from "shared/constants/restoreJobStatus";
import type { RestoreJobStatusType } from "shared/constants/restoreJobStatus";
import { emitJobTelemetry } from "shared/config/job-telemetry";
import { restoreQueue } from "@/lib/queues";
import { authorizeProject, requireAuth } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  projectId: z.string().min(1),
  backupId: z.string().min(1).optional(),
}).strict();

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request, "drDrills");
    if (!auth.authorized) return auth.response;

    const input = requestSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) {
      return NextResponse.json(
        { success: false, error: "A valid projectId is required." },
        { status: 400 },
      );
    }

    const projectAuth = await authorizeProject(
      input.data.projectId,
      "member",
      request,
      "drDrills",
    );
    if (!projectAuth.authorized) return projectAuth.response;

    const billing = await OrganizationRepository.getBillingContextForOrganization(
      projectAuth.project.orgId,
    );
    if (!billing?.isPro) {
      return NextResponse.json(
        { success: false, error: "DR drill API access requires a Pro plan." },
        { status: 403 },
      );
    }

    let backupFile: Awaited<
      ReturnType<typeof BackupFileRepository.getBackupFileById>
    > = null;
    if (input.data.backupId) {
      backupFile = await BackupFileRepository.getBackupFileById(input.data.backupId);
      if (!backupFile) {
        backupFile = await BackupFileRepository.getBackupFileByJobId(input.data.backupId);
      }
      if (!backupFile) {
        return NextResponse.json(
          { success: false, error: "The selected backup was not found." },
          { status: 404 },
        );
      }
    } else {
      const latestBackup = await BackupRepository.listBackups({
        projectId: input.data.projectId,
        statuses: ["completed"],
        limit: 1,
      });
      const fileId = latestBackup[0]?.fileId;
      if (fileId) backupFile = await BackupFileRepository.getBackupFileById(fileId);
    }

    if (!backupFile) {
      return NextResponse.json(
        { success: false, error: "No completed backup snapshots found for this project." },
        { status: 404 },
      );
    }

    const backupJob = backupFile.backupJobId
      ? await BackupRepository.getJobById(backupFile.backupJobId)
      : null;
    if (!backupJob || backupJob.projectId !== input.data.projectId) {
      return NextResponse.json(
        { success: false, error: "The selected backup does not belong to this project." },
        { status: 403 },
      );
    }

    const jobId = `backlify-drill-${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    await RestoreRepository.saveRestoreJob({
      jobId,
      backupFileId: backupFile.id,
      targetDatabaseUrl: "headless:drill",
      jobStatus: RESTORE_JOB_STATUS.PENDING as RestoreJobStatusType,
    });

    await restoreQueue.add(
      "restore",
      {
        jobId,
        backupFileId: backupFile.id,
        targetDatabaseUrl: "headless:drill",
        isDrill: true,
        jobStatus: RESTORE_JOB_STATUS.PENDING as RestoreJobStatusType,
        timestamp: Date.now(),
      },
      { jobId },
    );

    await RestoreRepository.updateJobStatus(
      jobId,
      RESTORE_JOB_STATUS.PENDING as RestoreJobStatusType,
      RESTORE_JOB_STATUS.QUEUED as RestoreJobStatusType,
    );
    await emitJobTelemetry({
      jobId,
      level: "info",
      phase: "INIT",
      message: `Enqueued DR drill for snapshot ${backupFile.fileName || backupFile.id.slice(0, 12)}.`,
      progress: 5,
    });

    return NextResponse.json(
      {
        success: true,
        drillId: jobId,
        jobId,
        backupFileId: backupFile.id,
        status: RESTORE_JOB_STATUS.QUEUED,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to initiate API DR drill:", error);
    return NextResponse.json(
      { success: false, error: "Could not initiate the DR drill." },
      { status: 500 },
    );
  }
}
