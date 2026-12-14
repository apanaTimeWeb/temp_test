// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_refunds (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_refunds -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceRefundsCreateTable1796500000012 implements MigrationInterface {
  name = 'AdminFinanceRefundsCreateTable1796500000012';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_refunds (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        payment_id uuid,
        security_deposit_id uuid,
        exit_date date,
        deposit_held_minor bigint NOT NULL DEFAULT 0,
        deduction_amount_minor bigint NOT NULL DEFAULT 0,
        refund_amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        reason varchar(255) NOT NULL,
        payment_method varchar(80),
        rejection_reason varchar(255),
        processed_date date,
        status varchar(24) NOT NULL DEFAULT 'REQUESTED',
        processed_by varchar(120),
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_refunds PRIMARY KEY (id),
        CONSTRAINT CHK_adm_ref_amt_pos CHECK (refund_amount_minor > 0),
        CONSTRAINT CHK_adm_ref_status CHECK (status IN ('PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED', 'REJECTED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_ref_gym_status
      ON public.admin_refunds (library_id, branch_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_ref_gym_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_refunds`);
  }
}
