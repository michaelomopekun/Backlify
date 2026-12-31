import type { Metadata } from "next";
import Link from "next/link";
import { IconArrowLeft, IconArrowRight, IconExternalLink } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Getting started",
  description:
    "Connect a database to Backlify, create your first backup, and understand the restore workflow.",
};

const sections = [
  { id: "before-you-begin", label: "Before you begin" },
  { id: "connect-your-database", label: "Connect your database" },
  { id: "connection-issues", label: "Connection issues" },
  { id: "create-your-first-backup", label: "Create your first backup" },
  { id: "restore-a-backup", label: "Restore a backup" },
  { id: "schedule-a-backup", label: "Schedule a backup" },
  { id: "automate-with-the-cli", label: "Automate with the CLI" },
  { id: "security", label: "Keep credentials safe" },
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
              Connect a database, run a backup, and get familiar with the
              recovery path before you need it.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-primary/20 bg-primary/[0.06] px-4 py-3.5 text-sm leading-6 text-foreground/85">
          This guide introduces the dashboard workflow. You can also use the
          Backlify CLI to automate backups and recovery tasks.
        </div>

        <ArticleSection id="before-you-begin" title="Before you begin">
          <p>
            You’ll need a Backlify account and the connection details for the
            database you want to protect. Keep the connection string private:
            it contains database credentials.
          </p>
        </ArticleSection>

        <ArticleSection id="connect-your-database" title="Connect your database">
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>
              Open the{" "}
              <Link
                href="/dashboard/project/new"
                className="cursor-pointer text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
              >
                new project setup
              </Link>
              .
            </li>
            <li>Select your database engine and enter its connection URI.</li>
            <li>Test the connection, then create the project.</li>
          </ol>
          <p>
            Backlify will show the project once the connection is saved. If the
            test fails, check the URI and whether your database accepts
            connections from the Backlify worker.
          </p>
        </ArticleSection>

        <ArticleSection id="connection-issues" title="Connection issues">
          <p>
            If a connection test fails, confirm that the URI includes the
            correct host, port, database, username, and password. Also check
            that the database is reachable from the network used by Backlify.
          </p>
        </ArticleSection>

        <ArticleSection
          id="create-your-first-backup"
          title="Create your first backup"
        >
          <p>
            Open the project and choose <strong className="font-medium text-foreground">Back up now</strong>.
            You can follow the job status from the project’s backup history.
            Wait for the job to complete before treating the snapshot as ready.
          </p>
        </ArticleSection>

        <ArticleSection id="restore-a-backup" title="Restore a backup">
          <p>
            Restore operations affect a target database. Confirm the selected
            snapshot and target before starting, and use a non-production
            database when you are learning the workflow.
          </p>
          <p>
            Recovery drills are available to practice recovery without
            replacing your production database.
          </p>
        </ArticleSection>

        <ArticleSection id="schedule-a-backup" title="Schedule a backup">
          <p>
            To run backups on a recurring cadence, create a schedule for the
            project in the dashboard. From the CLI, you can also set a daily
            schedule with:
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border bg-muted px-4 py-4 font-mono text-xs leading-6 text-foreground sm:text-sm">
            <code>npx backlify schedule --every daily</code>
          </pre>
        </ArticleSection>

        <ArticleSection
          id="automate-with-the-cli"
          title="Automate with the CLI"
        >
          <p>
            Use the CLI for local workflows, CI pipelines, guarded migrations,
            and scheduled backups. Start with these commands:
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border bg-muted px-4 py-4 font-mono text-xs leading-6 text-foreground sm:text-sm">
            <code>{`npx backlify login
npx backlify init
npx backlify backup --wait`}</code>
          </pre>
          <p>
            See the{" "}
            <a
              href="https://github.com/michaelomopekun/Backlify/tree/main/package/cli"
              target="_blank"
              rel="noreferrer"
              className="inline-flex cursor-pointer items-center gap-1 text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary"
            >
              CLI package and command reference
              <IconExternalLink className="size-3.5" aria-hidden />
            </a>{" "}
            for installation, configuration, and command details.
          </p>
        </ArticleSection>

        <ArticleSection id="security" title="Keep credentials safe">
          <p>
            Treat database connection strings and API keys as secrets. Don’t
            paste them into public issues or commit them to source control.
            When using the CLI, keep secrets in your environment rather than
            hard-coding them in scripts.
          </p>
        </ArticleSection>

        <div className="flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-foreground">
              You’re ready to explore
            </span>
            <span className="text-xs text-muted-foreground">
              Browse more Backlify guides from the docs home.
            </span>
          </div>
          <Link
            href="/docs"
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 self-start rounded-lg border border-border bg-muted/50 px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:self-auto"
          >
            Docs home
            <IconArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </article>
      <TableOfContents />
    </div>
  );
}
