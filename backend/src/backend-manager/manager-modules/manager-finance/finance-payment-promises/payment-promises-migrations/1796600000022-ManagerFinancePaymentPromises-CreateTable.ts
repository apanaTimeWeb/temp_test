// RESPONSIBILITY: TENANT_DB migration creating manager_payment_promises with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_payment_promises

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinancePaymentPromisesCreateTable1796600000022 implements MigrationInterface {
  name = 'ManagerFinancePaymentPromisesCreateTable1796600000022';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_payment_promises (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        promised_amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        expected_date date NOT NULL,
        times_changed integer NOT NULL DEFAULT 0,
        status varchar(32) NOT NULL DEFAULT 'PENDING',
        fulfilled_date date NULL,
        notes varchar(255) NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_ptp" PRIMARY KEY (id),
        CONSTRAINT "CHK_mgr_ptp_amt_pos" CHECK (promised_amount_minor >= 0 AND times_changed >= 0),
        CONSTRAINT "CHK_mgr_ptp_status" CHECK (status IN ('PENDING', 'OVERDUE', 'FULFILLED', 'BROKEN'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_ptp_gym_br_status"
      ON public.manager_payment_promises (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_ptp_member"
      ON public.manager_payment_promises (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_ptp_member";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_ptp_gym_br_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_payment_promises;`);
  }
}
