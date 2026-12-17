import { db } from "../../client";
import { eq, and } from "drizzle-orm";
import { organizations, organizationMembers } from "../../schema/organization";
import { users } from "../../schema/user";
import { projects } from "../../schema/project";
import { logger } from "shared/config/logger";
import { isOrganizationPro, type SubscriptionOwner } from "shared/config/billing";


export interface CreateOrganizationParams {

  id: string;

  name: string;

  slug: string;

  userId: string;

}


export interface UpdateOrganizationParams {
  name?: string;
  slug?: string;
  billingEmail?: string | null;
}

export interface BillingAccountContext {
  ownerId: string;
  organizationIds: string[];
  isPro: boolean;
  subscription: SubscriptionOwner & {
    billingProvider?: string | null;
    subscriptionId?: string | null;
    customerId?: string | null;
    billingEmail?: string | null;
  };
  legacySubscriptionCount: number;
}


export class OrganizationRepository {

  static async createOrganization(params: CreateOrganizationParams) {

    try {

      logger.info({ orgId: params.id, name: params.name }, "Creating organization");

      const result = await db.insert(organizations).values({

        id: params.id,

        name: params.name,

        slug: params.slug,

        userId: params.userId,

        createdAt: new Date(),

        updatedAt: new Date(),

      }).returning();

      logger.info({ orgId: params.id }, "Organization created successfully");

      return result[0];

    } catch (error) {

      logger.error({ orgId: params.id, error }, "Failed to create organization");

      throw error;

    }

  }


  static async getOrganizationsByUser(userId: string) {

    try {

      logger.info({ userId }, "Fetching organizations by user");

      const result = await db

        .select()

        .from(organizations)

        .where(eq(organizations.userId, userId));

      return result;

    } catch (error) {

      logger.error({ userId, error }, "Failed to fetch organizations");

      throw error;

    }
  }

  static async getBillingAccountContext(userId: string): Promise<BillingAccountContext> {
    try {
      const [user, ownedOrganizations] = await Promise.all([
        db.select().from(users).where(eq(users.id, userId)).limit(1),
        this.getOrganizationsByUser(userId),
      ]);
      const account = user[0];
      const accountSubscription: BillingAccountContext["subscription"] = {
        plan: account?.plan,
        subscriptionStatus: account?.subscriptionStatus,
        subscriptionEndsAt: account?.subscriptionEndsAt,
        billingProvider: account?.billingProvider,
        subscriptionId: account?.subscriptionId,
        customerId: account?.customerId,
        billingEmail: account?.billingEmail,
      };
      const legacySubscriptions = ownedOrganizations.filter(
        (organization) => isOrganizationPro(organization) && organization.subscriptionId
      );
      const legacySubscription = ownedOrganizations.find(isOrganizationPro);
      const subscription = isOrganizationPro(accountSubscription)
        ? accountSubscription
        : legacySubscription
          ? {
              plan: legacySubscription.plan,
              subscriptionStatus: legacySubscription.subscriptionStatus,
              subscriptionEndsAt: legacySubscription.subscriptionEndsAt,
              billingProvider: legacySubscription.billingProvider,
              subscriptionId: legacySubscription.subscriptionId,
              customerId: legacySubscription.customerId,
              billingEmail: legacySubscription.billingEmail,
            }
          : accountSubscription;

      return {
        ownerId: userId,
        organizationIds: ownedOrganizations.map((organization) => organization.id),
        isPro: isOrganizationPro(accountSubscription) || Boolean(legacySubscription),
        subscription,
        legacySubscriptionCount: legacySubscriptions.length,
      };
    } catch (error) {
      logger.error({ userId, error }, "Failed to fetch billing account context");
      throw error;
    }
  }

  static async getBillingContextForOrganization(orgId: string) {
    const organization = await this.getOrganizationById(orgId);
    if (!organization) return null;
    return {
      organization,
      ...(await this.getBillingAccountContext(organization.userId)),
    };
  }


  static async getOrganizationBySlug(slug: string) {

    try {

      logger.info({ slug }, "Fetching organization by slug");

      const result = await db

        .select()

        .from(organizations)

        .where(eq(organizations.slug, slug));

      return result[0] ?? null;

    } catch (error) {

      logger.error({ slug, error }, "Failed to fetch organization by slug");

      throw error;

    }

  }


  static async getOrganizationById(id: string) {

    try {

      const result = await db

        .select()

        .from(organizations)

        .where(eq(organizations.id, id));

      return result[0] ?? null;

    } catch (error) {

      logger.error({ orgId: id, error }, "Failed to fetch organization by ID");

      throw error;

    }

  }


  static async updateOrganization(id: string, params: UpdateOrganizationParams) {

    try {

      logger.info({ orgId: id }, "Updating organization");

      const result = await db

        .update(organizations)

        .set({ ...params, updatedAt: new Date() })

        .where(eq(organizations.id, id))

        .returning();

      return result[0];

    } catch (error) {

      logger.error({ orgId: id, error }, "Failed to update organization");

      throw error;

    }

  }


  static async deleteOrganization(id: string) {
    try {
      logger.info({ orgId: id }, "Deleting organization and associated resources");

      // Clean up members
      await db.delete(organizationMembers).where(eq(organizationMembers.orgId, id));

      // Clean up projects belonging to this org
      await db.delete(projects).where(eq(projects.orgId, id));

      const result = await db
        .delete(organizations)
        .where(eq(organizations.id, id))
        .returning();

      return result[0];
    } catch (error) {
      logger.error({ orgId: id, error }, "Failed to delete organization");
      throw error;
    }
  }

