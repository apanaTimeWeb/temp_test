import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffPayrollCreateTable1796500000028 implements MigrationInterface {
  name = 'AdminStaffPayrollCreateTable1796500000028';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_staff_payrolls (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        staff_id uuid NOT NULL,
        payroll_month varchar(7) NOT NULL,
        gross_amount_minor bigint NOT NULL,
        allowances_minor bigint NOT NULL DEFAULT 0,
        deductions_minor bigint NOT NULL DEFAULT 0,
        advance_salary_deduction_minor bigint NOT NULL DEFAULT 0,
        net_amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        status varchar(16) NOT NULL DEFAULT 'PENDING',
        payment_method varchar(40) NULL,
        transaction_ref varchar(120) NULL,
        attendance_stats jsonb NULL,
        disbursed_at timestamptz NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_stf_pay_amt_nonneg" CHECK (gross_amount_minor >= 0 AND deductions_minor >= 0 AND net_amount_minor >= 0),
        CONSTRAINT "CHK_adm_stf_pay_status" CHECK (status IN ('PENDING', 'DISBURSED', 'ON_HOLD'))
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_stf_pay_staff_mo"
      ON public.admin_staff_payrolls (library_id, staff_id, payroll_month)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_stf_pay_gym_mo_st"
      ON public.admin_staff_payrolls (library_id, payroll_month, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_stf_pay_gym_mo_st"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_stf_pay_staff_mo"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_staff_payrolls`);
  }
}
