"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { ActionButton } from "@/components/ui/action-button";

export interface CtaSectionProps {
  headline_first_half?: string;
  headline_second_half?: string;
  primaryCtaText?: string;
  primaryCtaHref?: string;
  secondaryCtaText?: string;
  secondaryCtaHref?: string;
  className?: string;
}

export function CtaSection({
  headline_first_half = "Ship in a weekend,",
  headline_second_half = "recover in seconds",
  primaryCtaText = "Start your project",
  primaryCtaHref = "/signup",
  secondaryCtaText = "Request a demo",
  secondaryCtaHref = "mailto:support@mail.backlify.space",
  className,
}: CtaSectionProps) {
  return (
    <section
      id="cta"
      className={cn(
        "relative isolate mx-auto w-full max-w-none px-5 pt-24 pb-44 sm:px-8 sm:pt-32 sm:pb-48 lg:px-12 lg:pt-36 lg:pb-52 select-none",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 h-32 w-full sm:h-40 lg:h-44"
        style={{
          backgroundImage: "url('/api-key-card-dither.svg')",
          backgroundPosition: "center bottom",
          backgroundRepeat: "no-repeat",
          backgroundSize: "100% 100%",
          transform: "translateX(-50%) scaleY(-1)",
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1200px] flex-col items-center justify-center text-center">
        <h2 className="mb-8 font-sans text-3xl leading-[1.18] tracking-[-0.03em] sm:text-4xl lg:text-[42px]">
          <span className="font-normal text-[#8a8f98]">{headline_first_half}</span>{" "}
          <span className="font-medium text-[#f9fafb]">{headline_second_half}</span>
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <ActionButton
            variant="amber"
            size="lg"
            borderRadius="8px"
            fontSize="14px"
            fontWeight="600"
            href={primaryCtaHref}
          >
            {primaryCtaText}
          </ActionButton>

          <ActionButton
            variant="dark"
            size="lg"
            borderRadius="8px"
            fontSize="14px"
            fontWeight="500"
            href={secondaryCtaHref}
          >
            {secondaryCtaText}
          </ActionButton>
        </div>
      </div>
    </section>
  );
}
