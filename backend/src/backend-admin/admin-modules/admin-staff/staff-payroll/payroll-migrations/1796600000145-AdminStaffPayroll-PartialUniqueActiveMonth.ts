// RESPONSIBILITY: Replace unconditional UNIQUE(library_id, staff_id, payroll_month) on admin_staff_payrolls with soft-delete-aware partial unique index.
// FLOW: run-master-migrations -> AdminStaffPayrollPartialUniqueActiveMonth1796600000145 -> PostgreSQL (public.admin_staff_payrolls)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffPayrollPartialUniqueActiveMonth1796600000145 implements MigrationInterface {
  public readonly name = 'AdminStaffPayrollPartialUniqueActiveMonth1796600000145';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_staff_payrolls') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conrelid = to_regclass('public.admin_staff_payrolls')
            AND conname = 'UQ_adm_stf_pay_staff_mo'
        ) THEN
          ALTER TABLE public.admin_staff_payrolls DROP CONSTRAINT "UQ_adm_stf_pay_staff_mo";
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_stf_pay_staff_mo";
        DROP INDEX IF EXISTS public.uq_adm_stf_pay_staff_mo;

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_stf_pay_staff_mo_active"
          ON public.admin_staff_payrolls (library_id, staff_id, payroll_month)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_stf_pay_staff_mo_active";`);
  }
}
