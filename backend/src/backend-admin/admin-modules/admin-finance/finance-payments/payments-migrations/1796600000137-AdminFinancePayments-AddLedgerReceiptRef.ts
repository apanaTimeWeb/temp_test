// RESPONSIBILITY: Forward additive reversible migration adding nullable receipt_number column to public.ledger_entries (AD-U21-B14).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> AdminFinancePaymentsAddLedgerReceiptRef1796600000137 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinancePaymentsAddLedgerReceiptRef1796600000137 implements MigrationInterface {
  public readonly name = 'AdminFinancePaymentsAddLedgerReceiptRef1796600000137';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.ledger_entries
        ADD COLUMN IF NOT EXISTS receipt_number varchar(80) NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query(`
      ALTER TABLE public.ledger_entries
        DROP COLUMN IF EXISTS receipt_number
    `);
  }
}
