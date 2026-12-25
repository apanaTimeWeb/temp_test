// RESPONSIBILITY: Forward additive reversible migration adding nullable historical snapshot columns to public.admin_payments (AD-U17-B16).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminFinancePaymentsAddHistoricalSnapshotColumns1796600000135 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinancePaymentsAddHistoricalSnapshotColumns1796600000135 implements MigrationInterface {
  public readonly name = 'AdminFinancePaymentsAddHistoricalSnapshotColumns1796600000135';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_payments
        ADD COLUMN IF NOT EXISTS plan_name varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS shift_name varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS period_start date NULL,
        ADD COLUMN IF NOT EXISTS period_end date NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.admin_payments
        DROP COLUMN IF EXISTS period_end,
        DROP COLUMN IF EXISTS period_start,
        DROP COLUMN IF EXISTS shift_name,
        DROP COLUMN IF EXISTS plan_name
    `);
  }
}
