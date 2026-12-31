import type { Metadata } from "next";
import Link from "next/link";
import {
  IconArrowRight,
  IconClock,
  IconDatabase,
  IconRestore,
  IconSearch,
  IconShieldCheck,
  IconTerminal2,
} from "@tabler/icons-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Get started with Backlify, create a database backup, and learn how to recover it.",
};

const guides = [
  {
    id: "dashboard",
    icon: IconDatabase,
    title: "Set up from the dashboard",
    description:
      "Connect a database, create a project, and manage backups from your dashboard.",
    href: "/docs/getting-started#connect-your-database",
    label: "Dashboard",
  },
  {
    id: "cli",
    icon: IconTerminal2,
    title: "Automate with the CLI",
    description:
      "Run backups from your terminal, add safety checkpoints, and use Backlify in CI.",
    href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
    label: "CLI",
  },
  {
    id: "recovery",
    icon: IconRestore,
    title: "Restore and verify recovery",
    description:
      "Understand the restore flow and practice recovery with a disaster-recovery drill.",
    href: "/docs/getting-started#restore-a-backup",
    label: "Recovery",
  },
  {
    id: "schedules",
    icon: IconClock,
    title: "Schedule regular backups",
    description:
      "Choose a daily, weekly, or Pro-only hourly schedule when creating a project.",
    href: "/docs/getting-started#connect-your-database",
    label: "Schedules",
  },
  {
    id: "security",
    icon: IconShieldCheck,
    title: "Protect database access",
    description:
      "Keep database connection credentials private when adding a project.",
    href: "/docs/getting-started#connect-your-database",
    label: "Security",
  },
  {
    id: "troubleshooting",
    icon: IconSearch,
    title: "Troubleshoot a connection",
    description:
      "Use the connection check and firewall guidance to resolve reachability issues.",
    href: "/docs/getting-started#connect-your-database",
    label: "Troubleshooting",
  },
];

export default function DocsHomePage() {
  return (
    <main className="px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-12">
        <section aria-labelledby="docs-title" className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-primary">
              Backlify documentation
            </p>
            <h1
              id="docs-title"
              className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[42px]"
            >
              Back up. Restore. Get back to work.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              Guides for setting up Backlify, running dependable database
              backups, and knowing your recovery path.
            </p>
          </div>

          <Link
            href="/docs/getting-started"
            className="group flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-primary/50 bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 ease-out hover:bg-primary/90 active:scale-[0.98]"
          >
            Start the quickstart
            <IconArrowRight
              className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </section>

        <section
          id="getting-started"
          aria-labelledby="quickstart-heading"
          className="scroll-mt-24"
        >
          <div className="mb-5 flex flex-col gap-1.5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Start here
            </p>
            <h2
              id="quickstart-heading"
              className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
            >
              Your first backup, step by step
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Connect a database, run a backup, and learn where restore fits in.
            </p>
          </div>

          <Link
            href="/docs/getting-started"
            className="group block cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Card className="border border-border bg-card transition-[border-color,background-color] duration-150 ease-out group-hover:border-border-strong group-hover:bg-muted/30">
              <CardHeader className="gap-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2">
                    <CardTitle className="text-base font-medium text-foreground sm:text-lg">
                      From connection to recovery
                    </CardTitle>
                    <CardDescription className="max-w-2xl text-sm leading-6">
                      Follow the core workflow in the dashboard, then use the
                      CLI when you want to automate it.
                    </CardDescription>
                  </div>
                  <span className="hidden size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-primary sm:flex">
                    <IconArrowRight className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                  {[
                    { number: "01", label: "Connect a database", icon: IconDatabase },
                    { number: "02", label: "Create a backup", icon: IconClock },
                    { number: "03", label: "Plan your restore", icon: IconRestore },
                  ].map(({ number, label, icon: Icon }) => (
                    <div key={number} className="flex items-center gap-3 py-1">
                      <span className="font-mono text-xs text-primary">{number}</span>
                      <Icon className="size-4 text-muted-foreground" aria-hidden />
                      <span className="text-sm text-foreground/85">{label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Link>
        </section>

        <section
          id="topics"
          aria-labelledby="topics-heading"
          className="scroll-mt-24"
        >
          <div className="mb-5 flex flex-col gap-1.5">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Browse by task
            </p>
            <h2
              id="topics-heading"
              className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl"
            >
              Find the guide you need
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {guides.map(({ id, icon: Icon, title, description, href, label }) => (
              <Link
                key={id}
                id={`get-${id}`}
                href={href}
                className="group cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <Card className="h-full border border-border bg-card transition-[border-color,background-color] duration-150 ease-out group-hover:border-border-strong group-hover:bg-muted/30">
                  <CardHeader className="gap-3">
                    <div className="flex items-center justify-between">
                      <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted text-primary">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                        {label}
                      </span>
                    </div>
                    <CardTitle className="text-sm font-medium text-foreground">
                      {title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-6">
                      {description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        <section
          id="search"
          aria-labelledby="search-heading"
          className="scroll-mt-24 border-t border-border pt-8"
        >
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="flex flex-col gap-2">
              <h2
                id="search-heading"
                className="text-base font-medium text-foreground"
              >
                Looking for a specific answer?
              </h2>
              <p className="max-w-xl text-sm leading-6 text-muted-foreground">
                Use search to find setup steps, backup workflows, CLI commands,
                and recovery guidance.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <kbd className="rounded-md border border-border bg-muted px-2 py-1 font-sans">
                Ctrl K
              </kbd>
              <span>to search</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
