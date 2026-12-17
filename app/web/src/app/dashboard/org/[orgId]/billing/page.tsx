import { redirect } from "next/navigation";
import { OrganizationRepository, ProjectRepository } from "db";
import { requireCurrentUser } from "@/lib/current-user";
import { BillingPageClient } from "@/components/org/billing/billing-page-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Billing & Subscription | Backlify",
  description: "Manage your account subscription, invoices, and billing recipient.",
};

interface Props {
  params: Promise<{ orgId: string }>;
  searchParams: Promise<{ upgrade?: string }>;
}

export default async function OrgBillingPage({ params, searchParams }: Props) {
  const [{ orgId }, query] = await Promise.all([params, searchParams]);
  const user = await requireCurrentUser();

  const org = await OrganizationRepository.getOrganizationById(orgId);
  if (!org) {
    redirect("/dashboard/org");
  }

  // Count active projects in this org
  const orgProjects = (await ProjectRepository.getAllProjects()).filter(
    (p) => p.orgId === orgId
  );
  const billingContext = await OrganizationRepository.getBillingContextForOrganization(orgId);
  const accountProjects = billingContext
    ? await ProjectRepository.getProjectsByOrgIds(billingContext.organizationIds)
    : orgProjects;

  const organizationData = {
    id: org.id,
    name: org.name,
    slug: org.slug,
    plan: billingContext?.isPro ? "pro" : "free",
    billingProvider: billingContext?.subscription.billingProvider || null,
    subscriptionId: billingContext?.subscription.subscriptionId || null,
    customerId: billingContext?.subscription.customerId || null,
    subscriptionStatus: billingContext?.subscription.subscriptionStatus || null,
    subscriptionEndsAt: billingContext?.subscription.subscriptionEndsAt || null,
    billingEmail: billingContext?.subscription.billingEmail || org.billingEmail || null,
    projectsCount: accountProjects.length,
    accountOrganizationsCount: billingContext?.organizationIds.length ?? 1,
    legacySubscriptionCount: billingContext?.legacySubscriptionCount ?? 0,
    canManageBilling: org.userId === user.id,
  };

  const userData = {
    id: user.id,
    name: user.name,
    email: user.email,
  };

  return (
    <main className="flex-1 px-8 lg:px-12 py-8 max-w-[1400px] w-full">
      <BillingPageClient
        organization={organizationData}
        user={userData}
        initialUpgradeOpen={query.upgrade === "true" && org.userId === user.id}
      />
    </main>
  );
}
