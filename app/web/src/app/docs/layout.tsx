import type { Metadata } from "next";
import { DocsShell } from "@/components/docs/docs-shell";

export const metadata: Metadata = {
  title: {
    default: "Backlify Docs",
    template: "%s | Backlify Docs",
  },
  description:
    "Guides for setting up Backlify, running dependable database backups, and recovering with confidence.",
};

export default function DocsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <DocsShell>{children}</DocsShell>;
}
