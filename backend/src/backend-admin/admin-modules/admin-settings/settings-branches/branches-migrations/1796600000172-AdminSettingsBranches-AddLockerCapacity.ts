// RESPONSIBILITY: Additive TENANT_DB migration adding optional locker_capacity column to admin_branch_settings.
// FLOW: TypeORM migration runner -> up() adds locker_capacity (default 0 = no hard cap) + CHECK constraint -> down() drops them cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsBranchesAddLockerCapacity1796600000172 implements MigrationInterface {
  name = 'AdminSettingsBranchesAddLockerCapacity1796600000172';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_branch_settings
        ADD COLUMN IF NOT EXISTS locker_capacity integer NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_adm_br_set_locker_cap'
             AND conrelid = 'public.admin_branch_settings'::regclass
        ) THEN
          ALTER TABLE public.admin_branch_settings
            ADD CONSTRAINT "CHK_adm_br_set_locker_cap"
            CHECK (locker_capacity >= 0);
        END IF;
      END
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_branch_settings DROP CONSTRAINT IF EXISTS "CHK_adm_br_set_locker_cap"`);
    await queryRunner.query(`
      ALTER TABLE public.admin_branch_settings
        DROP COLUMN IF EXISTS locker_capacity
    `);
  }
}
