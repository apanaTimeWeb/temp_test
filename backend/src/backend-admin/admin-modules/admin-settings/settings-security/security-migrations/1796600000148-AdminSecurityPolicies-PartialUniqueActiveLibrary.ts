// RESPONSIBILITY: Replace unconditional UNIQUE(library_id) on admin_security_policies with partial unique index matching ON CONFLICT (library_id) WHERE deleted_at IS NULL (fixes live 42P10 crash on BOTH Admin & Manager).
// FLOW: run-master-migrations -> AdminSecurityPoliciesPartialUniqueActiveLibrary1796600000148 -> PostgreSQL (public.admin_security_policies)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSecurityPoliciesPartialUniqueActiveLibrary1796600000148 implements MigrationInterface {
  public readonly name = 'AdminSecurityPoliciesPartialUniqueActiveLibrary1796600000148';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_security_policies') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.admin_security_policies') AND conname = 'UQ_adm_sec_pol_library_id') THEN
          ALTER TABLE public.admin_security_policies DROP CONSTRAINT "UQ_adm_sec_pol_library_id";
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_sec_pol_library_id";

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_sec_pol_library_id_active"
          ON public.admin_security_policies (library_id)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_sec_pol_library_id_active";`);
  }
}
