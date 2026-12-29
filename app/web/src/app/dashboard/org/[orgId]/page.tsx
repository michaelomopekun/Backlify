import Link from "next/link";
import { redirect } from "next/navigation";
import {
  IconSearch,
  IconLayoutGrid,
  IconList,
  IconDotsVertical,
  IconArrowsSort,
  IconChevronDown,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import { ProjectRepository, OrganizationRepository, BackupRepository, ScheduleRepository } from "db";
import { requireCurrentUser } from "@/lib/current-user";
import { getOrganizationMaxProjects, getOrganizationStorageLimitBytes, BILLING_CONFIG } from "shared/config/billing";
import { Box } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgId: string }>;
}

export default async function OrgProjectsPage({ params }: Props) {
  const { orgId } = await params;
  await requireCurrentUser();

  let org: { id: string; name: string; slug: string; userId: string } | null = null;
  try {
    org = await OrganizationRepository.getOrganizationById(orgId);
  } catch (error) {
    console.error("Failed to load organization:", error);
    throw error;
  }

  // If the organization does not exist in the database, return to organizations list
  if (!org) {
    redirect("/dashboard/org");
  }

  const billingContext = await OrganizationRepository.getBillingContextForOrganization(orgId);
  const isPro = billingContext?.isPro ?? false;
  const storageLimitBytes = getOrganizationStorageLimitBytes(billingContext?.subscription);
  const storageLimitLabel = isPro
    ? BILLING_CONFIG.QUOTAS.PRO.STORAGE_LIMIT_LABEL
    : BILLING_CONFIG.QUOTAS.FREE.STORAGE_LIMIT_LABEL;
  const maxProjects = getOrganizationMaxProjects(billingContext?.subscription);
  const maxSnapshots = isPro ? 500 : 50;
  const maxSchedules = isPro ? 50 : 3;

  let dbProjects: Array<{ id: string; orgId: string; name: string; databaseUrl: string; createdAt: Date }> = [];
  try {
    dbProjects = await ProjectRepository.getProjectsByOrgIds([orgId]);
  } catch (error) {
    console.error("Failed to load organization projects:", error);
    throw error;
  }

  const accountProjects = billingContext
    ? await ProjectRepository.getProjectsByOrgIds(billingContext.organizationIds)
    : dbProjects;
  const accountProjectIds = accountProjects.map((p) => p.id);

  let activeSnapshotsCount = 0;
  let totalStorageBytes = 0;
  try {
    const stats = await BackupRepository.getActiveStorageStatsForProjects(accountProjectIds);
    activeSnapshotsCount = stats.count;
    totalStorageBytes = stats.totalBytes;
  } catch (error) {
    console.error("Failed to load organization backup stats:", error);
    throw error;
  }

  let activeSchedulesCount = 0;
  try {
    const orgSchedules = await ScheduleRepository.getSchedulesByProjectIds(accountProjectIds);
    activeSchedulesCount = orgSchedules.filter((s) => s.isActive).length;
  } catch (error) {
    console.error("Failed to load organization schedules:", error);
    throw error;
  }

  const storagePercentage = Math.min(100, Math.round((totalStorageBytes / storageLimitBytes) * 100));
  const isNearStorageLimit = storagePercentage >= 80;

  const storageUsedStr = totalStorageBytes === 0
    ? "0 MB"
    : totalStorageBytes < 1024 * 1024
    ? `${(totalStorageBytes / (1024 * 1024)).toFixed(1)} MB`
    : totalStorageBytes > 1024 * 1024 * 1024
    ? `${(totalStorageBytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
    : `${(totalStorageBytes / (1024 * 1024)).toFixed(1)} MB`;

  const displayProjects = dbProjects;

  return (
    <main className="flex-1 px-8 lg:px-12 py-8 max-w-[1600px] w-full">
            <h1 className="text-[26px] font-normal tracking-tight text-white mb-8">Projects</h1>

            <div className="flex flex-col lg:flex-row gap-8 items-start">
              {/* Left / Main Projects Section */}
              <div className="flex-1 min-w-0 w-full space-y-4">
                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Search */}
                  <div className="relative">
                    <IconSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#555555]" />
                    <input
                      type="text"
                      placeholder="Search for a project"
                      className="h-8 pl-8 pr-3 w-56 bg-[#111111] border border-[#222222] rounded-md text-[12px] text-white placeholder-[#555555] focus:outline-none focus:border-[#3a3a3a] transition-colors"
                    />
                  </div>

                  {/* Status dropdown filter */}
                  <button
                    type="button"
                    className="flex items-center gap-1.5 h-8 px-2.5 text-[12px] text-[#888888] bg-[#111111] border border-[#222222] rounded-md hover:text-white hover:border-[#333333] transition-colors font-mono"
                  >
                    <span>Status</span>
                    <IconChevronDown className="size-3 text-[#666666]" />
                  </button>

                  {/* Sorted by dropdown */}
                  <button
                    type="button"
                    className="flex items-center gap-1.5 h-8 px-2.5 text-[12px] text-[#888888] bg-[#111111] border border-[#222222] rounded-md hover:text-white hover:border-[#333333] transition-colors font-mono"
                  >
                    <IconArrowsSort className="size-3.5 text-[#666666]" />
                    <span>Sorted by name</span>
                  </button>

                  {/* View toggle segmented control & New project button */}
                  <div className="ml-auto flex items-center gap-2.5">
                    <div className="flex items-center border border-[#222222] bg-[#111111] rounded-md overflow-hidden p-0.5">
                      <button className="p-1 rounded bg-[#222222] text-white shadow-xs">
                        <IconLayoutGrid className="size-3.5" />
                      </button>
                      <button className="p-1 rounded text-[#666666] hover:text-white transition-colors">
                        <IconList className="size-3.5" />
                      </button>
                    </div>

                    <Link
                      href={`/dashboard/project/new?orgId=${orgId}`}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-md bg-primary text-primary-foreground hover:bg-primary/90 font-medium text-[12px] transition-colors shadow-xs"
                    >
                      <IconPlus className="size-3.5 stroke-[2.5]" />
                      <span>New project</span>
                    </Link>
                  </div>
                </div>

                {/* Projects Grid (3-column layout) */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-1">
                  {displayProjects.length === 0 ? (
                    <EmptyState
                      className="col-span-full border-[#222222] bg-[#111111]/40"
                      icon={Box}
                      title="Create a project"
                      description="Launch a complete backend built on Postgres."
                      action={
                        <Link
                          href={`/dashboard/project/new?orgId=${orgId}`}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-[#161616] border border-[#2a2a2a] hover:bg-[#202020] hover:border-[#383838] text-white text-xs font-medium transition-colors shadow-xs"
                        >
                          <IconPlus className="size-3.5 stroke-[2.5]" />
                          <span>New project</span>
                        </Link>
                      }
                    />
                  ) : (
                    displayProjects.map((p) => {
                      let dbHost = "PostgreSQL";
                      try {
                        const url = new URL(p.databaseUrl);
                        dbHost = url.hostname || "PostgreSQL";
                      } catch {}

                      return (
                        <Link
                          key={p.id}
                          href={`/dashboard/project/${p.id}`}
                          className="group relative flex flex-col justify-between p-5 rounded-lg border border-[#1e1e1e] bg-[#111111] hover:border-[#2f2f2f] hover:bg-[#141414] transition-all min-h-[160px]"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                              <h2 className="text-[14px] font-medium text-white group-hover:text-white transition-colors truncate">
                                {p.name}
                              </h2>
                              <span className="p-1 -mr-1 rounded text-[#555555] group-hover:text-[#888888] hover:text-white transition-colors">
                                <IconDotsVertical className="size-3.5" />
                              </span>
                            </div>

                            <p className="text-[12px] text-[#666666] font-mono truncate">
                              PostgreSQL <span className="text-[#3a3a3a]">·</span> {dbHost}
                            </p>
                          </div>

                          <div className="mt-6 flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-[#242424] bg-[#161616] text-[#888888] tracking-wider">
                              ACTIVE
                            </span>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Aside: Backlify "Free plan usage" Card */}
              <aside className="w-full lg:w-72 xl:w-80 shrink-0 space-y-6">
                <div className="rounded-lg border border-[#1e1e1e] bg-[#111111] p-5 space-y-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-[13px] font-medium text-white">
                        {isPro ? "Pro plan usage" : "Free plan usage"}
                      </h3>
                      <p className="text-[11px] text-[#666666] mt-0.5">Current billing cycle</p>
                    </div>
                    <Link
                      href={isPro ? `/dashboard/org/${orgId}/billing` : `/dashboard/org/${orgId}/billing?upgrade=true`}
                      className="flex items-center h-7 px-2.5 rounded-md border border-[#2a2a2a] bg-transparent hover:bg-[#1c1c1c] text-white font-normal text-[11px] transition-colors"
                    >
                      {isPro ? "Manage Plan" : "Upgrade to Pro"}
                    </Link>
                  </div>

                  <div className="space-y-3 pt-1">
                    {[
                      { label: "Projects", value: `${accountProjects.length}`, limit: `${maxProjects}` },
                      { label: "Active snapshots", value: `${activeSnapshotsCount}`, limit: `${maxSnapshots}` },
                      { label: "Storage used", value: storageUsedStr, limit: storageLimitLabel },
                      { label: "Active schedules", value: `${activeSchedulesCount}`, limit: `${maxSchedules}` },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between text-[12px]">
                        <div className="flex items-center gap-2.5">
                          <span className="size-2.5 rounded-full border border-[#444444] shrink-0" />
                          <span className="text-[#888888]">{item.label}</span>
                        </div>
                        <span className="text-white font-mono text-[11.5px]">
                          {item.value} <span className="text-[#555555]">/ {item.limit}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Storage Quota Bar & Upgrade Trigger */}
                  <div className="pt-2 border-t border-[#1e1e1e]/80 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#888888]">Storage limit</span>
                      <span className={`font-mono text-[11px] ${
                        storagePercentage >= 90
                          ? "text-red-400 font-semibold"
                          : storagePercentage >= 70
                          ? "text-amber-400 font-semibold"
                          : "text-[#888888]"
                      }`}>
                        {storagePercentage}% ({storageUsedStr} / {storageLimitLabel})
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1e1e1e] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          storagePercentage >= 90
                            ? "bg-red-500"
                            : storagePercentage >= 70
                            ? "bg-amber-400"
                            : "bg-[#3ecf8e]"
                        }`}
                        style={{ width: `${Math.max(storagePercentage > 0 ? 4 : 0, storagePercentage)}%` }}
                      />
                    </div>
                    {isNearStorageLimit && (
                      <div className="rounded bg-amber-500/10 border border-amber-500/20 p-2.5 text-[11px] text-amber-200/90 leading-relaxed">
                        {storagePercentage >= 100
                          ? isPro
                            ? `You've hit the ${storageLimitLabel} storage limit. Clean up older backups or attach a custom S3 vault.`
                            : `You've hit the ${storageLimitLabel} free storage limit. Upgrade to Pro for 50 GB storage and higher limits.`
                          : isPro
                            ? `You're getting close to your ${storageLimitLabel} storage limit.`
                            : `You're getting close to your ${storageLimitLabel} free storage limit. Upgrade to Pro to keep backups running smoothly.`}
                      </div>
                    )}
                  </div>
                </div>

                {/* Backlify DR & Backup Notice Card */}
                <div className="rounded-lg border border-[#1e1e1e] bg-[#111111] p-4 space-y-2.5 relative">
                  <button
                    type="button"
                    className="absolute top-3.5 right-3.5 text-[#555555] hover:text-white transition-colors"
                  >
                    <IconX className="size-3.5" />
                  </button>

                  <span className="inline-block text-[9px] font-mono uppercase px-1.5 py-0.5 rounded border border-[#2a2a2a] bg-[#181818] text-[#888888] font-semibold tracking-wider">
                    NOTICE
                  </span>

                  <h4 className="text-[12.5px] font-medium text-white leading-snug pr-4">
                    Automated DR Drill Engine
                  </h4>

                  <p className="text-[11.5px] text-[#666666] leading-relaxed">
                    Scheduled point-in-time disaster recovery testing is now enabled for all PostgreSQL clusters.
                  </p>

                  <div className="pt-1">
                    <button
                      type="button"
                      className="h-7 px-3 text-[11px] border border-[#2a2a2a] bg-[#161616] hover:bg-[#202020] text-white rounded-md transition-colors font-medium"
                    >
                      Learn more
                    </button>
                  </div>
                </div>
              </aside>
            </div>
    </main>
  );
}
