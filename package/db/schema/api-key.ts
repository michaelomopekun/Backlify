import { index, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { users } from "./user";

export type ApiKeyPermission = "none" | "read" | "write";

export interface ApiKeyPermissions {
  projects: ApiKeyPermission;
  backups: ApiKeyPermission;
  restores: ApiKeyPermission;
  drDrills: ApiKeyPermission;
}

export const apiKeys = pgTable("api_keys", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  tokenEncrypted: text("token_encrypted"),
  tokenPrefix: varchar("token_prefix", { length: 16 }).notNull(),
  tokenSuffix: varchar("token_suffix", { length: 4 }).notNull(),
  permissions: jsonb("permissions").$type<ApiKeyPermissions>().notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"),
  lastUsedAt: timestamp("last_used_at"),
  revokedAt: timestamp("revoked_at"),
}, (table) => ({
  userIdIdx: index("idx_api_keys_user_id").on(table.userId),
}));
