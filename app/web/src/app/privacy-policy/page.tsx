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
  title: "Privacy Policy | Backlify",
  description:
    "Learn how Backlify collects, uses, stores, and shares information when you use our database backup and recovery service.",
  robots: { index: false, follow: false },
};

const sections: LegalSectionLink[] = [
  { id: "overview", title: "About this policy", icon: "info" },
  { id: "information", title: "Information we collect", icon: "account" },
  { id: "use-and-sharing", title: "Use & sharing", icon: "service" },
  { id: "international", title: "International processing", icon: "availability" },
  { id: "retention-security", title: "Retention & security", icon: "backup" },
  { id: "privacy-rights", title: "Your privacy rights", icon: "liability" },
  { id: "cookies-children", title: "Cookies & children", icon: "service" },
  { id: "changes-contact", title: "Changes & contact", icon: "document" },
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

export default function PrivacyPolicyPage() {
  return (
    <MarketingRailsLayout>
      <SiteHeader containerMaxWidth="1240px" />

      <main id="main-content" className={`${legalStyles.legalPage} legal-page w-full`}>
        <header className="mx-auto w-full max-w-[1200px] border-b border-border/70 px-5 pb-8 pt-9 sm:px-8 sm:pb-10 sm:pt-12 lg:px-12">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Legal
          </p>
          <h1 className="mt-3 font-sans text-3xl font-normal tracking-tight text-foreground sm:text-[40px] sm:leading-[1.2]">
            Privacy Policy
          </h1>
        </header>

        <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 border-b border-border/70 lg:min-h-[780px] lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside
            data-legal-toc
            className="sticky top-[65px] z-40 border-b border-border/70 bg-background px-5 py-5 sm:px-8 lg:static lg:z-auto lg:border-b-0 lg:border-r lg:bg-transparent lg:px-5 lg:py-8"
          >
            <h2 className="mb-4 px-2.5 font-sans text-sm font-medium text-foreground sm:text-base">
              Table of Contents
            </h2>
            <div
              className={`${legalStyles.scrollContainer} overflow-x-auto pb-1 lg:sticky lg:top-[88px] lg:max-h-[calc(100svh-112px)] lg:overflow-y-auto`}
            >
              <div className="min-w-max lg:min-w-0">
                <LegalTableOfContents sections={sections} />
              </div>
            </div>
          </aside>

          <article className="min-w-0 max-w-[900px] px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-10">
            <LegalSection id="overview" title="About this policy">
              <p>
                This Privacy Policy explains how Backlify collects, uses, stores,
                and shares information when you visit our website, create an
                account, or use our database backup and recovery services (the
                &quot;Service&quot;).
              </p>
              <p>
                Backlify serves customers in Nigeria and other countries. The
                privacy laws that apply and the rights available to you may
                depend on where you live and how you use the Service.
              </p>
              <p>
                Some provider-specific details, including processing locations
                and retention periods, depend on the services and settings in
                use and are still being confirmed. We will update this policy as
                those details are verified.
              </p>
            </LegalSection>

            <LegalSection id="information" title="Information we collect">
              <p>
                The information we collect depends on the features you use. It
                may include:
              </p>
              <LegalSubsection id="account-information" title="Account and authentication">
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>Name, email address, profile image, and account identifiers.</li>
                  <li>
                    Sign-in information such as a password hash, email
                    verification status, one-time verification codes, or
                    information returned by a sign-in provider.
                  </li>
                  <li>
                    Session and security information used to authenticate
                    requests and protect accounts.
                  </li>
                </ul>
                <p>
                  Depending on what is enabled, you may sign in by email and a
                  one-time code, with a password, or through a supported
                  third-party provider such as Google or GitHub.
                </p>
              </LegalSubsection>
              <LegalSubsection id="project-information" title="Organizations and projects">
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>
                    Organization names, slugs, member names and email
                    addresses, roles, invitations, and membership dates.
                  </li>
                  <li>
                    Project names, environments, database engines, schedules,
                    time zones, retention settings, alert preferences, and
                    webhook configuration.
                  </li>
                  <li>
                    Database connection details and customer-storage
                    configuration, including credentials needed to perform
                    backups or restores.
                  </li>
                </ul>
                <p>
                  We use encryption to protect certain stored secrets, such as
                  some project connection details and customer-storage keys.
                  Protection can vary by data type; not every account, project,
                  or job record is encrypted in the same way.
                </p>
              </LegalSubsection>
              <LegalSubsection id="backup-information" title="Backups and technical information">
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>
                    Backup and restore job status, timestamps, trigger type,
                    file size, storage location, and operational error or
                    diagnostic information.
                  </li>
                  <li>
                    Backup files. Depending on the database you connect, a
                    backup may contain personal information or other data from
                    that database. You decide what to back up and are
                    responsible for having authority to do so.
                  </li>
                  <li>
                    API key names, permissions, creation and use times, and
                    token verification material.
                  </li>
                  <li>
                    Technical logs and information needed to operate,
                    troubleshoot, and secure the Service.
                  </li>
                </ul>
              </LegalSubsection>
              <LegalSubsection id="billing-and-communications" title="Billing and communications">
                <p>
                  We may collect plan and subscription details, billing contact
                  information, payment-provider identifiers, transaction
                  status, and invoice information. Payment providers such as
                  Stripe or Paystack process payments; the payment details
                  Backlify receives depend on the provider and payment method.
                </p>
                <p>
                  We also process messages you send to support and service
                  communications such as sign-in codes, security notices, and
                  backup or restore alerts.
                </p>
              </LegalSubsection>
              <LegalSubsection id="website-analytics" title="Website and analytics">
                <p>
                  We use Vercel Analytics on the website. Analytics may process
                  information about visits and interactions, such as page usage
                  and technical request information. The exact information
                  collected, browser technologies used, and retention depend on
                  the deployed configuration and provider.
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="use-and-sharing" title="How we use and share information">
              <LegalSubsection id="how-we-use-information" title="How we use information">
                <p>We use information as needed to:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>Manage accounts, organizations, projects, and team access.</li>
                  <li>
                    Authenticate users and protect the Service against fraud,
                    abuse, and unauthorized access.
                  </li>
                  <li>
                    Connect to databases and storage destinations, run backups
                    and restores, and show job status and history.
                  </li>
                  <li>
                    Apply plan limits, process payments, provide billing
                    support, and maintain transaction records.
                  </li>
                  <li>
                    Send verification codes, service notices, security alerts,
                    and messages you request.
                  </li>
                  <li>
                    Diagnose errors, maintain reliability, and understand
                    website usage through analytics.
                  </li>
                  <li>
                    Respond to requests, enforce our agreements, and comply
                    with legal obligations.
                  </li>
                </ul>
                <p>
                  We do not use database contents in backup files for
                  advertising.
                </p>
              </LegalSubsection>
              <LegalSubsection id="how-we-share-information" title="How we share information">
                <p>
                  We share information as needed to provide and protect the
                  Service, including with:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>
                    <strong className="font-medium text-foreground">
                      Infrastructure providers:
                    </strong>{" "}
                    Neon for database hosting, Upstash for Redis and
                    job-related infrastructure, Cloudflare R2 for managed
                    backup-object storage, and Vercel for application hosting
                    and website analytics.
                  </li>
                  <li>
                    <strong className="font-medium text-foreground">
                      Email provider:
                    </strong>{" "}
                    Resend to deliver verification codes, alerts, and other
                    service communications.
                  </li>
                  <li>
                    <strong className="font-medium text-foreground">
                      Payment providers:
                    </strong>{" "}
                    Stripe and Paystack to process payments and related billing
                    events.
                  </li>
                  <li>
                    <strong className="font-medium text-foreground">
                      Sign-in providers:
                    </strong>{" "}
                    Google or GitHub when you choose one of those sign-in
                    methods.
                  </li>
                  <li>
                    <strong className="font-medium text-foreground">
                      Customer-storage providers:
                    </strong>{" "}
                    the storage provider and account you configure when you
                    bring your own storage.
                  </li>
                  <li>
                    Professional advisers, authorities, or other parties when
                    reasonably necessary to comply with law, protect users or
                    the Service, respond to lawful requests, or establish or
                    defend legal claims.
                  </li>
                  <li>
                    Business successors in connection with a merger,
                    acquisition, financing, or transfer of the Service, subject
                    to appropriate protections and applicable law.
                  </li>
                </ul>
                <p>We do not sell personal information.</p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="international" title="International processing">
              <p>
                Our providers may process information in countries other than
                the one where you live. The locations depend on the provider,
                the service configuration, and the support or security
                operations involved. Some infrastructure may be configured in
                Frankfurt, Germany, but this does not mean every processing
                activity takes place only there.
              </p>
              <p>
                Where required by applicable law, we will use appropriate
                safeguards for international transfers of personal
                information.
              </p>
            </LegalSection>

            <LegalSection id="retention-security" title="Retention and security">
              <LegalSubsection id="information-retention" title="How long we keep information">
                <p>
                  We keep information for as long as reasonably needed for the
                  purposes described in this policy, subject to applicable law
                  and the following product behavior:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                  <li>
                    Account, organization, project, and job information is
                    generally kept while the relevant account or project
                    remains active, unless a shorter period applies.
                  </li>
                  <li>
                    Backup files follow the retention mode and limits
                    configured for the project and plan. Check the settings
                    shown in the product for the retention that applies to your
                    project.
                  </li>
                  <li>
                    When a backup, project, organization, or account is
                    deleted, associated backup objects are queued for removal.
                    Removal may take time and can be delayed if a storage
                    provider is unavailable or credentials or permissions are
                    invalid.
                  </li>
                  <li>
                    Limited, redacted job summaries may remain for a
                    configurable period after deletion.
                  </li>
                  <li>
                    We may retain billing, transaction, security, or legal
                    records for longer where required for legal, accounting,
                    fraud-prevention, or dispute-resolution purposes.
                  </li>
                  <li>
                    Analytics and operational logs are retained as needed to
                    operate and secure the Service; applicable periods may
                    depend on the provider.
                  </li>
                </ul>
                <p>
                  Retention settings and periods may change. The settings
                  shown in the product and the applicable plan govern the
                  backup retention configured for your project.
                </p>
              </LegalSubsection>
              <LegalSubsection id="security" title="Security">
                <p>
                  We use technical and organizational measures intended to
                  protect information, including access controls and
                  encryption of certain stored secrets. No method of storage
                  or transmission is completely secure, and we cannot
                  guarantee absolute security.
                </p>
                <p>
                  You are responsible for protecting your sign-in credentials,
                  API keys, database access, and customer-storage credentials.
                  Contact us promptly if you believe an account or credential
                  has been compromised.
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="privacy-rights" title="Your choices and privacy rights">
              <p>
                Depending on your location and applicable law, you may have
                rights to request access to, correction of, deletion of, or a
                copy of your personal information; object to or restrict
                certain processing; or withdraw consent where processing
                relies on consent. You may also have the right to complain to
                a relevant data-protection authority.
              </p>
              <p>
                You can manage some information through your account and
                disconnect third-party sign-in where supported. Available
                controls depend on the features you use.
              </p>
              <p>
                To make a privacy request, contact{" "}
                <Link
                  href="mailto:privacy@mail.backlify.space"
                  className="text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary"
                >
                  privacy@mail.backlify.space
                </Link>
                . We may need to verify your identity and may be unable to
                fulfill a request where an exception applies or where
                retention is required by law.
              </p>
            </LegalSection>

            <LegalSection id="cookies-children" title="Cookies and children's privacy">
              <LegalSubsection id="cookies" title="Cookies and similar technologies">
                <p>
                  The Service uses authentication and session technologies
                  needed to sign in and maintain a secure session. The
                  dashboard also stores a time-zone preference in browser
                  storage. Vercel Analytics may use additional browser
                  technologies depending on its configuration.
                </p>
                <p>
                  The specific technologies, purposes, and retention periods
                  depend on the deployed configuration. We will update this
                  section as those details are confirmed.
                </p>
              </LegalSubsection>
              <LegalSubsection id="childrens-privacy" title="Children's privacy">
                <p>
                  The Service is intended for people using database and backup
                  tools for business or development purposes, not for children.
                  We do not knowingly seek to collect children's personal
                  information.
                </p>
              </LegalSubsection>
            </LegalSection>

            <LegalSection id="changes-contact" title="Changes and contact">
              <LegalSubsection id="policy-changes" title="Changes to this policy">
                <p>
                  We may update this policy as the Service or applicable law
                  changes. We will update the &quot;Last updated&quot; date and
                  provide notice of material changes where required. If
                  renewed consent is required, we will request it.
                </p>
              </LegalSubsection>
              <LegalSubsection id="privacy-contact" title="Contact">
                <p>
                  For privacy questions or requests, contact{" "}
                  <Link
                    href="mailto:privacy@mail.backlify.space"
                    className="text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary"
                  >
                    privacy@mail.backlify.space
                  </Link>
                  . For general support, contact{" "}
                  <Link
                    href="mailto:support@mail.backlify.space"
                    className="text-foreground underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary"
                  >
                    support@mail.backlify.space
                  </Link>
                  .
                </p>
                <p>
                  Backlify is the operator of the Service. Our legal entity
                  name and postal address will be added once confirmed.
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
