"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export interface LegalSectionLink {
  id: string;
  title: string;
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

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const firstVisible = visibleSections[0]?.target.id;
        if (firstVisible) setActiveSection(firstVisible);
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0 },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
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
            <span
              aria-hidden="true"
              className={`size-3.5 shrink-0 rounded-full border ${
                isActive ? "border-primary-foreground" : "border-current"
              }`}
            />
            <span className="truncate">{section.title}</span>
          </Link>
        );
      })}
    </nav>
  );
}
