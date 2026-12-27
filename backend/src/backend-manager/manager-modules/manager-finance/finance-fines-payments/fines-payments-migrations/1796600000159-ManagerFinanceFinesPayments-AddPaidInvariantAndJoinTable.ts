// RESPONSIBILITY: Forward TENANT_DB migration enforcing manager_fines settlement bound CHECK and adding manager_fine_payments join table.
// FLOW: TypeORM migration runner -> public.manager_fines, public.manager_fine_payments

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceFinesPaymentsAddPaidInvariantAndJoinTable1796600000159 implements MigrationInterface {
  name = 'ManagerFinanceFinesPaymentsAddPaidInvariantAndJoinTable1796600000159';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        ADD COLUMN IF NOT EXISTS paid_minor bigint NOT NULL DEFAULT 0;
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_mgr_fines_settlement_bound'
             AND conrelid = 'public.manager_fines'::regclass
        ) THEN
          ALTER TABLE public.manager_fines
            ADD CONSTRAINT "CHK_mgr_fines_settlement_bound"
            CHECK (paid_minor >= 0 AND waived_minor >= 0 AND (paid_minor + waived_minor) <= amount_minor);
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_fine_payments (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        fine_id uuid NOT NULL,
        payment_id uuid NOT NULL,
        amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_mgr_fine_payments" PRIMARY KEY (id),
        CONSTRAINT "UQ_mgr_fine_payments_pair" UNIQUE (fine_id, payment_id),
        CONSTRAINT "CHK_mgr_fine_payments_pos" CHECK (amount_minor > 0)
      );
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_fine_payments_fine"
      ON public.manager_fine_payments (library_id, branch_id, fine_id);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_fine_payments_fine";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_fine_payments;`);
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        DROP CONSTRAINT IF EXISTS "CHK_mgr_fines_settlement_bound";
    `);
  }
}
