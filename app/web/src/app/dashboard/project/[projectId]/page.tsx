import { ProjectRepository, ScheduleRepository, BackupRepository, RestoreRepository } from "db";
import { RETENTION_CONFIG } from "shared";
import { ProjectOverviewHeader } from "@/components/projects/overview/project-overview-client";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ projectId: string }>;
}

export default async function ProjectOverviewPage({ params }: Props) {
  const { projectId } = await params;

  let project: { id: string; name: string; databaseUrl: string; orgId?: string | null; retentionValue?: number | null } | null = null;
  let schedules: any[] = [];
  let backupJobs: any[] = [];
  let restoreJobs: any[] = [];
  let backupStats: any = null;

  try {
    project = await ProjectRepository.getProjectById(projectId);
    if (project) {
      [schedules, backupJobs, restoreJobs, backupStats] = await Promise.all([
        ScheduleRepository.getSchedulesByProjectId(projectId),
        BackupRepository.listBackups({ projectId, limit: 100 }),
        RestoreRepository.listRestoreJobsByProjectId(projectId),
        BackupRepository.getProjectBackupStats(projectId),
      ]);
    }
  } catch (err) {
    console.error("Failed to load project overview data:", err);
    throw err;
  }

  if (!project) {
    redirect("/dashboard/org");
  }

  const orgId = project.orgId || "default-org";

  return (
    <div className="w-full">
      <ProjectOverviewHeader
        project={project}
        schedules={schedules}
        backupJobs={backupJobs}
        restoreJobs={restoreJobs}
        backupStats={backupStats}
        orgId={orgId}
        projectId={projectId}
        retentionMode={RETENTION_CONFIG.mode}
      />
    </div>
  );
}