  // ─── Team Members ──────────────────────────────────────────────────────────

  static async getOrganizationMembers(orgId: string) {
    try {
      const members = await db
        .select()
        .from(organizationMembers)
        .where(eq(organizationMembers.orgId, orgId));

      return members;
    } catch (error) {
      logger.error({ orgId, error }, "Failed to fetch organization members");
      throw error;
    }
  }

  static async addMember(params: {
    id: string;
    orgId: string;
    email: string;
    name?: string;
    role?: string;
    userId?: string;
  }) {
    try {
      logger.info({ orgId: params.orgId, email: params.email }, "Adding organization member");

      const result = await db
        .insert(organizationMembers)
        .values({
          id: params.id,
          orgId: params.orgId,
          email: params.email.toLowerCase().trim(),
          name: params.name || params.email.split("@")[0],
          role: params.role || "member",
          userId: params.userId || null,
          invitedAt: new Date(),
          joinedAt: params.userId ? new Date() : null,
        })
        .returning();

      return result[0];
    } catch (error) {
      logger.error({ orgId: params.orgId, email: params.email, error }, "Failed to add member");
      throw error;
    }
  }

  static async updateMemberRole(orgId: string, memberId: string, role: string) {
    try {
      logger.info({ orgId, memberId, role }, "Updating member role");

      const result = await db
        .update(organizationMembers)
        .set({ role })
        .where(and(eq(organizationMembers.id, memberId), eq(organizationMembers.orgId, orgId)))
        .returning();

      return result[0];
    } catch (error) {
      logger.error({ orgId, memberId, error }, "Failed to update member role");
      throw error;
    }
  }

  static async removeMember(orgId: string, memberId: string) {
    try {
      logger.info({ orgId, memberId }, "Removing organization member");

      const member = await db
        .select()
        .from(organizationMembers)
        .where(and(eq(organizationMembers.id, memberId), eq(organizationMembers.orgId, orgId)));

      if (member[0]?.role === "owner") {
        // Check if there are other owners
        const owners = await db
          .select()
          .from(organizationMembers)
          .where(and(eq(organizationMembers.orgId, orgId), eq(organizationMembers.role, "owner")));

        if (owners.length <= 1) {
          throw new Error("Cannot remove the sole organization owner.");
        }
      }

      const result = await db
        .delete(organizationMembers)
        .where(and(eq(organizationMembers.id, memberId), eq(organizationMembers.orgId, orgId)))
        .returning();

      return result[0];
    } catch (error) {
      logger.error({ orgId, memberId, error }, "Failed to remove member");
      throw error;
    }
  }

  static async updateSubscription(
    orgId: string,
    params: {
      plan: "free" | "pro";
      billingProvider?: "stripe" | "paystack" | null;
      subscriptionId?: string | null;
      customerId?: string | null;
      subscriptionStatus?: "active" | "past_due" | "canceled" | null;
      subscriptionEndsAt?: Date | null;
    }
  ) {
    try {
      logger.info({ orgId, plan: params.plan, provider: params.billingProvider }, "Updating organization subscription");

      const updateData: any = {
        plan: params.plan,
        updatedAt: new Date(),
      };

      if (params.billingProvider !== undefined) updateData.billingProvider = params.billingProvider;
      if (params.subscriptionId !== undefined) updateData.subscriptionId = params.subscriptionId;
      if (params.customerId !== undefined) updateData.customerId = params.customerId;
      if (params.subscriptionStatus !== undefined) updateData.subscriptionStatus = params.subscriptionStatus;
      if (params.subscriptionEndsAt !== undefined) updateData.subscriptionEndsAt = params.subscriptionEndsAt;

      const result = await db
        .update(organizations)
        .set(updateData)
        .where(eq(organizations.id, orgId))
        .returning();

      return result[0];
    } catch (error) {
      logger.error({ orgId, error }, "Failed to update organization subscription");
      throw error;
    }
  }

  static async updateAccountSubscription(
    userId: string,
    params: {
      plan: "free" | "pro";
      billingProvider?: "stripe" | "paystack" | null;
      subscriptionId?: string | null;
      customerId?: string | null;
      subscriptionStatus?: "active" | "past_due" | "canceled" | null;
      subscriptionEndsAt?: Date | null;
    }
  ) {
    try {
      const updateData: Record<string, unknown> = {
        plan: params.plan,
        updatedAt: new Date(),
      };
      if (params.billingProvider !== undefined) updateData.billingProvider = params.billingProvider;
      if (params.subscriptionId !== undefined) updateData.subscriptionId = params.subscriptionId;
      if (params.customerId !== undefined) updateData.customerId = params.customerId;
      if (params.subscriptionStatus !== undefined) updateData.subscriptionStatus = params.subscriptionStatus;
      if (params.subscriptionEndsAt !== undefined) updateData.subscriptionEndsAt = params.subscriptionEndsAt;

      const result = await db
        .update(users)
        .set(updateData)
        .where(eq(users.id, userId))
        .returning();
      return result[0];
    } catch (error) {
      logger.error({ userId, error }, "Failed to update billing account subscription");
      throw error;
    }
  }

  static async updateBillingAccountEmail(userId: string, billingEmail: string) {
    try {
      const result = await db
        .update(users)
        .set({ billingEmail, updatedAt: new Date() })
        .where(eq(users.id, userId))
        .returning();
      return result[0];
    } catch (error) {
      logger.error({ userId, error }, "Failed to update billing account email");
      throw error;
    }
  }
}
