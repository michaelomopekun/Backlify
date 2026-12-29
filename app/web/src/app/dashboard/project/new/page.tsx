import { requireCurrentUser } from "@/lib/current-user";
import { OrganizationRepository, UserRepository, ProjectRepository } from "db";
import { OrgPickerHeader } from "@/components/layout/org-picker-header";
import { NewProjectForm } from "@/components/projects/new/new-project-form";
import { getOrganizationMaxProjects } from "shared";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "New Project | Backlify",
  description: "Connect a PostgreSQL database and configure automated backups.",
};

interface Props {
  searchParams: Promise<{ orgId?: string }>;
}

export default async function NewProjectPage({ searchParams }: Props) {
  const { orgId: queryOrgId } = await searchParams;
  const user = await requireCurrentUser();

  let userOrgs: Array<{ id: string; name: string }> = [];
  try {
    userOrgs = await UserRepository.getUserOrganizations(user.id);
    if (userOrgs.length === 0) {
      userOrgs = await OrganizationRepository.getOrganizationsByUser(user.id);
    }
  } catch (error) {
    console.error("Failed to load organizations for new project:", error);
    throw error;
  }

  // If user has no organizations yet, redirect to create one first
  if (userOrgs.length === 0) {
    redirect("/dashboard/org/new");
  }

  let selectedOrg = queryOrgId
    ? userOrgs.find((o) => o.id === queryOrgId) ?? null
    : null;

  if (!selectedOrg) {
    selectedOrg = userOrgs[0];
  }

  const billingContext = await OrganizationRepository.getBillingContextForOrganization(selectedOrg.id);
  const accountProjects = billingContext
    ? await ProjectRepository.getProjectsByOrgIds(billingContext.organizationIds)
    : [];
  const isPro = billingContext?.isPro ?? false;
  const maxProjects = getOrganizationMaxProjects(billingContext?.subscription);
  const projectCount = accountProjects.length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <OrgPickerHeader title="New project" />

      <main className="flex-1 flex items-center justify-center p-6">
        <NewProjectForm
          orgId={selectedOrg.id}
          orgName={selectedOrg.name}
          isPro={isPro}
          projectCount={projectCount}
          maxProjects={maxProjects}
        />
      </main>
    </div>
  );
}
