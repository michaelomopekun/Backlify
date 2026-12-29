"use client";

import { useState, useEffect, useRef } from "react";
import {
  IconCloudUpload,
  IconDatabaseImport,
  IconShieldCheck,
  IconClock,
  IconDownload,
  IconRotateClockwise,
  IconTrash,
  IconSearch,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconBolt,
  IconCheck,
  IconX,
  IconLoader2,
  IconDotsVertical,
  IconFilter,
  IconTerminal2,
  IconAlertTriangle,
} from "@tabler/icons-react";
import type { ProjectBackupStats } from "db";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { JobTelemetryDrawer } from "@/components/shared/job-telemetry-drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { formatBytes, formatTimeUntil } from "@/lib/format";
import type { NextScheduleInfo } from "@/lib/cron";

/* ─────────────────────────────────────────────────────────────────
   Types & Mock Data
───────────────────────────────────────────────────────────────────*/

type BackupType = "scheduled" | "manual";
type BackupStatus = "complete" | "in_progress" | "failed";

interface Backup {
  id: string;
  timestamp: string;
  createdAt?: string;
  type: BackupType;
  status: BackupStatus;
  fileSize: number;
  durationSec: number;
  isPurged?: boolean;
  purgedAt?: string | null;
  label?: string;
}


/* ─────────────────────────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────────────────────────────*/



function TypeBadge({ type }: { type: BackupType }) {
  return type === "scheduled" ? (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-mono uppercase tracking-wide bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
      <span className="size-1.5 rounded-full bg-emerald-400" />
      Scheduled
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-mono uppercase tracking-wide bg-blue-500/10 text-blue-400 border border-blue-500/20">
      <span className="size-1.5 rounded-full bg-blue-400" />
      Manual
    </span>
  );
}

function StatusBadge({ status }: { status: BackupStatus }) {
  if (status === "complete") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-emerald-400">
        <IconCheck className="size-3.5" />
        Complete
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] text-amber-400">
        <IconLoader2 className="size-3.5 animate-spin" />
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-red-400">
      <IconX className="size-3.5" />
      Failed
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────
   Activity Chart
───────────────────────────────────────────────────────────────────*/

interface ActivityDayData {
  label: string;
  date: string;
  fullDate: string;
  events: { type: string; status: string }[];
}

