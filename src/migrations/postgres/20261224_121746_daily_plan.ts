import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_subscription_payments_plan" ADD VALUE 'Daily';
  ALTER TYPE "public"."enum__subscription_payments_v_version_plan" ADD VALUE 'Daily';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "subscription_payments" ALTER COLUMN "plan" SET DATA TYPE text;
  DROP TYPE "public"."enum_subscription_payments_plan";
  CREATE TYPE "public"."enum_subscription_payments_plan" AS ENUM('Monthly', 'Weekly');
  ALTER TABLE "subscription_payments" ALTER COLUMN "plan" SET DATA TYPE "public"."enum_subscription_payments_plan" USING "plan"::"public"."enum_subscription_payments_plan";
  ALTER TABLE "_subscription_payments_v" ALTER COLUMN "version_plan" SET DATA TYPE text;
  DROP TYPE "public"."enum__subscription_payments_v_version_plan";
  CREATE TYPE "public"."enum__subscription_payments_v_version_plan" AS ENUM('Monthly', 'Weekly');
  ALTER TABLE "_subscription_payments_v" ALTER COLUMN "version_plan" SET DATA TYPE "public"."enum__subscription_payments_v_version_plan" USING "version_plan"::"public"."enum__subscription_payments_v_version_plan";`)
}
