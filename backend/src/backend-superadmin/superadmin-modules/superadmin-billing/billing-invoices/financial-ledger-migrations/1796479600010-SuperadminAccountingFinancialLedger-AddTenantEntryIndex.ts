// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration indexing platform ledger entries by library_id and created_at.
// FLOW: migration runner -> SuperadminAccountingFinancialLedgerAddTenantEntryIndex1796479600010 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminAccountingFinancialLedgerAddTenantEntryIndex1796479600010 implements MigrationInterface {
  public readonly name = 'SuperadminAccountingFinancialLedgerAddTenantEntryIndex1796479600010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_ledger_entries_gym_created" ON public."superadmin_accounting_ledger_entries" ("library_id", "created_at")',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_ledger_entries_gym_created"');
  }
}
