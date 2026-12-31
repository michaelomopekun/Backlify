"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  IconBook2,
  IconChevronRight,
  IconCommand,
  IconDatabase,
  IconMenu2,
  IconRestore,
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

const navigation = [
  {
    title: "Start here",
    links: [
      { label: "Getting started", href: "/docs/getting-started", icon: IconBook2 },
    ],
  },
  {
    title: "Backups and recovery",
    links: [
      { label: "Dashboard workflows", href: "/docs#get-dashboard", icon: IconDatabase },
      { label: "Schedules", href: "/docs/getting-started#schedule-a-backup", icon: IconCommand },
      { label: "Restore and recovery", href: "/docs#get-recovery", icon: IconRestore },
    ],
  },
  {
    title: "Automation and operations",
    links: [
      { label: "CLI", href: "/docs#get-cli", icon: IconTerminal2 },
      { label: "Storage and security", href: "/docs#get-security", icon: IconShieldCheck },
      { label: "Troubleshooting", href: "/docs/getting-started#connection-issues", icon: IconSearch },
    ],
  },
];

const searchItems = [
  {
    title: "Getting started",
    description: "Connect a database and create your first backup",
    href: "/docs/getting-started",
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
    href: "/docs/getting-started#automate-with-the-cli",
  },
  {
    title: "Security and credentials",
    description: "Learn how Backlify handles database credentials",
    href: "/docs/getting-started#security",
  },
];

function DocsNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation" className="flex flex-col gap-7">
      <Link
        href="/docs"
        onClick={onNavigate}
        className={cn(
          "flex h-9 items-center gap-2 rounded-lg px-3 text-sm transition-colors hover:bg-muted hover:text-foreground",
          pathname === "/docs"
            ? "bg-muted text-foreground"
            : "text-muted-foreground"
        )}
      >
        <IconBook2 className="size-4" aria-hidden />
        <span>Docs home</span>
      </Link>

      {navigation.map((group) => (
        <div key={group.title} className="flex flex-col gap-2">
          <h2 className="px-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground/70">
            {group.title}
          </h2>
          <div className="flex flex-col gap-1">
            {group.links.map(({ label, href, icon: Icon }) => {
              const active = href === "/docs/getting-started"
                ? pathname === href
                : false;

              return (
                <Link
                  key={label}
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "group flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] transition-colors hover:bg-muted hover:text-foreground",
                    active ? "bg-primary/10 text-primary" : "text-muted-foreground"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      active ? "text-primary" : "text-muted-foreground/75"
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <IconChevronRight
                    className="size-3.5 opacity-0 transition-opacity group-hover:opacity-60"
                    aria-hidden
                  />
                </Link>
              );
            })}
          </div>
        </div>
      ))}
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

      <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-[1600px]">
        <aside className="sticky top-16 hidden h-[calc(100svh-4rem)] w-64 shrink-0 overflow-y-auto border-r border-border px-4 py-8 lg:block">
          <DocsNavigation />
          <div className="mt-10 border-t border-border pt-5">
            <a
              href="https://github.com/michaelomopekun/Backlify"
              target="_blank"
              rel="noreferrer"
              className="flex min-h-9 items-center justify-between rounded-lg px-3 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <span>Contribute on GitHub</span>
              <IconChevronRight className="size-3.5" aria-hidden />
            </a>
          </div>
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
