// RESPONSIBILITY: Forward additive migration adding disbursement metadata columns to public.admin_refunds.
// FLOW: TypeORM migration runner -> up() adds nullable columns -> down() drops columns safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceRefundsAddDisbursementColumns1796600000122 implements MigrationInterface {
  name = 'AdminFinanceRefundsAddDisbursementColumns1796600000122';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_refunds
        ADD COLUMN IF NOT EXISTS transaction_utr varchar(120),
        ADD COLUMN IF NOT EXISTS beneficiary_account varchar(160),
        ADD COLUMN IF NOT EXISTS receipt_number varchar(120),
        ADD COLUMN IF NOT EXISTS notes text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_refunds
        DROP COLUMN IF EXISTS notes,
        DROP COLUMN IF EXISTS receipt_number,
        DROP COLUMN IF EXISTS beneficiary_account,
        DROP COLUMN IF EXISTS transaction_utr
    `);
  }
}
