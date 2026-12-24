import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "admins_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "admins" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "admins_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_users_v_version_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_users_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_users_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "_users_v_version_sessions" CASCADE;
  DROP TABLE "_users_v" CASCADE;
  DROP TABLE "_users_v_rels" CASCADE;
  ALTER TABLE "users_rels" DROP CONSTRAINT IF EXISTS "users_rels_admins_fk";
  
  ALTER TABLE "properties_rels" DROP CONSTRAINT IF EXISTS "properties_rels_admins_fk";
  
  ALTER TABLE "_properties_v_rels" DROP CONSTRAINT IF EXISTS "_properties_v_rels_admins_fk";
  
  ALTER TABLE "rental_events_rels" DROP CONSTRAINT IF EXISTS "rental_events_rels_admins_fk";
  
  ALTER TABLE "_rental_events_v_rels" DROP CONSTRAINT IF EXISTS "_rental_events_v_rels_admins_fk";
  
  ALTER TABLE "caretaker_requests_rels" DROP CONSTRAINT IF EXISTS "caretaker_requests_rels_admins_fk";
  
  ALTER TABLE "_caretaker_requests_v_rels" DROP CONSTRAINT IF EXISTS "_caretaker_requests_v_rels_admins_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_admins_fk";
  
  ALTER TABLE "payload_preferences_rels" DROP CONSTRAINT IF EXISTS "payload_preferences_rels_admins_fk";
  
  ALTER TABLE "payload_llm_instructions_rels" DROP CONSTRAINT IF EXISTS "payload_llm_instructions_rels_admins_fk";
  
  DROP INDEX "users_rels_admins_id_idx";
  DROP INDEX "properties_rels_admins_id_idx";
  DROP INDEX "_properties_v_rels_admins_id_idx";
  DROP INDEX "rental_events_rels_admins_id_idx";
  DROP INDEX "_rental_events_v_rels_admins_id_idx";
  DROP INDEX "caretaker_requests_rels_admins_id_idx";
  DROP INDEX "_caretaker_requests_v_rels_admins_id_idx";
  DROP INDEX "payload_locked_documents_rels_admins_id_idx";
  DROP INDEX "payload_preferences_rels_admins_id_idx";
  DROP INDEX "payload_llm_instructions_rels_admins_id_idx";
  ALTER TABLE "users" ADD COLUMN "paid_until" varchar;
  ALTER TABLE "users_rels" DROP COLUMN "admins_id";
  ALTER TABLE "properties_rels" DROP COLUMN "admins_id";
  ALTER TABLE "_properties_v_rels" DROP COLUMN "admins_id";
  ALTER TABLE "rental_events_rels" DROP COLUMN "admins_id";
  ALTER TABLE "_rental_events_v_rels" DROP COLUMN "admins_id";
  ALTER TABLE "caretaker_requests_rels" DROP COLUMN "admins_id";
  ALTER TABLE "_caretaker_requests_v_rels" DROP COLUMN "admins_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "admins_id";
  ALTER TABLE "payload_preferences_rels" DROP COLUMN "admins_id";
  ALTER TABLE "payload_llm_instructions_rels" DROP COLUMN "admins_id";
  DROP TYPE "public"."enum__users_v_version_role";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum__users_v_version_role" AS ENUM('landlord', 'caretaker');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "admins" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  CREATE TABLE "_users_v_version_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"_uuid" varchar NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"refresh_count" numeric,
  	"refreshed_at" timestamp(3) with time zone,
  	"label" varchar,
  	"type" varchar,
  	"metadata" jsonb
  );
  
  CREATE TABLE "_users_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_name" varchar NOT NULL,
  	"version_role" "enum__users_v_version_role" NOT NULL,
  	"version_manager_id" uuid,
  	"version_assignment_id" uuid,
  	"version_disabled" boolean DEFAULT false,
  	"version_due" numeric DEFAULT 5,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version_email" varchar NOT NULL,
  	"version_reset_password_token" varchar,
  	"version_reset_password_expiration" timestamp(3) with time zone,
  	"version_salt" varchar,
  	"version_hash" varchar,
  	"version_reset_password_requested_at" timestamp(3) with time zone,
  	"version_login_attempts" numeric DEFAULT 0,
  	"version_lock_until" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_users_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"users_id" uuid
  );
  
  ALTER TABLE "users_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "properties_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "_properties_v_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "rental_events_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "_rental_events_v_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "caretaker_requests_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "_caretaker_requests_v_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "payload_preferences_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "payload_llm_instructions_rels" ADD COLUMN "admins_id" uuid;
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_version_sessions" ADD CONSTRAINT "_users_v_version_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_parent_id_users_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_version_manager_id_users_id_fk" FOREIGN KEY ("version_manager_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_users_v" ADD CONSTRAINT "_users_v_version_assignment_id_properties_id_fk" FOREIGN KEY ("version_assignment_id") REFERENCES "public"."properties"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_users_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_users_v_rels" ADD CONSTRAINT "_users_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "admins_rels_users_id_idx" ON "admins_rels" USING btree ("users_id");
  CREATE INDEX "_users_v_version_sessions_order_idx" ON "_users_v_version_sessions" USING btree ("_order");
  CREATE INDEX "_users_v_version_sessions_parent_id_idx" ON "_users_v_version_sessions" USING btree ("_parent_id");
  CREATE INDEX "_users_v_parent_idx" ON "_users_v" USING btree ("parent_id");
  CREATE INDEX "_users_v_version_version_manager_idx" ON "_users_v" USING btree ("version_manager_id");
  CREATE INDEX "_users_v_version_version_assignment_idx" ON "_users_v" USING btree ("version_assignment_id");
  CREATE INDEX "_users_v_version_version_updated_at_idx" ON "_users_v" USING btree ("version_updated_at");
  CREATE INDEX "_users_v_version_version_created_at_idx" ON "_users_v" USING btree ("version_created_at");
  CREATE INDEX "_users_v_version_version_email_idx" ON "_users_v" USING btree ("version_email");
  CREATE INDEX "_users_v_created_at_idx" ON "_users_v" USING btree ("created_at");
  CREATE INDEX "_users_v_updated_at_idx" ON "_users_v" USING btree ("updated_at");
  CREATE INDEX "_users_v_rels_order_idx" ON "_users_v_rels" USING btree ("order");
  CREATE INDEX "_users_v_rels_parent_idx" ON "_users_v_rels" USING btree ("parent_id");
  CREATE INDEX "_users_v_rels_path_idx" ON "_users_v_rels" USING btree ("path");
  CREATE INDEX "_users_v_rels_admins_id_idx" ON "_users_v_rels" USING btree ("admins_id");
  CREATE INDEX "_users_v_rels_users_id_idx" ON "_users_v_rels" USING btree ("users_id");
  ALTER TABLE "users_rels" ADD CONSTRAINT "users_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "properties_rels" ADD CONSTRAINT "properties_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_properties_v_rels" ADD CONSTRAINT "_properties_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "rental_events_rels" ADD CONSTRAINT "rental_events_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_rental_events_v_rels" ADD CONSTRAINT "_rental_events_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "caretaker_requests_rels" ADD CONSTRAINT "caretaker_requests_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_caretaker_requests_v_rels" ADD CONSTRAINT "_caretaker_requests_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_rels_admins_id_idx" ON "users_rels" USING btree ("admins_id");
  CREATE INDEX "properties_rels_admins_id_idx" ON "properties_rels" USING btree ("admins_id");
  CREATE INDEX "_properties_v_rels_admins_id_idx" ON "_properties_v_rels" USING btree ("admins_id");
  CREATE INDEX "rental_events_rels_admins_id_idx" ON "rental_events_rels" USING btree ("admins_id");
  CREATE INDEX "_rental_events_v_rels_admins_id_idx" ON "_rental_events_v_rels" USING btree ("admins_id");
  CREATE INDEX "caretaker_requests_rels_admins_id_idx" ON "caretaker_requests_rels" USING btree ("admins_id");
  CREATE INDEX "_caretaker_requests_v_rels_admins_id_idx" ON "_caretaker_requests_v_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");
  ALTER TABLE "users" DROP COLUMN "paid_until";`)
}
