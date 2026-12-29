CREATE TABLE IF NOT EXISTS "backup_object_deletion_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"storage_provider" varchar(50) NOT NULL,
	"file_path" text NOT NULL,
	"storage_config_encrypted" text,
	"deadline_at" timestamp NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp DEFAULT now() NOT NULL,
	"lease_expires_at" timestamp,
	"last_attempt_at" timestamp,
	"last_error_code" varchar(100),
	"alerted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "deleted_job_metadata" (
	"id" text PRIMARY KEY NOT NULL,
	"job_type" varchar(20) NOT NULL,
	"status" varchar(30) NOT NULL,
	"trigger_type" varchar(50),
	"created_at" timestamp NOT NULL,
	"completed_at" timestamp,
	"file_size" integer,
	"deleted_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_backup_object_deletion_tasks_due" ON "backup_object_deletion_tasks" ("next_attempt_at","lease_expires_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_deleted_job_metadata_expires_at" ON "deleted_job_metadata" ("expires_at");