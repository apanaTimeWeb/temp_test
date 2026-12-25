// RESPONSIBILITY: Replace unconditional UNIQUE(library_id) on admin_profile_settings with partial unique index matching ON CONFLICT (library_id) WHERE deleted_at IS NULL (fixes live 42P10 crash).
// FLOW: run-master-migrations -> AdminProfileSettingsPartialUniqueActiveLibrary1796600000150 -> PostgreSQL (public.admin_profile_settings)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminProfileSettingsPartialUniqueActiveLibrary1796600000150 implements MigrationInterface {
  public readonly name = 'AdminProfileSettingsPartialUniqueActiveLibrary1796600000150';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_profile_settings') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.admin_profile_settings') AND conname = 'UQ_adm_prof_set_library_id') THEN
          ALTER TABLE public.admin_profile_settings DROP CONSTRAINT "UQ_adm_prof_set_library_id";
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_prof_set_library_id";

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_prof_set_library_id_active"
          ON public.admin_profile_settings (library_id)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_prof_set_library_id_active";`);
  }
}
