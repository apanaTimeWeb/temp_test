// RESPONSIBILITY: Forward additive CHECK constraints on public.admin_security_deposits (AD-U21-B15).
// FLOW: TENANT_DB migration runner -> adds deduction <= deposit & deposit > 0 NOT VALID constraints safely.

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceSecurityDepositsAddCheckConstraints1796600000121 implements MigrationInterface {
  name = 'AdminFinanceSecurityDepositsAddCheckConstraints1796600000121';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conrelid = 'public.admin_security_deposits'::regclass
             AND LOWER(conname) = LOWER('CHK_adm_sec_dep_pos')
        ) THEN
          ALTER TABLE public.admin_security_deposits
            ADD CONSTRAINT "CHK_adm_sec_dep_pos" CHECK (deposit_amount_minor > 0) NOT VALID;
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conrelid = 'public.admin_security_deposits'::regclass
             AND LOWER(conname) = LOWER('CHK_adm_sec_dep_ded_lte_dep')
        ) THEN
          ALTER TABLE public.admin_security_deposits
            ADD CONSTRAINT "CHK_adm_sec_dep_ded_lte_dep" CHECK (deduction_amount_minor >= 0 AND deduction_amount_minor <= deposit_amount_minor) NOT VALID;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_security_deposits DROP CONSTRAINT IF EXISTS "CHK_adm_sec_dep_ded_lte_dep";`);
    await queryRunner.query(`ALTER TABLE public.admin_security_deposits DROP CONSTRAINT IF EXISTS chk_adm_sec_dep_ded_lte_dep;`);
    await queryRunner.query(`ALTER TABLE public.admin_security_deposits DROP CONSTRAINT IF EXISTS "CHK_adm_sec_dep_pos";`);
    await queryRunner.query(`ALTER TABLE public.admin_security_deposits DROP CONSTRAINT IF EXISTS chk_adm_sec_dep_pos;`);
  }
}
