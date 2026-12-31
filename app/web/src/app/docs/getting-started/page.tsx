import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Getting started",
  description:
    "Connect a database to Backlify, create your first backup, and safely practice a restore.",
};

const sections = [
  { id: "quickstart", label: "Quickstart" },
  { id: "connect-your-database", label: "Connect a database" },
  { id: "create-your-first-backup", label: "Create a backup" },
  { id: "restore-a-backup", label: "Restore a backup" },
];

function TableOfContents() {
  return (
    <aside className="hidden w-[210px] shrink-0 xl:block">
      <nav
        aria-label="On this page"
        className="sticky top-24 flex flex-col gap-3 border-l border-border pl-4"
      >
        <h2 className="text-xs font-medium text-foreground">On this page</h2>
        <ul className="flex flex-col gap-2">
          {sections.map((section, index) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className={
                  index === 0
                    ? "text-xs leading-5 text-foreground"
                    : "text-xs leading-5 text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {section.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}

function ArticleSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border pt-8">
      <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        {title}
      </h2>
      <div className="mt-3 flex flex-col gap-4 text-sm leading-7 text-muted-foreground">
        {children}
      </div>
    </section>
  );
}

const textLinkClass =
  "cursor-pointer text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary";

export default function GettingStartedPage() {
  return (
    <div className="flex min-w-0 gap-12 px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
      <article className="mx-auto flex w-full max-w-[760px] min-w-0 flex-col gap-8">
        <div className="flex flex-col gap-5">
          <Link
            href="/docs"
            className="flex w-fit cursor-pointer items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <IconArrowLeft className="size-3.5" aria-hidden />
            All documentation
          </Link>
          <div className="flex flex-col gap-3">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-primary">
              Start here
            </p>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Getting started with Backlify
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              Connect a database, create a completed backup, then learn how to
              restore it without putting your production data at risk.
            </p>
          </div>
        </div>

        <ArticleSection id="quickstart" title="Quickstart">
          <p>
            Follow this path to protect a database and confirm that you can
            recover it. If you already have a Backlify account, skip account
            setup and continue with your organization.
          </p>
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>
              <Link href="/signup" className={textLinkClass}>
                Create a Backlify account
              </Link>{" "}
              or sign in.
            </li>
            <li>
              Create an organization if Backlify asks you to. Organizations
              contain your projects.
            </li>
            <li>
              <a href="#connect-your-database" className={textLinkClass}>
                Connect a database
              </a>{" "}
              by creating a project.
            </li>
            <li>
              <a href="#create-your-first-backup" className={textLinkClass}>
                Trigger a manual backup
              </a>{" "}
              and wait for it to complete.
            </li>
            <li>
              <a href="#restore-a-backup" className={textLinkClass}>
                Practice a restore
              </a>{" "}
              with a staging database or a recovery drill.
            </li>
          </ol>
        </ArticleSection>

        <ArticleSection
          id="connect-your-database"
          title="Connect a database"
        >
          <p>
            Each Backlify project represents one database. Projects belong to
            an organization, so you need to select or create an organization
            before adding a project.
          </p>
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>
              Open{" "}
              <Link href="/dashboard/project/new" className={textLinkClass}>
                New project
              </Link>{" "}
              from the dashboard. If you do not have an organization yet,{" "}
              <Link href="/dashboard/org/new" className={textLinkClass}>
                create one first
              </Link>
              .
            </li>
            <li>Enter a project name that identifies the database.</li>
            <li>
              Choose the database engine, then enter its URI in the matching
              connection field. The URI field is hidden by default and accepts
              these formats:
              <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-muted px-4 py-4 font-mono text-xs leading-6 text-foreground sm:text-sm">
                <code>{`PostgreSQL  postgresql://USER:PASSWORD@HOST:5432/DATABASE
MySQL       mysql://USER:PASSWORD@HOST:3306/DATABASE
MongoDB     mongodb+srv://USER:PASSWORD@HOST/DATABASE`}</code>
              </pre>
            </li>
            <li>
              Select <strong className="font-medium text-foreground">Test Connection &amp; Ping</strong>{" "}
              to check reachability before creating the project. A successful
              check reports latency and database details. If the diagnostic
              points to a firewall, use the outbound IP it displays in your
              database&apos;s network allowlist.
            </li>
            <li>
              Choose a <strong className="font-medium text-foreground">Snapshot Schedule</strong>.
              Daily at 02:00 UTC is selected by default; weekly backups run on
              Sundays at 02:00 UTC, and hourly schedules require Pro.
            </li>
            <li>
              Select <strong className="font-medium text-foreground">Create project</strong>.
              Backlify saves the connection and schedule, then opens the
              project dashboard.
            </li>
          </ol>
          <div
            role="note"
            className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm leading-6 text-muted-foreground"
          >
            The connection URI contains database credentials; keep it private.
            Only organization admins and owners can add projects. You can
            review or change the schedule from the project&apos;s Schedules
            page.
          </div>
          <p>If the connection check fails, verify the URI, credentials, and network access before creating the project.</p>
        </ArticleSection>

        <ArticleSection
          id="create-your-first-backup"
          title="Create a backup"
        >
          <p>
            The schedule selected during project creation runs automatically.
            You can also start a backup immediately to create your first
            recovery point.
          </p>
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>Open the project and select its Backups page.</li>
            <li>
              Select{" "}
              <strong className="font-medium text-foreground">
                Trigger Manual Backup
              </strong>
              . The panel confirms that an on-demand snapshot will be created.
            </li>
            <li>
              Follow the new job in the snapshots list. It moves through the
              queue and worker stages; wait until its status is{" "}
              <strong className="font-medium text-foreground">Complete</strong>.
            </li>
          </ol>
          <p>
            If the job fails, open its row menu and choose{" "}
            <strong className="font-medium text-foreground">
              Live Console &amp; Logs
            </strong>{" "}
            for details. A failed or in-progress job is not a usable recovery
            point.
          </p>
        </ArticleSection>

        <ArticleSection id="restore-a-backup" title="Restore a backup">
          <p>
            A restore writes data into a target PostgreSQL database. Backlify
            only offers completed snapshots that have not been pruned.
          </p>
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>Open the project&apos;s Restores page and select New Restore.</li>
            <li>
              Choose <strong className="font-medium text-foreground">Target DB Restore</strong>,
              then select the source snapshot.
            </li>
            <li>
              Enter the target database&apos;s PostgreSQL URI. Use a separate
              staging database while learning or testing the process.
            </li>
            <li>
              Confirm the target carefully, type{" "}
              <code className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                RESTORE
              </code>
              , then start the restore.
            </li>
          </ol>
          <div
            role="note"
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm leading-6 text-foreground"
          >
            A target restore overwrites existing tables in the target database.
            Check the URI before confirming, and do not point a test restore at
            a database whose contents you need to keep.
          </div>
          <p>
            To check recoverability without writing to a live database, choose{" "}
            <strong className="font-medium text-foreground">DR Drill (Dry Run)</strong>{" "}
            instead. It restores into an isolated temporary sandbox, verifies
            the result, and then removes the sandbox.
          </p>
          <p>
            Backlify streams restore progress in the drawer and records the
            operation in the project&apos;s recovery history.
          </p>
        </ArticleSection>

        <div className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-foreground">
              Ready for the next guide?
            </span>
            <span className="text-xs text-muted-foreground">
              Explore the dashboard features and workflows.
            </span>
          </div>
          <Link
            href="/docs#get-dashboard"
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 self-start rounded-lg border border-border bg-muted/50 px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:self-auto"
          >
            Dashboard guides
            <IconArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </article>
      <TableOfContents />
    </div>
  );
}
