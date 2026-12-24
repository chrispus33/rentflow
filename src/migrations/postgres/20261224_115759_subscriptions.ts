import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_subscription_payments_plan" AS ENUM('Monthly', 'Weekly');
  CREATE TYPE "public"."enum_subscription_payments_decision" AS ENUM('Pending', 'Approved', 'Declined');
  CREATE TYPE "public"."enum__subscription_payments_v_version_plan" AS ENUM('Monthly', 'Weekly');
  CREATE TYPE "public"."enum__subscription_payments_v_version_decision" AS ENUM('Pending', 'Approved', 'Declined');
  CREATE TABLE "subscription_payments" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"landlord_id" uuid NOT NULL,
  	"plan" "enum_subscription_payments_plan" NOT NULL,
  	"amount" numeric NOT NULL,
  	"ref" varchar NOT NULL,
  	"decision" "enum_subscription_payments_decision" DEFAULT 'Pending',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "subscription_payments_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" uuid
  );
  
  CREATE TABLE "_subscription_payments_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_landlord_id" uuid NOT NULL,
  	"version_plan" "enum__subscription_payments_v_version_plan" NOT NULL,
  	"version_amount" numeric NOT NULL,
  	"version_ref" varchar NOT NULL,
  	"version_decision" "enum__subscription_payments_v_version_decision" DEFAULT 'Pending',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_subscription_payments_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" uuid
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "subscription_payments_id" uuid;
  ALTER TABLE "subscription_payments" ADD CONSTRAINT "subscription_payments_landlord_id_users_id_fk" FOREIGN KEY ("landlord_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "subscription_payments_rels" ADD CONSTRAINT "subscription_payments_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."subscription_payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "subscription_payments_rels" ADD CONSTRAINT "subscription_payments_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_subscription_payments_v" ADD CONSTRAINT "_subscription_payments_v_parent_id_subscription_payments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."subscription_payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_subscription_payments_v" ADD CONSTRAINT "_subscription_payments_v_version_landlord_id_users_id_fk" FOREIGN KEY ("version_landlord_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_subscription_payments_v_rels" ADD CONSTRAINT "_subscription_payments_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_subscription_payments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_subscription_payments_v_rels" ADD CONSTRAINT "_subscription_payments_v_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "subscription_payments_landlord_idx" ON "subscription_payments" USING btree ("landlord_id");
  CREATE UNIQUE INDEX "subscription_payments_ref_idx" ON "subscription_payments" USING btree ("ref");
  CREATE INDEX "subscription_payments_decision_idx" ON "subscription_payments" USING btree ("decision");
  CREATE INDEX "subscription_payments_updated_at_idx" ON "subscription_payments" USING btree ("updated_at");
  CREATE INDEX "subscription_payments_created_at_idx" ON "subscription_payments" USING btree ("created_at");
  CREATE INDEX "subscription_payments_rels_order_idx" ON "subscription_payments_rels" USING btree ("order");
  CREATE INDEX "subscription_payments_rels_parent_idx" ON "subscription_payments_rels" USING btree ("parent_id");
  CREATE INDEX "subscription_payments_rels_path_idx" ON "subscription_payments_rels" USING btree ("path");
  CREATE INDEX "subscription_payments_rels_users_id_idx" ON "subscription_payments_rels" USING btree ("users_id");
  CREATE INDEX "_subscription_payments_v_parent_idx" ON "_subscription_payments_v" USING btree ("parent_id");
  CREATE INDEX "_subscription_payments_v_version_version_landlord_idx" ON "_subscription_payments_v" USING btree ("version_landlord_id");
  CREATE INDEX "_subscription_payments_v_version_version_ref_idx" ON "_subscription_payments_v" USING btree ("version_ref");
  CREATE INDEX "_subscription_payments_v_version_version_decision_idx" ON "_subscription_payments_v" USING btree ("version_decision");
  CREATE INDEX "_subscription_payments_v_version_version_updated_at_idx" ON "_subscription_payments_v" USING btree ("version_updated_at");
  CREATE INDEX "_subscription_payments_v_version_version_created_at_idx" ON "_subscription_payments_v" USING btree ("version_created_at");
  CREATE INDEX "_subscription_payments_v_created_at_idx" ON "_subscription_payments_v" USING btree ("created_at");
  CREATE INDEX "_subscription_payments_v_updated_at_idx" ON "_subscription_payments_v" USING btree ("updated_at");
  CREATE INDEX "_subscription_payments_v_rels_order_idx" ON "_subscription_payments_v_rels" USING btree ("order");
  CREATE INDEX "_subscription_payments_v_rels_parent_idx" ON "_subscription_payments_v_rels" USING btree ("parent_id");
  CREATE INDEX "_subscription_payments_v_rels_path_idx" ON "_subscription_payments_v_rels" USING btree ("path");
  CREATE INDEX "_subscription_payments_v_rels_users_id_idx" ON "_subscription_payments_v_rels" USING btree ("users_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_subscription_payments_fk" FOREIGN KEY ("subscription_payments_id") REFERENCES "public"."subscription_payments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_subscription_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("subscription_payments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "subscription_payments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "subscription_payments_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_subscription_payments_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_subscription_payments_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "subscription_payments" CASCADE;
  DROP TABLE "subscription_payments_rels" CASCADE;
  DROP TABLE "_subscription_payments_v" CASCADE;
  DROP TABLE "_subscription_payments_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_subscription_payments_fk";
  
  DROP INDEX "payload_locked_documents_rels_subscription_payments_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "subscription_payments_id";
  DROP TYPE "public"."enum_subscription_payments_plan";
  DROP TYPE "public"."enum_subscription_payments_decision";
  DROP TYPE "public"."enum__subscription_payments_v_version_plan";
  DROP TYPE "public"."enum__subscription_payments_v_version_decision";`)
}
