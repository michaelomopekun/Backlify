import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { CtaSection } from "@/components/marketing/cta-section";
import { MarketingRailsLayout } from "@/components/marketing/layout-rails";
import { SecurityTrustStrip } from "@/components/marketing/security-trust-strip";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import legalStyles from "@/components/legal/legal-table-of-contents.module.css";
import {
  LegalTableOfContents,
  type LegalSectionLink,
} from "@/components/legal/legal-table-of-contents";

export const metadata: Metadata = {
  title: "Terms of Service | Backlify",
  description: "Terms that govern your use of Backlify's database backup and recovery service.",
  robots: { index: false, follow: false },
};

const sections: LegalSectionLink[] = [
  { id: "agreement", title: "Introduction", icon: "info" },
  { id: "accounts", title: "Your account", icon: "account" },
  { id: "service", title: "Using Backlify", icon: "service" },
  { id: "your-data", title: "Data & backups", icon: "backup" },
  { id: "billing", title: "Plans & payments", icon: "payment" },
  { id: "availability", title: "Availability & ending service", icon: "availability" },
  { id: "liability", title: "Liability & indemnity", icon: "liability" },
  { id: "governing-law", title: "Legal details", icon: "document" },
];

function LegalSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-48 py-8 first:pt-0 sm:py-10 lg:scroll-mt-28"
    >
      <h2
        id={`${id}-heading`}
        className="font-sans text-lg font-semibold tracking-tight text-foreground sm:text-xl"
      >
        {title}
      </h2>
      <div className="mt-4 flex flex-col gap-4 text-sm leading-7 text-foreground/75 sm:text-[15px]">
        {children}
      </div>
    </section>
  );
}

