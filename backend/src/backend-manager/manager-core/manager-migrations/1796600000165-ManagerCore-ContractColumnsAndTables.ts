// RESPONSIBILITY: Idempotent forward migration adding contract-approved columns and tables (U06-B03/B07, U09-B07, U14-B07, U27/U29, U30-B01).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreContractColumnsAndTables1796600000165 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Adds password_changed_at, user_mfa_backup_codes, admin_holidays, suspension_reason, guardian_name, deposit mode, and branch discount cap. */
export class ManagerCoreContractColumnsAndTables1796600000165 implements MigrationInterface {
  name = 'ManagerCoreContractColumnsAndTables1796600000165';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') THEN
          ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_changed_at timestamptz NULL;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_members') THEN
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS suspension_reason varchar(255) NULL;
          ALTER TABLE public.admin_members ADD COLUMN IF NOT EXISTS guardian_name varchar(120) NULL;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'admin_security_deposits') THEN
          ALTER TABLE public.admin_security_deposits ADD COLUMN IF NOT EXISTS mode varchar(24) NULL;
        END IF;

        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'branches') THEN
          ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS max_manual_discount_percent smallint NULL;
          IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CHK_branches_max_manual_discount_pct') THEN
            ALTER TABLE public.branches ADD CONSTRAINT "CHK_branches_max_manual_discount_pct"
              CHECK (max_manual_discount_percent IS NULL OR (max_manual_discount_percent >= 0 AND max_manual_discount_percent <= 100));
          END IF;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.user_mfa_backup_codes (
        id uuid PRIMARY KEY,
        user_id uuid NOT NULL,
        library_id uuid NULL,
        code_hash varchar(128) NOT NULL,
        used_at timestamptz NULL,
        created_at timestamptz NOT NULL DEFAULT NOW()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_user_mfa_backup_codes_user_hash"
        ON public.user_mfa_backup_codes (user_id, code_hash);
      CREATE INDEX IF NOT EXISTS "IDX_user_mfa_backup_codes_user_unused"
        ON public.user_mfa_backup_codes (user_id)
        WHERE used_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_holidays (
        id uuid PRIMARY KEY,
        library_id uuid NOT NULL,
        branch_id uuid NULL,
        holiday_date date NOT NULL,
        name varchar(120) NOT NULL,
        holiday_type varchar(32) NOT NULL DEFAULT 'PUBLIC',
        is_active boolean NOT NULL DEFAULT true,
        created_by uuid NULL,
        created_at timestamptz NOT NULL DEFAULT NOW(),
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_admin_holidays_type" CHECK (holiday_type IN ('PUBLIC', 'LIBRARY', 'MAINTENANCE', 'EMERGENCY'))
      );
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_admin_holidays_scope_date_active"
        ON public.admin_holidays (library_id, COALESCE(branch_id, '00000000-0000-0000-0000-000000000000'::uuid), holiday_date)
        WHERE deleted_at IS NULL;
      CREATE INDEX IF NOT EXISTS "IDX_admin_holidays_library_date"
        ON public.admin_holidays (library_id, holiday_date)
        WHERE deleted_at IS NULL AND is_active = true;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only non-destructive migration; retained intentionally to preserve security and holiday audit records.
  }
}
