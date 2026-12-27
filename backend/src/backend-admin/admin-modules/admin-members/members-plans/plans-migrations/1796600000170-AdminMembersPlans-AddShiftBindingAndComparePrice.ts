// RESPONSIBILITY: Additive TENANT_DB migration adding shift binding and optional compare price columns to admin_membership_plans.
// FLOW: TypeORM migration runner -> up() adds nullable/defaulted columns + CHECK constraints -> down() drops them cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersPlansAddShiftBindingAndComparePrice1796600000170 implements MigrationInterface {
  name = 'AdminMembersPlansAddShiftBindingAndComparePrice1796600000170';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_membership_plans
        ADD COLUMN IF NOT EXISTS applicable_shift_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS shift_selection_mode varchar(16) NOT NULL DEFAULT 'ALL_SHIFTS',
        ADD COLUMN IF NOT EXISTS compare_price_minor bigint NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_adm_mem_plans_shift_mode'
             AND conrelid = 'public.admin_membership_plans'::regclass
        ) THEN
          ALTER TABLE public.admin_membership_plans
            ADD CONSTRAINT "CHK_adm_mem_plans_shift_mode"
            CHECK (shift_selection_mode IN ('ALL_SHIFTS', 'ANY_ONE', 'ALL_COMBO', 'ANY_SUBSET'));
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_adm_mem_plans_compare_price_nonneg'
             AND conrelid = 'public.admin_membership_plans'::regclass
        ) THEN
          ALTER TABLE public.admin_membership_plans
            ADD CONSTRAINT "CHK_adm_mem_plans_compare_price_nonneg"
            CHECK (compare_price_minor IS NULL OR compare_price_minor >= 0);
        END IF;
      END
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_membership_plans DROP CONSTRAINT IF EXISTS "CHK_adm_mem_plans_compare_price_nonneg"`);
    await queryRunner.query(`ALTER TABLE public.admin_membership_plans DROP CONSTRAINT IF EXISTS "CHK_adm_mem_plans_shift_mode"`);
    await queryRunner.query(`
      ALTER TABLE public.admin_membership_plans
        DROP COLUMN IF EXISTS compare_price_minor,
        DROP COLUMN IF EXISTS shift_selection_mode,
        DROP COLUMN IF EXISTS applicable_shift_ids
    `);
  }
}
