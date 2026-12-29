import { RestoresPageClient } from "@/components/projects/restores/restores-page-client";
import { ProjectRepository, BackupRepository, RestoreRepository, OrganizationRepository } from "db";
import { redirect } from "next/navigation";
import { formatBytes } from "@/lib/format";
import {
  formatRestoreDate,
  mapRestoreJobToDrill,
  RESTORE_DRILLS_PAGE_SIZE,
  type RestoreDrillStats,
} from "@/lib/restore-drills";

export const metadata = {
  title: "Restores | Backlify",
  description: "Point-in-time database restores and disaster recovery drills.",
};

export default async function RestoresPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  let project: { id: string; orgId?: string | null } | null = null;
  let rawBackups: any[] = [];
  let rawRestores: Awaited<ReturnType<typeof RestoreRepository.listRestoreJobsByProjectIdPage>> = [];
  let hasMoreRestores = false;
  let restoreDrillStats: RestoreDrillStats = {
    total: 0,
    passed: 0,
    averageDurationSec: 0,
    lastVerifiedAt: null,
  };
  let isPro = false;
  let monthlyDrillsUsed = 0;

  try {
    const [fetchedProject, fetchedBackups, fetchedRestores, fetchedRestoreStats] = await Promise.all([
      ProjectRepository.getProjectById(projectId),
      BackupRepository.listBackups({ projectId }),
      RestoreRepository.listRestoreJobsByProjectIdPage(projectId, {
        limit: RESTORE_DRILLS_PAGE_SIZE + 1,
        offset: 0,
      }),
      RestoreRepository.getRestoreDrillStatsByProjectId(projectId),
    ]);
    project = fetchedProject;
    rawBackups = fetchedBackups;
    hasMoreRestores = fetchedRestores.length > RESTORE_DRILLS_PAGE_SIZE;
    rawRestores = fetchedRestores.slice(0, RESTORE_DRILLS_PAGE_SIZE);
    restoreDrillStats = {
      total: fetchedRestoreStats.total,
      passed: fetchedRestoreStats.passed,
      averageDurationSec: fetchedRestoreStats.averageDurationSec,
      lastVerifiedAt: fetchedRestoreStats.lastVerified
        ? formatRestoreDate(fetchedRestoreStats.lastVerified.completedAt ?? fetchedRestoreStats.lastVerified.createdAt)
        : null,
    };

    if (project?.orgId) {
      const billingContext = await OrganizationRepository.getBillingContextForOrganization(project.orgId);
      isPro = billingContext?.isPro ?? false;

      const startOfMonth = new Date();
      startOfMonth.setUTCDate(1);
      startOfMonth.setUTCHours(0, 0, 0, 0);

      monthlyDrillsUsed = await RestoreRepository.countMonthlyDrillsForOrganizations(
        billingContext?.organizationIds ?? [project.orgId],
        startOfMonth
      );
    }
  } catch (error) {
    console.error("Failed to load project restores:", error);
    throw error;
  }

  if (!project) {
    redirect("/dashboard/org");
  }

  const orgId = project.orgId ?? "default-org";

  const recoveryPoints = rawBackups
    .filter((b) => b.status === "completed" && !b.purgedAt)
    .map((b) => {
      const d = b.completedAt ? new Date(b.completedAt) : new Date(b.createdAt);
      return {
        id: b.fileId || b.id,
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        date: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        time: d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC",
        size: formatBytes(b.fileSize),
        snapshotId: b.fileName || b.id.slice(0, 10),
        timestampMs: d.getTime(),
      };
    })
    .sort((a, b) => a.timestampMs - b.timestampMs);

  const initialDrills = rawRestores.map(mapRestoreJobToDrill);

  return (
    <RestoresPageClient
      orgId={orgId}
      projectId={projectId}
      recoveryPoints={recoveryPoints}
      initialDrills={initialDrills}
      initialHasMoreDrills={hasMoreRestores}
      initialDrillStats={restoreDrillStats}
      isPro={isPro}
      monthlyDrillsUsed={monthlyDrillsUsed}
    />
  );
}