function ActivityBar({
  day,
  isToday,
  maxEvents,
}: {
  day: ActivityDayData;
  isToday?: boolean;
  maxEvents: number;
}) {
  const { events, label, date, fullDate } = day;
  const total = events.length;

  const failedCount = events.filter((e) => e.status === "failed").length;
  const manualCount = events.filter((e) => e.status !== "failed" && e.type === "manual").length;
  const scheduledCount = events.filter((e) => e.status !== "failed" && e.type === "scheduled").length;

  // Scale total bar height proportionally to max activity (min 15% if any backups, max 100%)
  const fillPct = total > 0 ? Math.max(16, Math.min(100, Math.round((total / maxEvents) * 100))) : 0;

  const [animatedHeight, setAnimatedHeight] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimatedHeight(fillPct);
    });
    return () => cancelAnimationFrame(frame);
  }, [fillPct]);

  // Segment percentages inside the filled height
  const failedPct = total > 0 ? (failedCount / total) * 100 : 0;
  const manualPct = total > 0 ? (manualCount / total) * 100 : 0;
  const scheduledPct = total > 0 ? (scheduledCount / total) * 100 : 0;

  return (
    <div className="group relative flex flex-col items-center w-full">
      {/* Floating Rich Tooltip */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-150 transform group-hover:-translate-y-1 z-30 bg-[#141414] border border-[#262626] rounded-md px-3 py-1.5 shadow-2xl text-[11px] whitespace-nowrap min-w-[130px] text-center">
        <p className="font-medium text-foreground text-[11px]">{fullDate}</p>
        <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
          {total === 0 ? "No backups recorded" : `${total} snapshot${total === 1 ? "" : "s"}`}
        </p>
        {total > 0 && (
          <div className="flex items-center justify-center gap-2 mt-1 text-[9.5px] font-mono text-muted-foreground border-t border-border/40 pt-1">
            {scheduledCount > 0 && <span className="text-emerald-400">{scheduledCount} sch</span>}
            {manualCount > 0 && <span className="text-blue-400">{manualCount} man</span>}
            {failedCount > 0 && <span className="text-red-400">{failedCount} fail</span>}
          </div>
        )}
      </div>

      {/* Bar Track (Fixed Height, overflow contained) */}
      <div className="relative w-full max-w-[42px] h-24 bg-white/[0.03] hover:bg-white/[0.05] border border-white/[0.06] hover:border-white/20 rounded-md flex flex-col justify-end p-1 transition-colors cursor-pointer">
        {total === 0 ? (
          <div className="w-full h-1.5 rounded-sm bg-white/10 self-center opacity-40" />
        ) : (
          <div
            className="w-full rounded-sm overflow-hidden flex flex-col-reverse transition-all duration-700 ease-out"
            style={{ height: `${animatedHeight}%` }}
          >
            {scheduledPct > 0 && (
              <div
                style={{ height: `${scheduledPct}%` }}
                className="w-full bg-emerald-400 hover:brightness-110 transition-colors"
                title={`${scheduledCount} scheduled`}
              />
            )}
            {manualPct > 0 && (
              <div
                style={{ height: `${manualPct}%` }}
                className="w-full bg-blue-400 hover:brightness-110 transition-colors"
                title={`${manualCount} manual`}
              />
            )}
            {failedPct > 0 && (
              <div
                style={{ height: `${failedPct}%` }}
                className="w-full bg-red-500 hover:brightness-110 transition-colors"
                title={`${failedCount} failed`}
              />
            )}
          </div>
        )}
      </div>

      {/* Today indicator dot */}
      {isToday && (
        <div className="size-1.5 rounded-full bg-emerald-400 mt-1.5 shadow-sm shadow-emerald-400/50" />
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────
   Trigger Backup Side Panel
───────────────────────────────────────────────────────────────────*/

import { triggerBackup, deleteSnapshot } from "@/app/actions/backup.actions";

function TriggerPanel({
  projectId,
  onClose,
  onSuccess,
}: {
  projectId: string;
  onClose: () => void;
  onSuccess?: (jobId: string, label?: string) => void;
}) {
  const [label, setLabel] = useState("");
  const [triggered, setTriggered] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTrigger = async () => {
    setTriggered(true);
    setErrorMessage(null);

    const res = await triggerBackup(projectId);
    if (res?.error) {
      setErrorMessage(res.error);
      setTriggered(false);
      return;
    }

    if (res?.jobId && onSuccess) {
      onSuccess(res.jobId, label || undefined);
    }

    setTimeout(onClose, 1200);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-[60] backdrop-blur-[2px]"
        onClick={onClose}
      />
      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full sm:w-[420px] max-w-full bg-[#0d0d0d] border-l border-[#1e1e1e] z-[70] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#1a1a1a]">
          <div>
            <h2 className="text-[15px] font-medium text-white">Trigger Manual Backup</h2>
            <p className="text-[12px] text-[#666666] mt-0.5">Creates an on-demand snapshot immediately</p>
          </div>
          <button onClick={onClose} className="text-[#555555] hover:text-white transition-colors">
            <IconX className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 px-6 py-6 space-y-6 overflow-y-auto">
          {/* Database info */}
          <div className="p-4 rounded-lg border border-[#1e1e1e] bg-[#111111] space-y-1.5">
            <p className="text-[11px] uppercase font-mono tracking-wider text-[#555555]">Target Database</p>
            <p className="text-[14px] text-white font-medium">Primary Database</p>
            <p className="text-[12px] text-[#666666] font-mono">Project: {projectId} · Postgres 16</p>
          </div>

          {/* Optional label */}
          <div className="space-y-2">
            <label className="text-[12px] text-[#888888] font-mono uppercase tracking-wider">
              Label <span className="text-[#444444] normal-case">(optional)</span>
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. pre-deploy, v2.1-release"
              className="w-full bg-[#111111] border border-[#222222] rounded-md px-3 py-2 text-[13px] text-white placeholder-[#444444] focus:outline-none focus:border-[#3a3a3a] transition-colors font-mono"
            />
          </div>

          {errorMessage && (
            <div className="p-3 rounded border border-red-500/20 bg-red-500/10 text-red-400 text-xs font-mono">
              {errorMessage}
            </div>
          )}

          {/* Estimated info */}
          <div className="space-y-2.5">
            <p className="text-[11px] uppercase font-mono tracking-wider text-[#555555]">Snapshot Details</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["Estimated Size", "~142 MB"],
                ["Est. Duration", "~1m 12s"],
                ["Encryption", "AES-256"],
                ["Destination", "S3 / us-east-1"],
              ].map(([k, v]) => (
                <div key={k} className="p-3 rounded border border-[#1e1e1e] bg-[#0f0f0f]">
                  <p className="text-[10px] font-mono text-[#555555] uppercase tracking-wider">{k}</p>
                  <p className="text-[12.5px] text-white mt-0.5">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-5 border-t border-[#1a1a1a]">
          {triggered ? (
            <div className="flex items-center gap-2 text-emerald-400 text-[13px]">
              <IconLoader2 className="size-4 animate-spin" />
              Backup enqueued — worker executing…
            </div>
          ) : (
            <div className="flex gap-3">
              <Button
                onClick={handleTrigger}
                className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 text-[13px] font-semibold h-9 shadow-xs"
              >
                <IconBolt className="size-3.5 mr-1.5" />
                Run Backup Now
              </Button>
              <Button
                onClick={onClose}
                variant="outline"
                className="h-9 px-4 border-[#222222] bg-transparent text-[#888888] hover:text-white text-[13px]"
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────
   Main Page
───────────────────────────────────────────────────────────────────*/

export function BackupsPageClient({
  orgId,
  projectId,
  initialBackups,
  initialStats,
  initialTotal = 0,
  initialNextSchedule = null,
  canDelete = false,
  userRole = "member",
}: {
  orgId: string;
  projectId: string;
  initialBackups?: Backup[];
  initialStats?: ProjectBackupStats;
  initialTotal?: number;
  initialNextSchedule?: NextScheduleInfo | null;
  canDelete?: boolean;
  userRole?: string;
}) {
  const [backupsList, setBackupsList] = useState<Backup[]>(initialBackups ?? []);
  const [stats, setStats] = useState<ProjectBackupStats | undefined>(initialStats);
  const [nextSchedule, setNextSchedule] = useState<NextScheduleInfo | null>(initialNextSchedule ?? null);
  const [totalCount, setTotalCount] = useState<number>(initialTotal || initialBackups?.length || 0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isLoading, setIsLoading] = useState(false);
  const [liveCountdown, setLiveCountdown] = useState<string | null>(initialNextSchedule?.countdown ?? null);

  useEffect(() => {
    if (!nextSchedule?.nextRunAt) {
      setLiveCountdown(null);
      return;
    }

    const updateCountdown = () => {
      const until = formatTimeUntil(nextSchedule.nextRunAt);
      setLiveCountdown(until ? `In ${until}` : "Due now");
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 15000);
    return () => clearInterval(interval);
  }, [nextSchedule?.nextRunAt]);

  const [showPanel, setShowPanel] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | BackupType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | BackupStatus>("all");
  const [retentionFilter, setRetentionFilter] = useState<"all" | "active" | "pruned">("all");
  const [activeTelemetryJobId, setActiveTelemetryJobId] = useState<string | null>(null);
  const [snapshotToDelete, setSnapshotToDelete] = useState<Backup | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchPage = async (
    targetPage: number,
    targetPageSize: number,
    s: string,
    tf: string,
    sf: string,
    rf: string
  ) => {
    setIsLoading(true);
    try {
      const q = new URLSearchParams({
        projectId,
        page: String(targetPage),
        pageSize: String(targetPageSize),
      });
      if (s.trim()) q.set("search", s.trim());
      if (tf !== "all") q.set("type", tf);
      if (sf !== "all") q.set("status", sf);
      if (rf !== "all") q.set("retention", rf);

      const res = await fetch(`/api/backups?${q.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.backups)) {
        const mapped: Backup[] = data.backups.map((b: any) => {
          const started = b.startedAt
            ? new Date(b.startedAt).getTime()
            : b.createdAt
            ? new Date(b.createdAt).getTime()
            : 0;
          const completed = b.completedAt
            ? new Date(b.completedAt).getTime()
            : b.failedAt
            ? new Date(b.failedAt).getTime()
            : 0;
          const durationSec = completed > started ? Math.round((completed - started) / 1000) : 0;
          const fileSize = typeof b.fileSize === "number" ? b.fileSize : 0;
          const isPurged = Boolean(b.purgedAt);

          let status: "complete" | "in_progress" | "failed" = "in_progress";
          if (b.status === "completed") status = "complete";
          else if (b.status === "failed") status = "failed";

          return {
            id: b.id,
            createdAt: b.createdAt ? new Date(b.createdAt).toISOString() : new Date().toISOString(),
            timestamp: b.createdAt
              ? new Date(b.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "UTC",
                }) + " UTC"
              : "Just now",
            type: (b.triggerType === "manual" || Boolean(b.id && b.id.toLowerCase().includes("manual"))
              ? "manual"
              : "scheduled") as "manual" | "scheduled",
            status,
            fileSize,
            durationSec,
            isPurged,
            purgedAt: b.purgedAt ? new Date(b.purgedAt).toISOString() : null,
            label: b.fileName ?? undefined,
          };
        });

        setBackupsList(mapped);
        if (data.pagination) {
          setTotalCount(data.pagination.total);
        }
        if (data.stats) {
          setStats(data.stats);
        }
        if (data.nextSchedule !== undefined) {
          setNextSchedule(data.nextSchedule);
        }
      }
    } catch (err) {
      console.error("Failed to fetch backups page:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const prevParamsRef = useRef({ page, pageSize, search, typeFilter, statusFilter, retentionFilter });

  useEffect(() => {
    const prev = prevParamsRef.current;
    const hasChanged =
      prev.page !== page ||
      prev.pageSize !== pageSize ||
      prev.search !== search ||
      prev.typeFilter !== typeFilter ||
      prev.statusFilter !== statusFilter ||
      prev.retentionFilter !== retentionFilter;

    if (!hasChanged) return;
    prevParamsRef.current = { page, pageSize, search, typeFilter, statusFilter, retentionFilter };
    fetchPage(page, pageSize, search, typeFilter, statusFilter, retentionFilter);
  }, [page, pageSize, search, typeFilter, statusFilter, retentionFilter]);

  const handleDeleteSnapshot = async () => {
    if (!snapshotToDelete) return;
    if (!canDelete) {
      toast.error("Permission denied: Only organization admins and owners can delete snapshots.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteSnapshot(snapshotToDelete.id);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Snapshot removed. Its backup file has been queued for deletion.");
        setSnapshotToDelete(null);
        fetchPage(page, pageSize, search, typeFilter, statusFilter, retentionFilter);
      }
    } catch (err) {
      toast.error("Failed to delete snapshot. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBackupSuccess = (jobId: string, label?: string) => {
    setActiveTelemetryJobId(jobId);
    fetchPage(page, pageSize, search, typeFilter, statusFilter, retentionFilter);
  };

  // Aggregated metrics from database stats
  const activeCount = stats ? stats.activeCount : backupsList.filter((b) => !b.isPurged).length;
  const prunedCount = stats ? stats.prunedCount : backupsList.filter((b) => b.isPurged).length;
  const totalSnapshots = activeCount + prunedCount;
  const totalStorageBytes = stats
    ? stats.totalStorageBytes
    : backupsList.filter((b) => b.status === "complete" && !b.isPurged).reduce((sum, b) => sum + b.fileSize, 0);
  const successRate = stats
    ? stats.successRate
    : backupsList.length > 0
    ? Math.round((backupsList.filter((b) => b.status === "complete").length / backupsList.length) * 100)
    : null;
  const successCount = stats ? stats.completedCount : backupsList.filter((b) => b.status === "complete").length;
  const failedCount = stats ? stats.failedCount : backupsList.filter((b) => b.status === "failed").length;
  const manualCount = stats ? stats.manualCount : backupsList.filter((b) => b.type === "manual").length;
  const inProgressCount = stats ? stats.inProgressCount : backupsList.filter((b) => b.status === "in_progress").length;
  const scheduledCount = stats ? stats.scheduledCount : backupsList.filter((b) => b.type === "scheduled").length;

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const past7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayLabel = d.toLocaleDateString("en-US", { weekday: "short" });
    const dateLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const fullDate = d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
    const year = d.getFullYear();
    const month = d.getMonth();
    const dateNum = d.getDate();

    const eventSource = stats?.recentEvents && stats.recentEvents.length > 0 ? stats.recentEvents : backupsList;

    const dayEvents = eventSource
      .filter((b) => {
        if (b.createdAt) {
          const bd = new Date(b.createdAt);
          return (
            bd.getFullYear() === year &&
            bd.getMonth() === month &&
            bd.getDate() === dateNum
          );
        }
        return false;
      })
      .map((b) => ({ type: b.type, status: b.status }));

    return { label: dayLabel, date: dateLabel, fullDate, events: dayEvents };
  });

  const maxEventsInWeek = Math.max(1, ...past7Days.map((d) => d.events.length));

  return (
    <div className="space-y-16 sm:space-y-20 pb-28 sm:pb-24">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">Backups</h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-normal">
            {totalSnapshots > 0
              ? `${formatBytes(totalStorageBytes)} active vault storage · ${totalSnapshots} total snapshot${totalSnapshots === 1 ? "" : "s"} (${activeCount} active, ${prunedCount} pruned)`
              : "No snapshots created yet"}
          </p>
        </div>
        <Button
          onClick={() => setShowPanel(true)}
          className="w-full sm:w-auto bg-primary text-primary-foreground hover:bg-primary/90 text-xs sm:text-sm font-semibold h-9.5 px-4 shadow-xs shrink-0 mt-1 sm:mt-0"
        >
          <IconBolt className="size-4 mr-1.5" />
          Trigger Manual Backup
        </Button>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          icon={IconDatabaseImport}
          label="Total Snapshots"
          value={String(totalSnapshots)}
          sub={`${activeCount} active · ${prunedCount} pruned`}
          accent="text-emerald-400"
        />
        <StatCard
          icon={IconCloudUpload}
          label="Total Stored"
          value={formatBytes(totalStorageBytes)}
          sub={activeCount > 0 ? "AES-256 Encrypted in Vault" : "Storage Standby"}
          accent="text-blue-400"
        />
        <StatCard
          icon={IconShieldCheck}
          label="Success Rate"
          value={successRate !== null ? `${successRate}%` : "—"}
          sub={totalSnapshots > 0 ? `${successCount} of ${totalSnapshots} succeeded` : "No backups recorded"}
          accent="text-emerald-400"
        />
        <StatCard
          icon={IconClock}
          label="Next Scheduled"
          value={nextSchedule ? (liveCountdown || nextSchedule.countdown) : "—"}
          sub={nextSchedule ? nextSchedule.label : "No active schedule"}
          accent={nextSchedule ? "text-amber-400" : "text-muted-foreground"}
        />
      </div>

      {/* ── 7-Day Activity Chart ── */}
      <div className="rounded-xl border border-border/60 bg-card/60 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-foreground">Backup Activity</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Last 7 days</p>
          </div>
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-emerald-400" />Scheduled</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-blue-400" />Manual</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-sm bg-red-500" />Failed</span>
          </div>
        </div>

        {/* Chart columns */}
        <div className="grid grid-cols-7 gap-2 sm:gap-4 pt-4">
          {past7Days.map((day, i) => (
            <div key={i} className="flex flex-col items-center gap-2.5">
              <ActivityBar day={day} isToday={i === 6} maxEvents={maxEventsInWeek} />
              <div className="text-center">
                <p className={`text-xs ${i === 6 ? "text-foreground font-semibold" : "text-muted-foreground"}`}>
                  {day.label}
                </p>
                <p className="text-[11px] text-muted-foreground/60 mt-0.5">{day.date}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Summary strip */}
        <div className="pt-4 border-t border-border/50 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          <span><span className="text-foreground font-medium">{totalSnapshots}</span> total backups</span>
          <span>·</span>
          <span><span className="text-emerald-400 font-medium">{successCount}</span> succeeded</span>
          <span>·</span>
          <span><span className="text-red-400 font-medium">{failedCount}</span> failed</span>
          <span>·</span>
          <span><span className="text-blue-400 font-medium">{manualCount}</span> manual</span>
          <span>·</span>
          <span><span className="text-foreground font-medium">{inProgressCount}</span> in progress</span>
        </div>
      </div>

      {/* ── Backups Table ── */}
      <div className="space-y-6 sm:space-y-8">
        {/* Table header with filters */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
              All Snapshots
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground font-normal">
              Browse, download, or restore point-in-time PostgreSQL backup artifacts
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:flex-none">
              <IconSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-[#444444]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search…"
                className="h-8 pl-8 pr-3 bg-[#111111] border border-[#1e1e1e] rounded text-[12px] text-white placeholder-[#444444] focus:outline-none focus:border-[#333333] transition-colors w-full sm:w-44"
              />
            </div>

            {/* Type filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5 h-8 px-3 text-[12px] text-[#888888] border border-[#1e1e1e] bg-[#111111] rounded hover:text-white hover:border-[#2a2a2a] transition-colors font-mono">
                  <IconFilter className="size-3" />
                  {typeFilter === "all" ? "Type" : typeFilter}
                  <IconChevronDown className="size-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-32 bg-[#111111] border-[#222222] text-[12px]">
                <DropdownMenuItem onClick={() => { setTypeFilter("all"); setPage(1); }}>All types</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setTypeFilter("scheduled"); setPage(1); }}>Scheduled</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setTypeFilter("manual"); setPage(1); }}>Manual</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Status filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5 h-8 px-3 text-[12px] text-[#888888] border border-[#1e1e1e] bg-[#111111] rounded hover:text-white hover:border-[#2a2a2a] transition-colors font-mono">
                  <IconChevronDown className="size-3" />
                  {statusFilter === "all" ? "Status" : statusFilter.replace("_", " ")}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-36 bg-[#111111] border-[#222222] text-[12px]">
                <DropdownMenuItem onClick={() => { setStatusFilter("all"); setPage(1); }}>All statuses</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setStatusFilter("complete"); setPage(1); }}>Complete</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setStatusFilter("in_progress"); setPage(1); }}>In Progress</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setStatusFilter("failed"); setPage(1); }}>Failed</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Retention filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5 h-8 px-3 text-[12px] text-[#888888] border border-[#1e1e1e] bg-[#111111] rounded hover:text-white hover:border-[#2a2a2a] transition-colors font-mono">
                  <IconClock className="size-3" />
                  {retentionFilter === "all" ? "Retention: All" : retentionFilter === "active" ? "Active Only" : "Pruned Only"}
                  <IconChevronDown className="size-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-36 bg-[#111111] border-[#222222] text-[12px]">
                <DropdownMenuItem onClick={() => { setRetentionFilter("all"); setPage(1); }}>All Snapshots</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setRetentionFilter("active"); setPage(1); }}>Active Only</DropdownMenuItem>
                <DropdownMenuItem onClick={() => { setRetentionFilter("pruned"); setPage(1); }}>Pruned Only</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Table wrapper with overflow scroll on mobile */}
        <div className="rounded-lg border border-[#1a1a1a] bg-[#0c0c0c] overflow-hidden overflow-x-auto">
          <div className="min-w-[620px]">
            {/* Col headers */}
            <div className="grid grid-cols-[minmax(180px,1fr)_100px_80px_95px_80px_48px] gap-3 px-5 py-3 border-b border-[#1a1a1a] bg-[#0d0d0d]">
              {["Timestamp", "Type", "Size", "Status", "Duration", ""].map((h, i) => (
                <span key={i} className="text-[11px] font-mono uppercase tracking-wider text-[#444444]">
                  {h}
                </span>
              ))}
            </div>

            {/* Rows */}
            {isLoading ? (
              <div className="px-5 py-12 flex items-center justify-center gap-2 text-[13px] text-[#777777] font-mono">
                <IconLoader2 className="size-4 animate-spin text-primary" />
                Loading snapshots…
              </div>
            ) : backupsList.length === 0 ? (
              <div className="px-5 py-12 text-center text-[13px] text-[#444444] font-mono">
                No backups match your filters
              </div>
            ) : (
              backupsList.map((backup, idx) => (
                <div
                  key={backup.id}
                  className={`group grid grid-cols-[minmax(180px,1fr)_100px_80px_95px_80px_48px] gap-3 px-5 py-3.5 items-center hover:bg-[#121212] transition-colors ${
                    idx !== backupsList.length - 1 ? "border-b border-[#161616]" : ""
                  }`}
                >
                  {/* Timestamp + label + Pruned badge */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`size-1.5 rounded-full shrink-0 ${
                        backup.status === "complete"
                          ? backup.isPurged
                            ? "bg-zinc-500"
                            : "bg-emerald-400"
                          : backup.status === "in_progress"
                          ? "bg-amber-400 animate-pulse"
                          : "bg-red-500"
                      }`}
                    />
                    <span className="text-[13px] text-white font-mono truncate">{backup.timestamp}</span>
                    {backup.label && (
                      <span
                        className="hidden sm:inline-flex text-[10.5px] font-mono px-1.5 py-0.5 rounded bg-[#1a1a1a] text-[#777777] border border-[#262626] shrink-0 max-w-[240px] truncate"
                        title={backup.label}
                      >
                        {backup.label}
                      </span>
                    )}
                    {backup.isPurged && (
                      <span
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-[9.5px] font-mono uppercase tracking-wider bg-zinc-800/90 text-zinc-400 border border-zinc-700/60 shrink-0"
                        title={`Dump purged per retention policy${backup.purgedAt ? ` on ${new Date(backup.purgedAt).toLocaleDateString()}` : ""}`}
                      >
                        Pruned
                      </span>
                    )}
                  </div>

                  {/* Type */}
                  <TypeBadge type={backup.type} />

                  {/* Size (Accurately formatted, preserved even if pruned) */}
                  <span className={`text-[13px] font-mono tabular-nums ${backup.isPurged ? "text-zinc-500" : "text-[#888888]"}`}>
                    {formatBytes(backup.fileSize)}
                  </span>

                  {/* Status */}
                  <StatusBadge status={backup.status} />

                  {/* Duration */}
                  <span className="text-[13px] font-mono tabular-nums text-[#888888]">
                    {backup.durationSec > 0
                      ? backup.durationSec >= 60
                        ? `${Math.floor(backup.durationSec / 60)}m ${backup.durationSec % 60}s`
                        : `${backup.durationSec}s`
                      : "—"}
                  </span>

                  {/* Row actions (Always visible, prominent on mobile & desktop) */}
                  <div className="flex justify-end">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label="Backup actions"
                          className="size-8 rounded-md bg-[#161616] sm:bg-transparent border border-[#262626] sm:border-transparent hover:border-[#383838] hover:bg-[#202020] text-[#aaaaaa] hover:text-white transition-all shadow-xs flex items-center justify-center cursor-pointer"
                        >
                          <IconDotsVertical className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-48 bg-[#111111] border-[#222222] text-[12px]"
                      >
                        <DropdownMenuItem
                          onClick={() => setActiveTelemetryJobId(backup.id)}
                          className="gap-2 cursor-pointer text-white"
                        >
                          <IconTerminal2 className="size-3.5 text-muted-foreground" /> Live Console & Logs
                        </DropdownMenuItem>

                        {backup.isPurged ? (
                          <DropdownMenuItem disabled className="gap-2 text-[#555555] cursor-not-allowed">
                            <IconDownload className="size-3.5 text-[#444444]" /> Download dump (Pruned)
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem asChild className="gap-2 cursor-pointer text-white">
                            <a href={`/api/backups/${backup.id}/download`}>
                              <IconDownload className="size-3.5 text-[#888888]" /> Download dump
                            </a>
                          </DropdownMenuItem>
                        )}

                        {backup.isPurged ? (
                          <DropdownMenuItem disabled className="gap-2 text-[#555555] cursor-not-allowed">
                            <IconRotateClockwise className="size-3.5 text-[#444444]" /> Restore (Pruned)
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            onClick={() => {
                              window.dispatchEvent(
                                new CustomEvent("backlify:open-modal", { detail: "restore" })
                              );
                            }}
                            className="gap-2 cursor-pointer text-white"
                          >
                            <IconRotateClockwise className="size-3.5 text-[#888888]" /> Restore database
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator className="bg-[#1e1e1e]" />
                        <DropdownMenuItem
                          onClick={() => {
                            if (!canDelete) {
                              toast.error(
                                "Permission denied: Only organization admins and owners can delete snapshots."
                              );
                              return;
                            }
                            setSnapshotToDelete(backup);
                          }}
                          className={`gap-2 cursor-pointer ${
                            canDelete
                              ? "text-red-400 focus:text-red-400 focus:bg-red-500/10"
                              : "text-muted-foreground/60 cursor-not-allowed"
                          }`}
                        >
                          <IconTrash className="size-3.5" />
                          <span>Delete snapshot</span>
                          {!canDelete && (
                            <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                              (Admin only)
                            </span>
                          )}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 pb-1 px-1">
          <div className="text-xs text-[#777777] font-mono">
            {totalCount === 0 ? (
              "No snapshots found"
            ) : (
              <>
                Showing{" "}
                <span className="text-white font-medium">
                  {(page - 1) * pageSize + 1}
                </span>{" "}
                to{" "}
                <span className="text-white font-medium">
                  {Math.min(page * pageSize, totalCount)}
                </span>{" "}
                of <span className="text-white font-medium">{totalCount}</span> snapshot{totalCount === 1 ? "" : "s"}
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 mr-1">
              <span className="text-[11px] text-[#555555] font-mono">Per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-[#121212] border border-[#222222] rounded text-xs text-white px-2 py-1 focus:outline-none focus:border-[#444444] cursor-pointer font-mono"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
              className="h-8 px-2.5 text-xs bg-[#121212] border-[#222222] text-white hover:bg-[#1c1c1c] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <IconChevronLeft className="size-3.5 mr-1" />
              Previous
            </Button>

            {/* Page number buttons */}
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  if (totalPages <= 5) return true;
                  if (p === 1 || p === totalPages) return true;
                  return Math.abs(p - page) <= 1;
                })
                .map((p, idx, arr) => {
                  const prevPageNum = arr[idx - 1];
                  const showEllipsisBefore = prevPageNum && p - prevPageNum > 1;

                  return (
                    <div key={p} className="flex items-center gap-1">
                      {showEllipsisBefore && (
                        <span className="text-[11px] text-[#555] px-0.5 font-mono">…</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setPage(p)}
                        disabled={isLoading}
                        className={`size-8 rounded text-xs font-mono transition-colors ${
                          page === p
                            ? "bg-primary text-primary-foreground font-semibold"
                            : "bg-[#121212] border border-[#222222] text-[#888888] hover:text-white hover:bg-[#1c1c1c]"
                        }`}
                      >
                        {p}
                      </button>
                    </div>
                  );
                })}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || isLoading}
              className="h-8 px-2.5 text-xs bg-[#121212] border-[#222222] text-white hover:bg-[#1c1c1c] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Next
              <IconChevronRight className="size-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </div>

      {/* Trigger backup panel */}
      {showPanel && (
        <TriggerPanel
          projectId={projectId}
          onClose={() => setShowPanel(false)}
          onSuccess={handleBackupSuccess}
        />
      )}

      {/* Real-time SSE Telemetry Drawer */}
      <JobTelemetryDrawer
        jobId={activeTelemetryJobId}
        jobType="backup"
        open={!!activeTelemetryJobId}
        onClose={() => setActiveTelemetryJobId(null)}
        title="Backup Worker Live Console"
      />

      {/* Delete Snapshot Confirmation Modal */}
      <Dialog
        open={Boolean(snapshotToDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setSnapshotToDelete(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md bg-[#121212] border-[#222222] text-foreground">
          <DialogHeader className="gap-2">
            <div className="size-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
              <IconAlertTriangle className="size-5" />
            </div>
            <DialogTitle className="text-lg font-semibold tracking-tight text-white">
              Delete Snapshot Permanently?
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              This will permanently delete this database backup snapshot from Backlify and purge the encrypted dump file from cloud storage. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {snapshotToDelete && (
            <div className="rounded-lg bg-[#181818] border border-[#262626] p-3 text-xs space-y-2">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Snapshot ID:</span>
                <span className="font-mono text-white text-[11px] select-all">{snapshotToDelete.id}</span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Created:</span>
                <span className="text-white font-medium">{snapshotToDelete.timestamp}</span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>Size:</span>
                <span className="text-white font-medium">{formatBytes(snapshotToDelete.fileSize)}</span>
              </div>
              {snapshotToDelete.label && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>File / Label:</span>
                  <span className="font-mono text-emerald-400 text-[11px] truncate max-w-[200px]">{snapshotToDelete.label}</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 pt-2 border-t border-[#1e1e1e] sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setSnapshotToDelete(null)}
              className="border-[#2a2a2a] bg-[#1a1a1a] hover:bg-[#252525] text-white text-xs h-9"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={handleDeleteSnapshot}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold h-9 px-4 gap-2"
            >
              {isDeleting ? (
                <>
                  <IconLoader2 className="size-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <IconTrash className="size-3.5" />
                  <span>Permanently Delete</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
