// RESPONSIBILITY: Forward TENANT_DB migration adding turnover_verified_at & partial unique active index on manager_member_attendances (U25-B03, U25-B08, U25-B13).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerAttendanceDailyTurnoverVerifiedAndPartialUnique1796600000162 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds nullable `turnover_verified_at` so Floor Turnover Queue clears persistently
 * without changing canonical `PRESENT` status relied upon by sibling modules,
 * and replaces non-partial `UQ_mgr_mem_att_member_date` with a partial unique index
 * (`WHERE deleted_at IS NULL`) so soft-deleted rows are never silently revived.
 */
export class ManagerAttendanceDailyTurnoverVerifiedAndPartialUnique1796600000162 implements MigrationInterface {
  name = 'ManagerAttendanceDailyTurnoverVerifiedAndPartialUnique1796600000162';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'manager_member_attendances'
        ) THEN
          ALTER TABLE public.manager_member_attendances
            ADD COLUMN IF NOT EXISTS turnover_verified_at timestamptz NULL;

          ALTER TABLE public.manager_member_attendances
            DROP CONSTRAINT IF EXISTS "UQ_mgr_mem_att_member_date";

          CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_mem_att_member_date_active"
            ON public.manager_member_attendances (library_id, member_id, attendance_date)
            WHERE deleted_at IS NULL;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS public."UQ_mgr_mem_att_member_date_active";
    `);
    await queryRunner.query(`
      ALTER TABLE public.manager_member_attendances
        DROP COLUMN IF EXISTS turnover_verified_at;
    `);
  }
}
