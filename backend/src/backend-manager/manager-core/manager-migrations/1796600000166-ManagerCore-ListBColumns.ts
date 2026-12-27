// RESPONSIBILITY: Forward idempotent migration adding List B business columns across admin_members, maintenance logs, referrals, and fines.
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreListBColumns1796600000166 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Adds blood_group/medical_issues/disability (S5), priority/maintenance_type (S30), planned_method (S8), and add_to_renewal (S19). */
export class ManagerCoreListBColumns1796600000166 implements MigrationInterface {
  name = 'ManagerCoreListBColumns1796600000166';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_members') THEN
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS blood_group varchar(16) NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS medical_issues varchar(500) NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS disability varchar(255) NULL;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'manager_asset_maintenance_logs') THEN
          ALTER TABLE public.manager_asset_maintenance_logs ADD COLUMN IF NOT EXISTS priority varchar(24) NOT NULL DEFAULT 'ROUTINE';
          ALTER TABLE public.manager_asset_maintenance_logs ADD COLUMN IF NOT EXISTS maintenance_type varchar(32) NOT NULL DEFAULT 'PREVENTIVE';
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CHK_manager_asset_maint_priority') THEN
            ALTER TABLE public.manager_asset_maintenance_logs ADD CONSTRAINT "CHK_manager_asset_maint_priority"
              CHECK (priority IN ('ROUTINE', 'URGENT', 'EMERGENCY'));
          END IF;
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CHK_manager_asset_maint_type') THEN
            ALTER TABLE public.manager_asset_maintenance_logs ADD CONSTRAINT "CHK_manager_asset_maint_type"
              CHECK (maintenance_type IN ('PREVENTIVE', 'BREAKDOWN', 'INSPECTION'));
          END IF;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_referrals') THEN
          ALTER TABLE public.admin_referrals ADD COLUMN IF NOT EXISTS planned_method varchar(32) NULL;
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CHK_admin_referrals_planned_method') THEN
            ALTER TABLE public.admin_referrals ADD CONSTRAINT "CHK_admin_referrals_planned_method"
              CHECK (planned_method IS NULL OR planned_method IN ('FEE_ADJUSTMENT', 'CASH_UPI'));
          END IF;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'manager_fines') THEN
          ALTER TABLE public.manager_fines ADD COLUMN IF NOT EXISTS add_to_renewal boolean NOT NULL DEFAULT false;
        END IF;
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only non-destructive migration; retained intentionally to preserve member, maintenance, referral, and fine history.
  }
}
