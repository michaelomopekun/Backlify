import { index, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const deletedJobMetadata = pgTable("deleted_job_metadata", {
  id: text("id").primaryKey(),
  jobType: varchar("job_type", { length: 20 }).notNull(),
  status: varchar("status", { length: 30 }).notNull(),
  triggerType: varchar("trigger_type", { length: 50 }),
  createdAt: timestamp("created_at").notNull(),
  completedAt: timestamp("completed_at"),
  fileSize: integer("file_size"),
  deletedAt: timestamp("deleted_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at").notNull(),
}, (table) => ({
  expiresAtIdx: index("idx_deleted_job_metadata_expires_at").on(table.expiresAt),
}));
