import { pgTable, text, timestamp, varchar } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  image: text('image'),
  passwordHash: text('password_hash'),
  emailVerified: timestamp('email_verified'),
  plan: varchar('plan', { length: 50 }).notNull().default('free'),
  billingProvider: varchar('billing_provider', { length: 50 }),
  subscriptionId: text('subscription_id'),
  customerId: text('customer_id'),
  subscriptionStatus: varchar('subscription_status', { length: 50 }).default('active'),
  subscriptionEndsAt: timestamp('subscription_ends_at'),
  billingEmail: varchar('billing_email', { length: 255 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});
