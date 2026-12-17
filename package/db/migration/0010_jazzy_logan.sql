ALTER TABLE "users" ADD COLUMN "billing_email" varchar(255);--> statement-breakpoint
WITH "legacy_subscriptions" AS (
  SELECT DISTINCT ON ("user_id")
    "user_id",
    "plan",
    "billing_provider",
    "subscription_id",
    "customer_id",
    "subscription_status",
    "subscription_ends_at",
    "billing_email"
  FROM "organizations"
  WHERE "plan" = 'pro'
  ORDER BY
    "user_id",
    CASE WHEN "subscription_status" = 'active' THEN 0 ELSE 1 END,
    "updated_at" DESC
)
UPDATE "users" AS "account"
SET
  "plan" = "legacy_subscriptions"."plan",
  "billing_provider" = "legacy_subscriptions"."billing_provider",
  "subscription_id" = "legacy_subscriptions"."subscription_id",
  "customer_id" = "legacy_subscriptions"."customer_id",
  "subscription_status" = "legacy_subscriptions"."subscription_status",
  "subscription_ends_at" = "legacy_subscriptions"."subscription_ends_at",
  "billing_email" = "legacy_subscriptions"."billing_email"
FROM "legacy_subscriptions"
WHERE "account"."id" = "legacy_subscriptions"."user_id";--> statement-breakpoint