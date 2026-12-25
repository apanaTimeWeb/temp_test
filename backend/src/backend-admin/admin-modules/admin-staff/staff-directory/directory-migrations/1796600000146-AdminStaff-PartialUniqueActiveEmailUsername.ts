// RESPONSIBILITY: Replace unconditional UNIQUE(library_id, email) and UNIQUE(library_id, username) on admin_staff with soft-delete-aware partial unique indexes.
// FLOW: run-master-migrations -> AdminStaffPartialUniqueActiveEmailUsername1796600000146 -> PostgreSQL (public.admin_staff)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffPartialUniqueActiveEmailUsername1796600000146 implements MigrationInterface {
  public readonly name = 'AdminStaffPartialUniqueActiveEmailUsername1796600000146';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_staff') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.admin_staff') AND conname = 'UQ_adm_staff_gym_email') THEN
          ALTER TABLE public.admin_staff DROP CONSTRAINT "UQ_adm_staff_gym_email";
        END IF;
        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.admin_staff') AND conname = 'UQ_adm_staff_gym_username') THEN
          ALTER TABLE public.admin_staff DROP CONSTRAINT "UQ_adm_staff_gym_username";
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_staff_gym_email";
        DROP INDEX IF EXISTS public."UQ_adm_staff_gym_username";

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_staff_gym_email_active"
          ON public.admin_staff (library_id, lower(email))
          WHERE deleted_at IS NULL;

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_staff_gym_username_active"
          ON public.admin_staff (library_id, lower(username))
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_staff_gym_email_active";`);
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_staff_gym_username_active";`);
  }
}
