// RESPONSIBILITY: Replace unconditional UNIQUE(library_id, branch_id, seat_code) on admin_seats with soft-delete-aware partial unique index (handles PG-folded lowercase name).
// FLOW: run-master-migrations -> AdminSeatsManagementPartialUniqueActiveCodeFix1796600000151 -> PostgreSQL (public.admin_seats)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSeatsManagementPartialUniqueActiveCodeFix1796600000151 implements MigrationInterface {
  public readonly name = 'AdminSeatsManagementPartialUniqueActiveCodeFix1796600000151';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_seats') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_seats')
            AND conname = 'UQ_adm_seats_gym_branch_code'
        ) THEN
          ALTER TABLE public.admin_seats DROP CONSTRAINT "UQ_adm_seats_gym_branch_code";
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_seats')
            AND conname = 'uq_adm_seats_gym_branch_code'
        ) THEN
          ALTER TABLE public.admin_seats DROP CONSTRAINT uq_adm_seats_gym_branch_code;
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_seats_gym_branch_code";
        DROP INDEX IF EXISTS public.uq_adm_seats_gym_branch_code;

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_seats_gym_branch_code_active"
          ON public.admin_seats (library_id, branch_id, seat_code)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_seats_gym_branch_code_active";`);
  }
}
