import { index, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const backupObjectDeletionTasks = pgTable("backup_object_deletion_tasks", {
  id: text("id").primaryKey(),
  storageProvider: varchar("storage_provider", { length: 50 }).notNull(),
  filePath: text("file_path").notNull(),
  storageConfigEncrypted: text("storage_config_encrypted"),
  deadlineAt: timestamp("deadline_at").notNull(),
  attemptCount: integer("attempt_count").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at").notNull().defaultNow(),
  leaseExpiresAt: timestamp("lease_expires_at"),
  lastAttemptAt: timestamp("last_attempt_at"),
  lastErrorCode: varchar("last_error_code", { length: 100 }),
  alertedAt: timestamp("alerted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  dueIdx: index("idx_backup_object_deletion_tasks_due").on(table.nextAttemptAt, table.leaseExpiresAt),
}));
