// RESPONSIBILITY: Forward additive migration adding branch & source reference metadata columns to public.ledger_entries.
// FLOW: TypeORM migration runner -> up() adds nullable columns & index -> down() drops them safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinancePaymentsAddLedgerMetadataColumns1796600000123 implements MigrationInterface {
  name = 'AdminFinancePaymentsAddLedgerMetadataColumns1796600000123';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.ledger_entries
        ADD COLUMN IF NOT EXISTS branch_id uuid,
        ADD COLUMN IF NOT EXISTS source_type varchar(64),
        ADD COLUMN IF NOT EXISTS source_id uuid,
        ADD COLUMN IF NOT EXISTS entry_date date
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_ledger_entries_branch_source
      ON public.ledger_entries (library_id, branch_id, source_type, source_id)
      WHERE source_id IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_ledger_entries_branch_source`);
    await queryRunner.query(`
      ALTER TABLE public.ledger_entries
        DROP COLUMN IF EXISTS entry_date,
        DROP COLUMN IF EXISTS source_id,
        DROP COLUMN IF EXISTS source_type,
        DROP COLUMN IF EXISTS branch_id
    `);
  }
}
