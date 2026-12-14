// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_security_deposits (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_security_deposits -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceSecurityDepositsCreateTable1796500000013 implements MigrationInterface {
  name = 'AdminFinanceSecurityDepositsCreateTable1796500000013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_security_deposits (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        deposit_amount_minor bigint NOT NULL,
        deduction_amount_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        deduction_reason varchar(255),
        collected_by varchar(120) NOT NULL,
        collected_date date NOT NULL,
        refunded_date date,
        seat_code varchar(32),
        status varchar(24) NOT NULL DEFAULT 'HELD',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_sec_deposits PRIMARY KEY (id),
        CONSTRAINT CHK_adm_sec_dep_amt_nonneg CHECK (deposit_amount_minor >= 0 AND deduction_amount_minor >= 0),
        CONSTRAINT CHK_adm_sec_dep_status CHECK (status IN ('HELD', 'REFUNDED', 'FORFEITED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_sec_dep_gym_status
      ON public.admin_security_deposits (library_id, branch_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_sec_dep_gym_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_security_deposits`);
  }
}
