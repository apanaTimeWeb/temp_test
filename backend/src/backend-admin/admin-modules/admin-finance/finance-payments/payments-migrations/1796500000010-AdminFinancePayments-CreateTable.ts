// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_payments (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_payments -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinancePaymentsCreateTable1796500000010 implements MigrationInterface {
  name = 'AdminFinancePaymentsCreateTable1796500000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_payments (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        receipt_number varchar(64) NOT NULL,
        member_id uuid NOT NULL,
        coupon_id uuid,
        payment_date date NOT NULL,
        amount_minor bigint NOT NULL,
        late_fee_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        mode varchar(16) NOT NULL,
        txn_id varchar(120),
        received_by varchar(120),
        status varchar(24) NOT NULL DEFAULT 'PAID',
        remark varchar(255),
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_payments PRIMARY KEY (id),
        CONSTRAINT UQ_adm_pay_gym_receipt UNIQUE (library_id, receipt_number),
        CONSTRAINT CHK_adm_pay_amt_nonneg CHECK (amount_minor >= 0 AND late_fee_minor >= 0),
        CONSTRAINT CHK_adm_pay_mode CHECK (mode IN ('CASH', 'UPI', 'CARD', 'BANK')),
        CONSTRAINT CHK_adm_pay_status CHECK (status IN ('PAID', 'COMPLETED', 'PENDING', 'REVERSED', 'REFUNDED', 'VOIDED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_pay_gym_branch_date
      ON public.admin_payments (library_id, branch_id, payment_date)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_pay_gym_branch_date`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_payments`);
  }
}
