import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getCurrentUser } from "@/lib/current-user";
import { OrganizationRepository } from "db";
import { BILLING_CONFIG } from "shared";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      return NextResponse.json(
        { success: false, error: "Stripe is not configured. Missing STRIPE_SECRET_KEY." },
        { status: 500 }
      );
    }

    const stripe = new Stripe(stripeSecretKey);

    const body = await req.json().catch(() => ({}));
    const { orgId, billingPeriod = "monthly" } = body;
    const isAnnual = billingPeriod === "annual";

    if (!orgId) {
      return NextResponse.json({ success: false, error: "Organization ID is required." }, { status: 400 });
    }

    const org = await OrganizationRepository.getOrganizationById(orgId);
    if (!org) {
      return NextResponse.json({ success: false, error: "Organization not found." }, { status: 404 });
    }

    // Verify user membership / permission
    if (org.userId !== user.id) {
      return NextResponse.json({ success: false, error: "Only the organization owner can manage account billing." }, { status: 403 });
    }

    const billingContext = await OrganizationRepository.getBillingAccountContext(user.id);
    if (billingContext.isPro) {
      return NextResponse.json(
        { success: false, error: "Your account already has an active Pro subscription covering all organizations you own." },
        { status: 409 }
      );
    }

    const appUrl = process.env.APP_URL || "https://backlify.space";

    const unitAmount = isAnnual
      ? BILLING_CONFIG.STRIPE.PRO_ANNUAL_PRICE_USD * 100 // $30.00 = 3000 cents
      : BILLING_CONFIG.STRIPE.PRO_MONTHLY_PRICE_USD * 100; // $3.00 = 300 cents

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription",
      ...(billingContext.subscription.billingProvider === "stripe" && billingContext.subscription.customerId
        ? { customer: billingContext.subscription.customerId }
        : { customer_email: user.email }),
      line_items: [
        {
          price_data: {
            currency: BILLING_CONFIG.STRIPE.CURRENCY,
            unit_amount: unitAmount,
            recurring: {
              interval: isAnnual ? "year" : "month",
            },
            product_data: {
              name: isAnnual ? "Backlify Pro Plan (Annual)" : "Backlify Pro Plan (Monthly)",
              description: isAnnual
                ? "Annual account subscription (2 months free) — shared across owned organizations, with 50 GB Cloud Storage, Hourly Backups, Automated DR Drills & Custom Webhooks."
                : "Account subscription shared across owned organizations, with 50 GB Cloud Storage, Hourly Backups, Automated DR Drills & Custom Webhooks.",
            },
          },
          quantity: 1,
        },
      ],
      metadata: {
        orgId,
        userId: user.id,
        plan: "pro",
        billingScope: "account",
        billingPeriod: isAnnual ? "annual" : "monthly",
        provider: "stripe",
      },
      subscription_data: {
        metadata: {
          orgId,
          userId: user.id,
          plan: "pro",
          billingScope: "account",
          billingPeriod: isAnnual ? "annual" : "monthly",
        },
      },
      success_url: `${appUrl}/dashboard/org/${orgId}/billing?billing=success`,
      cancel_url: `${appUrl}/dashboard/org/${orgId}/billing?billing=canceled`,
    });

    return NextResponse.json({ success: true, url: session.url });
  } catch (error: any) {
    console.error("Stripe Checkout Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Failed to create Stripe checkout session." },
      { status: 500 }
    );
  }
}
