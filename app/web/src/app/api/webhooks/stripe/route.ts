import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { OrganizationRepository } from "db";
import { logger } from "shared";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecretKey || !webhookSecret) {
    logger.error("Missing Stripe API configuration for webhook");
    return NextResponse.json({ error: "Stripe webhook configuration missing" }, { status: 500 });
  }

  const stripe = new Stripe(stripeSecretKey);

  try {
    const rawBody = await req.text();
    const signature = req.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err: any) {
      logger.error({ err }, "Stripe webhook signature verification failed");
      return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    logger.info({ eventType: event.type }, "Processing Stripe webhook event");

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const orgId = session.metadata?.orgId;
        const org = orgId ? await OrganizationRepository.getOrganizationById(orgId) : null;
        const userId = session.metadata?.userId || org?.userId;

        if (userId) {
          const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
          const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id;

          await OrganizationRepository.updateAccountSubscription(userId, {
            plan: "pro",
            billingProvider: "stripe",
            subscriptionId: subscriptionId || null,
            customerId: customerId || null,
            subscriptionStatus: "active",
          });

          if (orgId && session.metadata?.billingScope !== "account") {
            await OrganizationRepository.updateSubscription(orgId, {
              plan: "pro",
              billingProvider: "stripe",
              subscriptionId: subscriptionId || null,
              customerId: customerId || null,
              subscriptionStatus: "active",
            });
          }

          logger.info({ userId, orgId, subscriptionId }, "Billing account upgraded to Pro via Stripe Checkout");
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const orgId = subscription.metadata?.orgId;
        const org = orgId ? await OrganizationRepository.getOrganizationById(orgId) : null;
        const userId = subscription.metadata?.userId || org?.userId;

        if (userId) {
          const status = subscription.status === "active" ? "active" : subscription.status === "past_due" ? "past_due" : "canceled";
          const currentPeriodEnd = (subscription as any).current_period_end
            ? new Date((subscription as any).current_period_end * 1000)
            : null;
          const plan = status === "active" || (status === "canceled" && currentPeriodEnd && currentPeriodEnd > new Date())
            ? "pro"
            : "free";

          await OrganizationRepository.updateAccountSubscription(userId, {
            plan,
            billingProvider: "stripe",
            subscriptionId: subscription.id,
            customerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
            subscriptionStatus: status,
            subscriptionEndsAt: currentPeriodEnd,
          });

          if (orgId && subscription.metadata?.billingScope !== "account") {
            await OrganizationRepository.updateSubscription(orgId, {
              plan,
              billingProvider: "stripe",
              subscriptionId: subscription.id,
              customerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
              subscriptionStatus: status,
              subscriptionEndsAt: currentPeriodEnd,
            });
          }

          logger.info({ userId, orgId, status }, "Updated billing account subscription via Stripe");
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const orgId = subscription.metadata?.orgId;
        const org = orgId ? await OrganizationRepository.getOrganizationById(orgId) : null;
        const userId = subscription.metadata?.userId || org?.userId;

        if (userId) {
          await OrganizationRepository.updateAccountSubscription(userId, {
            plan: "free",
            billingProvider: "stripe",
            subscriptionId: subscription.id,
            subscriptionStatus: "canceled",
          });

          if (orgId && subscription.metadata?.billingScope !== "account") {
            await OrganizationRepository.updateSubscription(orgId, {
              plan: "free",
              billingProvider: "stripe",
              subscriptionId: subscription.id,
              subscriptionStatus: "canceled",
            });
          }

          logger.info({ userId, orgId }, "Billing account downgraded to Free via Stripe subscription cancel");
        }
        break;
      }

      default:
        logger.info({ eventType: event.type }, "Unhandled Stripe event type");
        break;
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    logger.error({ error }, "Error handling Stripe webhook");
    return NextResponse.json({ error: error?.message || "Webhook processing error" }, { status: 500 });
  }
}
