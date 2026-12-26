// RESPONSIBILITY: Forward TENANT_DB migration adding paid_minor column for partial FIFO fine settlement.
// FLOW: TypeORM migration runner -> public.manager_fines

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceCollectFeeAddFinesPaidMinor1796600000158 implements MigrationInterface {
  name = 'ManagerFinanceCollectFeeAddFinesPaidMinor1796600000158';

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
           WHERE conname = 'CHK_mgr_fines_paid_nonneg'
             AND conrelid = 'public.manager_fines'::regclass
        ) THEN
          ALTER TABLE public.manager_fines
            ADD CONSTRAINT "CHK_mgr_fines_paid_nonneg" CHECK (paid_minor >= 0);
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        DROP CONSTRAINT IF EXISTS "CHK_mgr_fines_paid_nonneg";
    `);
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        DROP COLUMN IF EXISTS paid_minor;
    `);
  }
}
