import { redirect } from "next/navigation";
import { OrganizationRepository, ProjectRepository } from "db";
import { getOrganizationMaxRetentionLimit, RETENTION_CONFIG } from "shared";
import { SettingsPageClient } from "@/components/projects/settings/settings-page-client";

export const metadata = {
  title: "Project Settings | Backlify",
  description: "Configure project settings, storage targets, and retention policies.",
};

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = await ProjectRepository.getProjectWithMaskedUrl(projectId);

  if (!project) {
    redirect("/dashboard/org");
  }

  const billingContext = project.orgId
    ? await OrganizationRepository.getBillingContextForOrganization(project.orgId)
    : null;
  const isPro = billingContext?.isPro ?? false;

  return (
    <SettingsPageClient
      projectId={projectId}
      project={project}
      isPro={isPro}
      maxRetentionValue={getOrganizationMaxRetentionLimit(billingContext?.subscription)}
      retentionMode={RETENTION_CONFIG.mode}
      weeklyRollupWeeks={RETENTION_CONFIG.weeklyRollupWeeks}
      monthlyRollupMonths={RETENTION_CONFIG.monthlyRollupMonths}
    />
  );
}


