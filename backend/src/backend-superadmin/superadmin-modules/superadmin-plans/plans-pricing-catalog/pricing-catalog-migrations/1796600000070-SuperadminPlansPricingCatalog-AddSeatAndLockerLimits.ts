// RESPONSIBILITY: Forward-only MASTER_DB migration adding nullable seat_limit and locker_limit columns to public.superadmin_saas_plans.
// FLOW: run-master-migrations -> SuperadminPlansPricingCatalogAddSeatAndLockerLimits1796600000070 -> PostgreSQL public.superadmin_saas_plans

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPricingCatalogAddSeatAndLockerLimits1796600000070 implements MigrationInterface {
  public readonly name = 'SuperadminPlansPricingCatalogAddSeatAndLockerLimits1796600000070';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(
      'ALTER TABLE public."superadmin_saas_plans" ADD COLUMN IF NOT EXISTS "seat_limit" integer, ADD COLUMN IF NOT EXISTS "locker_limit" integer',
    );
    await runner.query('ALTER TABLE public."superadmin_saas_plans" DROP CONSTRAINT IF EXISTS "CHK_superadmin_saas_plans_limits"');
    await runner.query(
      'ALTER TABLE public."superadmin_saas_plans" ADD CONSTRAINT "CHK_superadmin_saas_plans_limits" CHECK ((branch_limit IS NULL OR branch_limit >= 0) AND (member_limit IS NULL OR member_limit >= 0) AND (admin_limit IS NULL OR admin_limit >= 0) AND (staff_limit IS NULL OR staff_limit >= 0) AND (seat_limit IS NULL OR seat_limit >= 0) AND (locker_limit IS NULL OR locker_limit >= 0) AND (sms_credits IS NULL OR sms_credits >= 0) AND (whatsapp_credits IS NULL OR whatsapp_credits >= 0) AND (storage_limit_bytes IS NULL OR storage_limit_bytes >= 0))',
    );
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $chk$ BEGIN
        IF EXISTS (
          SELECT 1
          FROM public."superadmin_saas_plans"
          WHERE "seat_limit" IS NOT NULL OR "locker_limit" IS NOT NULL
          LIMIT 1
        ) THEN
          RAISE EXCEPTION 'Refusing to drop populated seat_limit/locker_limit from superadmin_saas_plans';
        END IF;
      END $chk$;
    `);
    await runner.query('ALTER TABLE public."superadmin_saas_plans" DROP CONSTRAINT IF EXISTS "CHK_superadmin_saas_plans_limits"');
    await runner.query(
      'ALTER TABLE public."superadmin_saas_plans" ADD CONSTRAINT "CHK_superadmin_saas_plans_limits" CHECK ((branch_limit IS NULL OR branch_limit >= 0) AND (member_limit IS NULL OR member_limit >= 0) AND (admin_limit IS NULL OR admin_limit >= 0) AND (staff_limit IS NULL OR staff_limit >= 0) AND (sms_credits IS NULL OR sms_credits >= 0) AND (whatsapp_credits IS NULL OR whatsapp_credits >= 0) AND (storage_limit_bytes IS NULL OR storage_limit_bytes >= 0))',
    );
    await runner.query(
      'ALTER TABLE public."superadmin_saas_plans" DROP COLUMN IF EXISTS "locker_limit", DROP COLUMN IF EXISTS "seat_limit"',
    );
  }
}
