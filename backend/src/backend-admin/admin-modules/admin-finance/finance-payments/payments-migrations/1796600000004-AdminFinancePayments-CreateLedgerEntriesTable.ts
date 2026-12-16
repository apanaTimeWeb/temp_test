// RESPONSIBILITY: TypeORM migration creating tenant accounting table public.ledger_entries for Admin & Manager journal postings.
// FLOW: TypeORM migration runner -> up() creates public.ledger_entries -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinancePaymentsCreateLedgerEntriesTable1796600000004 implements MigrationInterface {
  name = 'AdminFinancePaymentsCreateLedgerEntriesTable1796600000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.ledger_entries (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        journal_id uuid NOT NULL,
        account_id varchar(64) NOT NULL,
        direction varchar(16) NOT NULL,
        amount_minor_units bigint NOT NULL,
        currency varchar(8) NOT NULL DEFAULT 'INR',
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT PK_adm_ledger_entries PRIMARY KEY (id),
        CONSTRAINT CHK_adm_ledger_direction CHECK (direction IN ('DEBIT', 'CREDIT')),
        CONSTRAINT CHK_adm_ledger_amount_pos CHECK (amount_minor_units > 0)
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_ledger_entries_gym_journal
      ON public.ledger_entries (library_id, journal_id)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_ledger_entries_gym_account
      ON public.ledger_entries (library_id, account_id, created_at DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_ledger_entries_gym_account`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_ledger_entries_gym_journal`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.ledger_entries`);
  }
}
