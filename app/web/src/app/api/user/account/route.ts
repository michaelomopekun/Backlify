import { NextResponse } from "next/server";
import Stripe from "stripe";
import { DeletionRepository, OrganizationRepository, ProjectRepository, ScheduleRepository } from "db";
import { getCurrentUser } from "@/lib/current-user";
import { backupQueue } from "@/lib/queues";
import { logger } from "shared/config/logger";
import { RETENTION_CONFIG } from "shared/config/retention";

export const dynamic = "force-dynamic";

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
  }

  try {
    const blockers = await DeletionRepository.getAccountDeletionBlockers(user.id);
    if (blockers.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Transfer ownership or remove other members before deleting this account.",
          organizations: blockers,
        },
        { status: 409 },
      );
    }

    const organizations = await OrganizationRepository.getOrganizationsByUser(user.id);
    const projects = await ProjectRepository.getProjectsByOrgIds(
      organizations.map((organization) => organization.id),
    );
    for (const project of projects) {
      const schedules = await ScheduleRepository.getSchedulesByProjectId(project.id);
      for (const schedule of schedules) {
        await backupQueue.removeRepeatable(
          "scheduled-backup",
          { pattern: schedule.cronExpression, tz: schedule.timezone },
          `schedule-${schedule.id}`,
        );
      }
    }

    const subscriptions = await DeletionRepository.getAccountSubscriptions(user.id);
    const stripeSubscriptions = subscriptions.filter((subscription) => subscription.provider === "stripe");
    if (stripeSubscriptions.length > 0) {
      const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeSecretKey) {
        return NextResponse.json(
          { success: false, error: "Stripe cancellation is unavailable. Contact support before retrying account deletion." },
          { status: 503 },
        );
      }

      const stripe = new Stripe(stripeSecretKey);
      for (const subscription of stripeSubscriptions) {
        const existing = await stripe.subscriptions.retrieve(subscription.subscriptionId);
        if (existing.status !== "canceled") {
          await stripe.subscriptions.cancel(subscription.subscriptionId);
        }
      }
    }

    const result = await DeletionRepository.deleteAccount(user.id);
    if (!result.deleted) {
      return NextResponse.json(
        {
          success: false,
          error: result.reason === "shared_organizations"
            ? "Transfer ownership or remove other members before deleting this account."
            : "Account not found.",
          organizations: result.reason === "shared_organizations" ? result.organizations : undefined,
        },
        { status: result.reason === "not_found" ? 404 : 409 },
      );
    }

    return NextResponse.json({
      success: true,
      message: `Account deleted. Backup object deletion has been queued; removal may take up to ${RETENTION_CONFIG.objectDeletionDeadlineDays} days.`,
    });
  } catch (error) {
    logger.error({ userId: user.id, error }, "Account deletion failed");
    return NextResponse.json(
      { success: false, error: "Account deletion could not be completed. Resolve the issue and try again." },
      { status: 500 },
    );
  }
}
