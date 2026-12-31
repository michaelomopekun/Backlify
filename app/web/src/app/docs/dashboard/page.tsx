import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";

export const metadata: Metadata = {
  title: "Dashboard guides",
  description:
    "Learn how to manage projects, backups, schedules, restores, recovery drills, and team access in the Backlify dashboard.",
};

const sections = [
  { id: "projects", title: "Projects" },
  { id: "backup-jobs", title: "Backup jobs" },
  { id: "schedules", title: "Schedules" },
  { id: "restores", title: "Restores" },
  { id: "recovery-drills", title: "Recovery drills" },
  { id: "organizations-and-teams", title: "Organizations and teams" },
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
          {sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="text-xs leading-5 text-muted-foreground transition-colors hover:text-foreground"
              >
                {section.title}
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
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  intro,
  children,
}: {
  id: string;
  title: string;
  image: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border pt-8">
      <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        {title}
      </h2>
      <div className="mt-3 flex flex-col gap-4 text-sm leading-7 text-muted-foreground">
        <p>{intro}</p>
        <figure className="mx-auto flex w-full max-w-[640px] flex-col gap-2">
          <Image
            alt={imageAlt}
            className="h-auto w-full rounded-lg border border-border bg-muted"
            height={imageHeight}
            sizes="(max-width: 768px) 100vw, 760px"
            src={image}
            width={imageWidth}
          />
          <figcaption className="text-xs leading-5 text-muted-foreground">
            Dashboard example. Names, hosts, and account details are anonymized.
          </figcaption>
        </figure>
        {children}
      </div>
    </section>
  );
}

const textLinkClass =
  "cursor-pointer text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary";

export default function DashboardDocsPage() {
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
              Product guides
            </p>
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
              Using the dashboard
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              Manage PostgreSQL projects and the backup, schedule, and recovery
              workflows attached to them.
            </p>
          </div>
        </div>

        <ArticleSection
          id="projects"
          title="Projects"
          image="/docs/dashboard/projects.png"
          imageAlt="Organization projects page showing anonymized PostgreSQL projects"
          imageWidth={1700}
          imageHeight={861}
          intro="A project groups a database connection with its backups, schedules, restores, and settings. Projects belong to an organization."
        >
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>Open Projects from the organization sidebar to see your databases.</li>
            <li>
              Select <strong className="font-medium text-foreground">New project</strong>{" "}
              to connect another database. Enter a recognizable name and provide
              its connection details.
            </li>
            <li>
              Open a project to manage its backups, schedules, restores, and
              project settings.
            </li>
          </ol>
          <p>
            For the connection setup steps, see{" "}
            <Link href="/docs/getting-started#connect-your-database" className={textLinkClass}>
              Connect a database
            </Link>
            .
          </p>
        </ArticleSection>

        <ArticleSection
          id="backup-jobs"
          title="Backup jobs"
          image="/docs/dashboard/backups.png"
          imageAlt="Manual backup panel with anonymized project details"
          imageWidth={634}
          imageHeight={1038}
          intro="Open a project and select Backups to start an on-demand backup or review backups created by a schedule."
        >
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>
              Select <strong className="font-medium text-foreground">Trigger Manual Backup</strong>{" "}
              to start an on-demand backup.
            </li>
            <li>
              Review each job&apos;s time, type, size, status, and duration in
              the backup list.
            </li>
            <li>
              Open a backup&apos;s actions to view its live console and logs,
              download its dump, restore it, or delete it.
            </li>
          </ol>
          <p>
            Only completed, available backups can be downloaded or restored. A
            purged backup is no longer available for either action.
          </p>
        </ArticleSection>

        <ArticleSection
          id="schedules"
          title="Schedules"
          image="/docs/dashboard/schedules.png"
          imageAlt="Schedule editor showing anonymized frequency options"
          imageWidth={679}
          imageHeight={1038}
          intro="Schedules run backups automatically at a recurring cadence. Open a project's Schedules page and select New Schedule to create one."
        >
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>Choose a frequency and review its readable schedule preview.</li>
            <li>Save the schedule to add it to the project.</li>
            <li>
              Use its actions to run it now, pause or resume it, edit it, or
              delete it.
            </li>
          </ol>
          <p>
            Available frequencies and schedule limits depend on your plan. The
            schedule editor shows the options available to your organization.
          </p>
        </ArticleSection>

        <ArticleSection
          id="restores"
          title="Restores"
          image="/docs/dashboard/restores.png"
          imageAlt="Restore panel showing an anonymized source and target form"
          imageWidth={768}
          imageHeight={1016}
          intro="A restore writes a completed backup into a target PostgreSQL database. Only completed, unpruned backups are available as sources."
        >
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>
              Open a project&apos;s Restores page and select{" "}
              <strong className="font-medium text-foreground">New Restore</strong>.
            </li>
            <li>Choose an available source backup and enter the target database URI.</li>
            <li>
              Review the target carefully, type{" "}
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
            Use a database you are prepared to overwrite, and check its URI
            before confirming.
          </div>
        </ArticleSection>

        <ArticleSection
          id="recovery-drills"
          title="Recovery drills"
          image="/docs/dashboard/recovery-drill.png"
          imageAlt="Disaster recovery dry-run panel with anonymized project details"
          imageWidth={768}
          imageHeight={1016}
          intro="A DR Drill (Dry Run) checks whether a backup can be restored without writing to your production database."
        >
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>
              Open a project&apos;s Restores page and select{" "}
              <strong className="font-medium text-foreground">Run DR Drill</strong>.
            </li>
            <li>Select a completed backup and start the dry run.</li>
            <li>
              Backlify restores it in an isolated temporary sandbox, verifies
              the result, and removes the sandbox when the drill finishes.
            </li>
            <li>Review the drill result to confirm the backup can be recovered.</li>
          </ol>
          <p>
            The Free plan includes one simulated drill per calendar month. Pro
            supports unlimited manual drills.
          </p>
        </ArticleSection>

        <ArticleSection
          id="organizations-and-teams"
          title="Organizations and teams"
          image="/docs/dashboard/team.png"
          imageAlt="Team invitation dialog with anonymized member details"
          imageWidth={618}
          imageHeight={589}
          intro="Organizations group projects and members. Use the organization sidebar to open Projects, Team, Billing, or Organization Settings."
        >
          <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary">
            <li>Open Team to review organization members and their roles.</li>
            <li>
              On eligible plans, select <strong className="font-medium text-foreground">Invite members</strong>{" "}
              and assign an Administrator or Member role.
            </li>
            <li>
              Keep at least one Owner in the organization. The Free plan is
              limited to one seat; inviting additional members requires Pro.
            </li>
          </ol>
        </ArticleSection>

        <div className="border-t border-border pt-6">
          <p className="text-sm leading-6 text-muted-foreground">
            New to Backlify? Follow the{" "}
            <Link href="/docs/getting-started" className={textLinkClass}>
              Getting started guide
            </Link>{" "}
            to connect a database, create a backup, and practice a restore.
          </p>
        </div>
      </article>
      <TableOfContents />
    </div>
  );
}
