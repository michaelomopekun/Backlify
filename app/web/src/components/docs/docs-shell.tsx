"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconBook2,
  IconChevronRight,
  IconCloud,
  IconCommand,
  IconDatabase,
  IconMenu2,
  IconSearch,
  IconShieldCheck,
  IconTerminal2,
} from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type DocsNavLink = {
  label: string;
  href: string;
  external?: boolean;
};

type DocsNavCategory = {
  title: string;
  icon: typeof IconBook2;
  links: DocsNavLink[];
};

const navigation: DocsNavCategory[] = [
  {
    title: "Getting started",
    icon: IconBook2,
    links: [
      { label: "Quickstart", href: "/docs/getting-started#quickstart" },
      {
        label: "Connect a database",
        href: "/docs/getting-started#connect-your-database",
      },
      {
        label: "Create a backup",
        href: "/docs/getting-started#create-your-first-backup",
      },
      { label: "Restore a backup", href: "/docs/getting-started#restore-a-backup" },
    ],
  },
  {
    title: "Dashboard",
    icon: IconDatabase,
    links: [
      { label: "Projects", href: "/docs/dashboard#projects" },
      { label: "Backup jobs", href: "/docs/dashboard#backup-jobs" },
      { label: "Schedules", href: "/docs/dashboard#schedules" },
      { label: "Restores", href: "/docs/dashboard#restores" },
      { label: "Recovery drills", href: "/docs/dashboard#recovery-drills" },
      {
        label: "Organizations and teams",
        href: "/docs/dashboard#organizations-and-teams",
      },
    ],
  },
  {
    title: "CLI",
    icon: IconTerminal2,
    links: [
      {
        label: "Installation and authentication",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
        external: true,
      },
      {
        label: "Commands",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
        external: true,
      },
      {
        label: "Guarded migrations",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
        external: true,
      },
      {
        label: "Recovery drills and schedules",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
        external: true,
      },
    ],
  },
  {
    title: "MCP",
    icon: IconCommand,
    links: [
      {
        label: "Setup and available tools",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/mcp/README.md",
        external: true,
      },
    ],
  },
  {
    title: "Storage",
    icon: IconCloud,
    links: [
      {
        label: "Storage providers and local backups",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
        external: true,
      },
    ],
  },
  {
    title: "Security",
    icon: IconShieldCheck,
    links: [
      { label: "Credentials", href: "/docs/getting-started#connect-your-database" },
      {
        label: "Encryption and TLS",
        href: "https://github.com/michaelomopekun/Backlify/blob/main/package/cli/README.md",
        external: true,
      },
    ],
  },
];

const searchItems = [
  {
    title: "Projects",
    description: "Organize database connections in dashboard projects",
    href: "/docs/dashboard#projects",
  },
  {
    title: "Backup jobs",
    description: "Run an on-demand backup and review backup jobs",
    href: "/docs/dashboard#backup-jobs",
  },
  {
    title: "Schedules",
    description: "Create and manage recurring backup schedules",
    href: "/docs/dashboard#schedules",
  },
  {
    title: "Restores",
    description: "Restore an available backup to a PostgreSQL target",
    href: "/docs/dashboard#restores",
  },
  {
    title: "Recovery drills",
    description: "Test recovery in an isolated temporary sandbox",
    href: "/docs/dashboard#recovery-drills",
  },
  {
    title: "Organizations and teams",
    description: "Review team roles and invite organization members",
    href: "/docs/dashboard#organizations-and-teams",
  },
  {
    title: "Quickstart",
    description: "Go from account setup to your first completed backup",
    href: "/docs/getting-started#quickstart",
  },
  {
    title: "Connect your database",
    description: "Add a project and verify its connection",
    href: "/docs/getting-started#connect-your-database",
  },
  {
    title: "Create your first backup",
    description: "Run and monitor an on-demand backup",
    href: "/docs/getting-started#create-your-first-backup",
  },
  {
    title: "Restore a backup",
    description: "Find the restore workflow and recovery guidance",
    href: "/docs/getting-started#restore-a-backup",
  },
  {
    title: "Backlify CLI",
    description: "Use Backlify from your terminal",
    href: "/docs#get-cli",
  },
  {
    title: "Security and credentials",
    description: "Learn how Backlify handles database credentials",
    href: "/docs#get-security",
  },
];

function DocsNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  return (
    <nav aria-label="Documentation" className="flex flex-col gap-1">
      {navigation.map(({ title, icon: Icon, links }) => {
        const expanded = expandedCategory === title;

        return (
          <div key={title}>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() =>
                setExpandedCategory(expanded ? null : title)
              }
              className={cn(
                "flex h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] transition-colors hover:bg-muted hover:text-foreground",
                expanded ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{title}</span>
              <IconChevronRight
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out",
                  expanded && "rotate-90"
                )}
                aria-hidden
              />
            </button>
            {expanded && (
              <div className="ml-3 flex flex-col border-l border-border py-1 pl-4">
                {links.map(({ label, href, external }) => {
                  const linkProps = {
                    className:
                      "flex min-h-9 cursor-pointer items-center rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                    onClick: onNavigate,
                  };

                  return external ? (
                    <a
                      key={label}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      {...linkProps}
                    >
                      {label}
                    </a>
                  ) : (
                    <Link key={label} href={href} {...linkProps}>
                      {label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function DocsShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }

    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  function navigateTo(href: string) {
    setSearchOpen(false);
    router.push(href);
  }

  return (
    <div data-surface="product" className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-40 h-16 border-b border-border bg-background/95 backdrop-blur">
        <div className="grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6 lg:grid-cols-[256px_minmax(0,1fr)_auto] lg:px-0">
          <div className="flex h-full min-w-0 items-center gap-2 lg:border-r lg:border-border lg:px-6">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Open documentation navigation"
                  className="shrink-0 cursor-pointer lg:hidden"
                >
                  <IconMenu2 aria-hidden />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(20rem,85vw)] gap-0 p-0">
                <SheetHeader className="border-b border-border px-5 py-4">
                  <SheetTitle>Documentation</SheetTitle>
                  <SheetDescription>
                    Browse guides for setting up and using Backlify.
                  </SheetDescription>
                </SheetHeader>
                <div className="overflow-y-auto p-4">
                  <DocsNavigation onNavigate={() => setMobileNavOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>

            <Link
              href="/docs"
              aria-label="Backlify Docs home"
              className="flex min-w-0 items-center gap-2"
            >
              <Image
                src="/backlify-logo.svg"
                alt=""
                width={25}
                height={25}
                className="size-[25px] shrink-0 object-contain"
                priority
              />
              <span className="truncate font-mono text-[15px] font-semibold tracking-tight">
                Backlify <span className="text-primary">Docs</span>
              </span>
            </Link>
          </div>

          <div className="flex min-w-0 justify-center">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-10 w-full max-w-[360px] cursor-pointer items-center gap-3 rounded-xl border border-border bg-muted/50 px-3 text-left text-sm text-muted-foreground transition-colors hover:border-border-strong hover:bg-muted sm:px-4"
              aria-label="Search documentation"
            >
              <IconSearch className="size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">Search the docs</span>
              <kbd className="hidden rounded-md border border-border px-1.5 py-0.5 font-sans text-[10px] text-muted-foreground sm:inline">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center justify-end gap-2 sm:gap-2.5 lg:px-6">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden cursor-pointer rounded-lg border-border bg-muted/50 sm:inline-flex"
            >
              <Link href="/login">Sign in</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="h-9 cursor-pointer rounded-lg border border-primary/70 px-3 font-semibold"
            >
              <Link href="/signup">Start free</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100svh-4rem)]">
        <aside className="sticky top-16 hidden h-[calc(100svh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-border px-4 py-7 lg:block">
          <DocsNavigation />
        </aside>

        <div className="min-w-0 flex-1">{children}</div>
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="top-[20%] max-w-xl translate-y-0 overflow-hidden rounded-xl border-border bg-card p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Search documentation</DialogTitle>
            <DialogDescription>
              Search Backlify setup guides, workflows, and CLI documentation.
            </DialogDescription>
          </DialogHeader>
          <Command className="rounded-xl bg-card">
            <CommandInput
              placeholder="Search guides and topics..."
              aria-label="Search guides and topics"
              className="h-12"
            />
            <CommandList className="max-h-[min(60vh,420px)] p-2">
              <CommandEmpty>No matching guides found.</CommandEmpty>
              <CommandGroup heading="Guides">
                {searchItems.map((item) => (
                  <CommandItem
                    key={item.title}
                    value={`${item.title} ${item.description}`}
                    onSelect={() => navigateTo(item.href)}
                    className="min-h-12 cursor-pointer px-3 py-2"
                  >
                    <IconBook2 className="size-4 text-muted-foreground" aria-hidden />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span>{item.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {item.description}
                      </span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </div>
  );
}