function LegalSubsection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div id={id} className="scroll-mt-48 flex flex-col gap-3 lg:scroll-mt-28">
      <h3 className="font-sans text-base font-medium tracking-tight text-foreground">
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function TermsOfServicePage() {
  return (
    <MarketingRailsLayout>
      <SiteHeader containerMaxWidth="1240px" />

      <main id="main-content" className={`${legalStyles.legalPage} legal-page w-full`}>
        <header className="mx-auto w-full max-w-[1200px] border-b border-border/70 px-5 pb-8 pt-9 sm:px-8 sm:pb-10 sm:pt-12 lg:px-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Legal
          </p>
          <h1 className="mt-3 font-sans text-3xl font-normal tracking-tight text-foreground sm:text-[40px] sm:leading-[1.2]">
            Terms of Service
          </h1>
          {/* <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground">
            <span>Effective date: pending review</span>
            <span aria-hidden="true" className="text-border-strong">/</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-primary">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
              Draft
            </span>
          </div> */}
        </header>

        <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 border-b border-border/70 lg:min-h-[780px] lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside data-legal-toc className="sticky top-[65px] z-40 border-b border-border/70 bg-background px-5 py-5 sm:px-8 lg:static lg:z-auto lg:border-b-0 lg:border-r lg:bg-transparent lg:px-5 lg:py-8">
            <h2 className="mb-4 px-2.5 font-sans text-sm font-medium text-foreground sm:text-base">
              Table of Contents
            </h2>
            <div className={`${legalStyles.scrollContainer} overflow-x-auto pb-1 lg:sticky lg:top-[88px] lg:max-h-[calc(100svh-112px)] lg:overflow-y-auto`}>
              <div className="min-w-max lg:min-w-0">
                <LegalTableOfContents sections={sections} />
              </div>
            </div>
          </aside>

          <article className="min-w-0 max-w-[900px] px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-10">
            {/* <div className="mb-8 border border-primary/25 bg-primary/[0.06] px-4 py-3.5 text-xs leading-5 text-foreground/75 sm:px-5">
              <span className="font-semibold text-primary">Draft for review.</span>{" "}
              These Terms are not final. Legal details and deployment behavior must be confirmed before publication.
            </div> */}

            <LegalSection id="agreement" title="Introduction">
              <p>
                These Terms explain the rules for using Backlify&apos;s database backup and recovery service, and what you can expect from us. By creating an account or using the Service, you agree to these Terms.
              </p>
            </LegalSection>

            <LegalSection id="accounts" title="Your account">
              <p>
                Provide accurate account information and keep your sign-in credentials and API keys secure. You are responsible for activity under your account and should contact us promptly if you suspect unauthorized access.
              </p>
              <p>
                If you use Backlify for a company or organization, you confirm that you have authority to accept these Terms on its behalf. Organization owners are responsible for members, roles, and access to connected databases and storage.
              </p>
              <p>
                Account deletion may be blocked while an organization you own has other members. Transfer ownership or remove those members before requesting deletion.
              </p>
            </LegalSection>

            <LegalSection id="service" title="Using Backlify">
              <LegalSubsection id="service-details" title="The service">
                <p>
                  Backlify provides tools to configure and schedule database backups, store backup files, inspect job history, and restore data. Features and limits depend on your plan, configuration, and the integrations you use.
                </p>
                <p>
                  Backlify is a recovery tool, not a guarantee that every backup will complete or every restore will succeed. Check backup status, test restores, and maintain any additional recovery copies your needs require.
                </p>
              </LegalSubsection>
              <LegalSubsection id="acceptable-use" title="Acceptable use">
                <p>You may not use the Service to:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>Access a database, storage destination, account, or system without authorization.</li>
                  <li>Violate law, infringe another person&apos;s rights, distribute malware, or interfere with another person&apos;s systems or use of the Service.</li>
                  <li>Disrupt, overload, or bypass the Service&apos;s security or usage limits.</li>
                  <li>Submit data you have no right to process or resell access except as permitted by your plan or a separate written agreement.</li>
                </ul>
                <p>
                  We may investigate suspected misuse and take reasonable steps to protect users, the Service, and third parties.
                </p>
              </LegalSubsection>
              <LegalSubsection id="intellectual-property" title="Intellectual property">
                <p>
                  Backlify and its licensors retain their rights in the Service, software, branding, and related materials. While your account is active and in good standing, you may use the Service for its intended purpose under these Terms.
                </p>
                <p>
                  You authorize Backlify to host, process, and transmit your content only as needed to provide the Service.
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="your-data" title="Data & backups">
              <LegalSubsection id="data-responsibilities" title="Your data and responsibilities">
                <p>
                  You retain your rights to the data you connect to or submit through the Service. You authorize Backlify and its service providers to process it as needed to provide, secure, and support the Service.
                </p>
                <p>You are responsible for:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>Having the rights and permissions needed to back up and restore your databases.</li>
                  <li>Providing valid database and storage credentials and maintaining required access and encryption keys.</li>
                  <li>Choosing schedules and retention settings that meet your requirements.</li>
                  <li>Verifying that backups can be restored and that restored data is usable.</li>
                  <li>Complying with applicable laws, privacy obligations, and third-party terms.</li>
                </ul>
              </LegalSubsection>
              <LegalSubsection id="backups" title="Backups, retention, and deletion">
                <p>
                  Backup retention follows the project settings, plan limits, and the retention mode configured for Backlify. Retention may be measured in calendar days or snapshot count. Pro plans may include optional weekly or monthly rollups, subject to the settings and limits shown in the product.
                </p>
                <p>
                  The current intended defaults are 7 days for Free and 30 days for Pro when calendar-day retention is configured. These values may change and should be verified in the product before relying on them.
                </p>
                <p>
                  When you delete a backup, project, organization, or account, associated backup objects are queued for removal. Our current operational target is to complete removal within 15 days. If deletion cannot be confirmed, retries may continue until it is confirmed. The target is not a guarantee, particularly when customer-managed storage is unavailable or credentials or permissions are invalid.
                </p>
                <p>
                  Limited, redacted job summaries may remain after deletion for a configurable period, currently intended to default to 90 days. Certain billing, accounting, security, or legal records may be retained longer where required.
                </p>
              </LegalSubsection>
              <LegalSubsection id="storage" title="Customer storage and third-party providers">
                <p>
                  If you connect storage that you control, you authorize Backlify to use the credentials and permissions you provide to store, retrieve, and delete backup objects. You are responsible for keeping that storage available and its credentials and permissions current.
                </p>
                <p>
                  Backlify relies on third-party infrastructure and payment providers. Their services may be subject to separate terms. Their use of personal information is described in Backlify&apos;s separate{" "}
                  <Link
                    href="/privacy-policy"
                    className="text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary"
                  >
                    Privacy Policy
                  </Link>
                  .
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="billing" title="Plans & payments">
              <p>
                Some features require a paid plan. The price, billing interval, included limits, taxes, and renewal terms will be shown before purchase or in your order confirmation.
              </p>
              <p>
                Payment, renewal, cancellation, and refund details depend on the checkout and payment method used. Review those details before completing a purchase. This section must be finalized against Backlify&apos;s live billing flows before these Terms are published.
              </p>
            </LegalSection>

            <LegalSection id="availability" title="Availability & ending service">
              <LegalSubsection id="service-availability" title="Availability and changes">
                <p>
                  We work to keep the Service available but do not promise uninterrupted or error-free operation unless a separate written service-level agreement applies. Maintenance, provider outages, network failures, and events outside our reasonable control may affect availability.
                </p>
                <p>
                  We may change or discontinue features. Where a change materially affects paid use, we will provide notice where reasonably practicable and as required by law.
                </p>
              </LegalSubsection>
              <LegalSubsection id="suspension" title="Suspension and termination">
                <p>
                  You may stop using the Service and request account deletion through available account controls or by contacting support.
                </p>
                <p>
                  We may restrict or suspend access when reasonably necessary to address a security risk, suspected misuse, non-payment, legal requirement, or material breach. Where practical, we will provide notice and an opportunity to address the issue.
                </p>
                <p>
                  After termination, access may end. Backup retention and deletion will follow the settings and applicable plan, subject to the deletion process described above.
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="liability" title="Liability & indemnity">
              <LegalSubsection id="liability-details" title="Disclaimers and limitation of liability">
                <p>
                  To the extent permitted by applicable law, the Service is provided without warranties beyond those that cannot legally be excluded. Backlify does not warrant that every backup will complete, always be available, or restore exactly as you require.
                </p>
                <p>
                  Nothing in these Terms excludes or limits liability that cannot legally be excluded or limited. The final exclusions and any liability cap require review under the governing law selected for these Terms.
                </p>
              </LegalSubsection>
              <LegalSubsection id="indemnity" title="Indemnity">
                <p>
                  Any indemnity obligations must be finalized after legal review, including their scope, exceptions, notice requirements, and defense process. This section is not final and should not be relied on until that review is complete.
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="governing-law" title="Legal details">
              <LegalSubsection id="law-and-disputes" title="Governing law and disputes">
                <p>
                  The governing law and dispute venue for these Terms have not yet been selected. This section must be completed and reviewed before publication; no jurisdiction is implied by this draft.
                </p>
              </LegalSubsection>
              <LegalSubsection id="updates" title="Changes to these Terms">
                <p>
                  We may update these Terms as the Service or applicable law changes. We will update the effective date and provide notice of material changes where required. If renewed acceptance is required, we will ask you to accept the updated Terms.
                </p>
                <p>
                  If a provision is found unenforceable, the remaining provisions continue to apply to the extent permitted by law.
                </p>
              </LegalSubsection>
              <LegalSubsection id="contact" title="Contact">
                <p>
                  For questions about these Terms, contact{" "}
                  <Link
                    href="mailto:support@mail.backlify.space"
                    className="text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary"
                  >
                    support@mail.backlify.space
                  </Link>
                  .
                  {/* Backlify&apos;s full legal entity name and postal address will be added before publication. */}
                </p>
              </LegalSubsection>
            </LegalSection>
          </article>
        </div>
      </main>

      <div className="border-t border-border/70">
        <CtaSection />
      </div>
      <div className="border-y border-border/70">
        <SecurityTrustStrip linkHref="/#security-trust" />
      </div>
      <SiteFooter />
    </MarketingRailsLayout>
  );
}
