// RESPONSIBILITY: Forward idempotent migration adding remaining schema columns for S4 (#1), S5 (#4), S13 (#4), and S30 (#1).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreRemainingSchemaColumns1796600000167 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Adds admin_members (college, preparation_for, remarks, floor, additional_shift_ids), admin_payments.line_items, and maintenance auto-expense columns. */
export class ManagerCoreRemainingSchemaColumns1796600000167 implements MigrationInterface {
  name = 'ManagerCoreRemainingSchemaColumns1796600000167';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_members') THEN
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS college varchar(150) NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS preparation_for varchar(120) NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS remarks text NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS floor varchar(64) NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS additional_shift_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_payments') THEN
          ALTER TABLE public.admin_payments ADD COLUMN IF NOT EXISTS line_items jsonb NULL;
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CHK_admin_payments_line_items_array') THEN
            ALTER TABLE public.admin_payments ADD CONSTRAINT "CHK_admin_payments_line_items_array"
              CHECK (line_items IS NULL OR jsonb_typeof(line_items) = 'array');
          END IF;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'manager_asset_maintenance_logs') THEN
          ALTER TABLE public.manager_asset_maintenance_logs ADD COLUMN IF NOT EXISTS auto_post_to_expenses boolean NOT NULL DEFAULT false;
          ALTER TABLE public.manager_asset_maintenance_logs ADD COLUMN IF NOT EXISTS expense_payment_source varchar(32) NULL;
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CHK_manager_asset_maint_exp_source') THEN
            ALTER TABLE public.manager_asset_maintenance_logs ADD CONSTRAINT "CHK_manager_asset_maint_exp_source"
              CHECK (expense_payment_source IS NULL OR expense_payment_source IN ('PETTY_CASH', 'BANK_DIRECT'));
          END IF;
        END IF;
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only non-destructive migration; retained intentionally to preserve member, payment, and maintenance records.
  }
}
