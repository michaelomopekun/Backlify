import { redirect } from "next/navigation";
import { OrganizationRepository, ProjectRepository, BackupRepository } from "db";
import { requireCurrentUser } from "@/lib/current-user";
import { OrgSettingsClient } from "@/components/org/settings/org-settings-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Organization Settings | Backlify",
  description: "Manage organization profile, team members, quotas, and security.",
};

interface Props {
  params: Promise<{ orgId: string }>;
  searchParams: Promise<{ upgrade?: string }>;
}

export default async function OrgSettingsPage({ params, searchParams }: Props) {
  const [{ orgId }, query] = await Promise.all([params, searchParams]);
  const user = await requireCurrentUser();

  let org: {
    id: string;
    name: string;
    slug: string;
    userId: string;
    createdAt: Date;
    updatedAt: Date;
  } | null = null;

  try {
    org = await OrganizationRepository.getOrganizationById(orgId);
  } catch (error) {
    console.error("Failed to load organization settings:", error);
    throw error;
  }

  if (!org) {
    redirect("/dashboard/org");
  }

  const billingContext = await OrganizationRepository.getBillingContextForOrganization(orgId);

  // Compute organization resource stats
  let projectsCount = 0;
  let totalStorageBytes = 0;
  try {
    const allProjects = await ProjectRepository.getAllProjects();
    const accountProjects = billingContext
      ? allProjects.filter((p) => billingContext.organizationIds.includes(p.orgId))
      : allProjects.filter((p) => p.orgId === orgId);
    projectsCount = accountProjects.length;

    const stats = await BackupRepository.getActiveStorageStatsForProjects(accountProjects.map((p) => p.id));
    totalStorageBytes = stats.totalBytes;
  } catch (error) {
    console.error("Failed to load organization usage:", error);
    throw error;
  }

  // Fetch team members
  let members: Awaited<ReturnType<typeof OrganizationRepository.getOrganizationMembers>> = [];
  try {
    members = await OrganizationRepository.getOrganizationMembers(orgId);
    // If no members are recorded yet, seed current user as owner
    if (members.length === 0) {
      const owner = await OrganizationRepository.addMember({
        id: `mem_${org.id.replace("org_", "")}_owner`,
        orgId: org.id,
        userId: user.id,
        email: user.email,
        name: user.name,
        role: "owner",
      });
      members = [owner];
    }
  } catch (error) {
    console.error("Failed to load organization members:", error);
    throw error;
  }

  return (
    <main className="flex-1 px-8 lg:px-12 py-8 max-w-[1400px] w-full">
            <OrgSettingsClient
              organization={{
                id: org.id,
                name: org.name,
                slug: org.slug,
                userId: org.userId,
                plan: billingContext?.isPro ? "pro" : "free",
                billingProvider: billingContext?.subscription.billingProvider || null,
                subscriptionEndsAt: billingContext?.subscription.subscriptionEndsAt || null,
                billingOwner: org.userId === user.id,
                createdAt: org.createdAt,
                projectsCount,
                totalStorageBytes,
              }}
              initialMembers={members}
              initialUpgradeOpen={query.upgrade === "true" && org.userId === user.id}
            />
    </main>
  );
}
