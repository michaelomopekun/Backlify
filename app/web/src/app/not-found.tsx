import Image from "next/image";
import Link from "next/link";
import { IconArrowLeft } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div data-surface="product" className="min-h-screen bg-background text-foreground">
      <header className="relative z-10 flex h-12 items-center border-b border-border/80 bg-background px-4">
        <nav aria-label="Backlify" className="flex items-center gap-2">
          <Link href="/dashboard/org" aria-label="Backlify home" className="flex items-center">
            <Image
              src="/backlify-logo.svg"
              alt="Backlify"
              width={28}
              height={28}
              className="size-7 object-contain"
            />
          </Link>
          <span aria-hidden="true" className="text-sm font-light text-muted-foreground/40">
            /
          </span>
          <Link
            href="/dashboard/org"
            className="text-xs font-medium text-foreground transition-colors hover:text-foreground/80"
          >
            Organizations
          </Link>
        </nav>
      </header>

      <main className="relative isolate min-h-[calc(100svh-3rem)] overflow-hidden bg-background">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-[15%] select-none overflow-hidden bg-gradient-to-b from-foreground/[0.01] to-foreground/[0.0] bg-clip-text text-center font-pixeloid text-[clamp(12rem,43vw,75rem)] font-normal leading-[1.45] text-transparent max-sm:left-1/2 max-sm:right-auto max-sm:top-[13%] max-sm:w-max max-sm:-translate-x-1/2 max-sm:scale-x-[0.78] max-sm:scale-y-[1.35] max-sm:text-[clamp(16rem,78vw,20rem)] max-sm:from-foreground/[0.08] max-sm:to-foreground/[0.01]"
        >
          404
        </span>

        <section
          aria-labelledby="not-found-title"
          className="absolute left-1/2 top-[60%] flex w-full -translate-x-1/2 -translate-y-1/2 flex-col items-center px-4 text-center max-sm:top-[55%]"
        >
          <h1
            id="not-found-title"
            className="font-pixeloid text-[clamp(1rem,1.7vw,3rem)] font-normal leading-[1.45] text-foreground"
          >
            We have a problem
          </h1>

          <p className="mt-3 max-w-4xl text-base leading-[1.45] text-muted-foreground sm:leading-6 max-sm:max-w-[296px]">
            You&apos;ve drifted into uncharted cosmos. 
            This page doesn&apos;t exist.
            {/* , got
            sucked into a black hole, or the aliens took it. We&apos;re not sure which. */}
          </p>

          <Button
            asChild
            className="mt-7 h-11 min-w-48 gap-2 rounded-lg border-2 border-primary/60 bg-primary px-4 text-base font-semibold text-primary-foreground transition-[transform,background-color,border-color] duration-150 ease-out hover:bg-primary/90 active:scale-[0.97] max-sm:h-[34px] max-sm:min-w-[140px] max-sm:gap-[10px] max-sm:rounded-[12px] max-sm:px-[11px] max-sm:text-xs"
          >
            <Link href="/dashboard/org">
              <IconArrowLeft aria-hidden="true" data-icon="inline-start" />
              To dashboard
            </Link>
          </Button>
        </section>
      </main>
    </div>
  );
}
