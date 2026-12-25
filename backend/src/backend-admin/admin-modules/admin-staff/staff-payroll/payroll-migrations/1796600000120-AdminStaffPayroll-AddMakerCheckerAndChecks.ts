// RESPONSIBILITY: Forward-only migration adding maker-checker created_by column and full non-negative CHECK constraints on admin_staff_payrolls (AD-U30-B03, AD-U30-B05).
// FLOW: TypeORM migration runner -> public.admin_staff_payrolls (TENANT_DB)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffPayrollAddMakerCheckerAndChecks1796600000120 implements MigrationInterface {
  name = 'AdminStaffPayrollAddMakerCheckerAndChecks1796600000120';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff_payrolls
        ADD COLUMN IF NOT EXISTS created_by uuid NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_staff_payrolls
        DROP CONSTRAINT IF EXISTS "CHK_adm_stf_pay_amt_nonneg"
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_staff_payrolls
        ADD CONSTRAINT "CHK_adm_stf_pay_amt_nonneg"
        CHECK (
          gross_amount_minor >= 0
          AND allowances_minor >= 0
          AND deductions_minor >= 0
          AND advance_salary_deduction_minor >= 0
          AND net_amount_minor >= 0
        ) NOT VALID
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff_payrolls
        DROP CONSTRAINT IF EXISTS "CHK_adm_stf_pay_amt_nonneg"
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_staff_payrolls
        ADD CONSTRAINT "CHK_adm_stf_pay_amt_nonneg"
        CHECK (gross_amount_minor >= 0 AND deductions_minor >= 0 AND net_amount_minor >= 0)
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_staff_payrolls
        DROP COLUMN IF EXISTS created_by
    `);
  }
}
