// RESPONSIBILITY: Replace unconditional UNIQUE(library_id, branch_id, locker_code) on admin_lockers with soft-delete-aware partial unique index.
// FLOW: run-master-migrations -> AdminLockersMatrixPartialUniqueActiveCode1796600000144 -> PostgreSQL (public.admin_lockers)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminLockersMatrixPartialUniqueActiveCode1796600000144 implements MigrationInterface {
  public readonly name = 'AdminLockersMatrixPartialUniqueActiveCode1796600000144';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_lockers') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_lockers')
            AND conname = 'UQ_adm_lockers_gym_branch_code'
        ) THEN
          ALTER TABLE public.admin_lockers DROP CONSTRAINT "UQ_adm_lockers_gym_branch_code";
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_lockers')
            AND conname = 'uq_adm_lockers_gym_branch_code'
        ) THEN
          ALTER TABLE public.admin_lockers DROP CONSTRAINT uq_adm_lockers_gym_branch_code;
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_lockers_gym_branch_code";
        DROP INDEX IF EXISTS public.uq_adm_lockers_gym_branch_code;

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_lockers_gym_branch_code_active"
          ON public.admin_lockers (library_id, branch_id, locker_code)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_lockers_gym_branch_code_active";`);
  }
}
