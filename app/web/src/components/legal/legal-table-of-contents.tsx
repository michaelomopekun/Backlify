"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  IconActivity,
  IconCreditCard,
  IconDatabaseImport,
  IconFileText,
  IconInfoCircle,
  IconScale,
  IconSettings,
  IconUser,
} from "@tabler/icons-react";
import type { Icon } from "@tabler/icons-react";

export type LegalSectionIcon =
  | "info"
  | "account"
  | "service"
  | "backup"
  | "payment"
  | "availability"
  | "liability"
  | "document";

const sectionIcons: Record<LegalSectionIcon, Icon> = {
  info: IconInfoCircle,
  account: IconUser,
  service: IconSettings,
  backup: IconDatabaseImport,
  payment: IconCreditCard,
  availability: IconActivity,
  liability: IconScale,
  document: IconFileText,
};

export interface LegalSectionLink {
  id: string;
  title: string;
  icon: LegalSectionIcon;
}

export function LegalTableOfContents({
  sections,
}: {
  sections: LegalSectionLink[];
}) {
  const [activeSection, setActiveSection] = useState(sections[0]?.id ?? "");
  const links = useRef(new Map<string, HTMLAnchorElement>());

  useEffect(() => {
    const targets = sections
      .map(({ id }) => document.getElementById(id))
      .filter((target): target is HTMLElement => target !== null);

    if (targets.length === 0) return;

    let frame: number | null = null;
    const updateActiveSection = () => {
      frame = null;
      const toc = document.querySelector<HTMLElement>("[data-legal-toc]");
      const activeLine =
        window.innerWidth < 1024
          ? (toc?.getBoundingClientRect().bottom ?? 185) + 64
          : 120;
      let activeTarget = targets[0];

      for (const target of targets) {
        if (target.getBoundingClientRect().top > activeLine) break;
        activeTarget = target;
      }

      setActiveSection(activeTarget.id);
    };
    const scheduleUpdate = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(updateActiveSection);
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [sections]);

  useEffect(() => {
    links.current.get(activeSection)?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [activeSection]);

  return (
    <nav aria-label="Table of contents" className="flex flex-row gap-1 lg:flex-col">
      {sections.map((section) => {
        const isActive = activeSection === section.id;
        const Icon = sectionIcons[section.icon];
        return (
          <Link
            key={section.id}
            href={`#${section.id}`}
            ref={(element) => {
              if (element) {
                links.current.set(section.id, element);
              } else {
                links.current.delete(section.id);
              }
            }}
            aria-current={isActive ? "location" : undefined}
            onClick={() => setActiveSection(section.id)}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2.5 rounded-lg border px-2.5 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              isActive
                ? "border-2 border-primary/80 bg-primary font-medium text-primary-foreground"
                : "border-transparent text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"
            }`}
          >
            <Icon
              aria-hidden="true"
              className="size-4 shrink-0"
              stroke={1.75}
            />
            <span className="truncate">{section.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
