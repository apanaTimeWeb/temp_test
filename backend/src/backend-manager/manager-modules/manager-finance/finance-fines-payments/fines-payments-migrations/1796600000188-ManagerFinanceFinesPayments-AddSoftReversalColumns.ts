import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceFinesPaymentsAddSoftReversalColumns1796600000188 implements MigrationInterface {
  name = 'ManagerFinanceFinesPaymentsAddSoftReversalColumns1796600000188';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fine_payments
        ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ NULL,
        ADD COLUMN IF NOT EXISTS reversed_by VARCHAR(120) NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_fine_pay_active_payment"
        ON public.manager_fine_payments (library_id, payment_id)
        WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_fine_pay_active_payment"`);
    await queryRunner.query(`
      ALTER TABLE public.manager_fine_payments
        DROP COLUMN IF EXISTS reversed_by,
        DROP COLUMN IF EXISTS deleted_at
    `);
  }
}
