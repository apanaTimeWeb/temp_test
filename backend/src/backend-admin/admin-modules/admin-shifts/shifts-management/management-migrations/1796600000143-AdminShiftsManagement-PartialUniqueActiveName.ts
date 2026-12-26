// RESPONSIBILITY: Replace unconditional UNIQUE(library_id, branch_id, name) on admin_shifts with soft-delete-aware partial unique index.
// FLOW: run-master-migrations -> AdminShiftsManagementPartialUniqueActiveName1796600000143 -> PostgreSQL (public.admin_shifts)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminShiftsManagementPartialUniqueActiveName1796600000143 implements MigrationInterface {
  public readonly name = 'AdminShiftsManagementPartialUniqueActiveName1796600000143';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_shifts') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_shifts')
            AND conname = 'UQ_adm_shifts_gym_branch_name'
        ) THEN
          ALTER TABLE public.admin_shifts DROP CONSTRAINT "UQ_adm_shifts_gym_branch_name";
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_shifts')
            AND conname = 'uq_adm_shifts_gym_branch_name'
        ) THEN
          ALTER TABLE public.admin_shifts DROP CONSTRAINT uq_adm_shifts_gym_branch_name;
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_shifts_gym_branch_name";
        DROP INDEX IF EXISTS public.uq_adm_shifts_gym_branch_name;

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_shifts_gym_branch_name_active"
          ON public.admin_shifts (library_id, branch_id, name)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_shifts_gym_branch_name_active";`);
  }
}
