// RESPONSIBILITY: Forward idempotent migration backfilling public.admin_security_deposits.mode from ledger_entries (MGR-27.1).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreBackfillDepositMode1796600000168 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Safely backfills NULL/blank public.admin_security_deposits.mode from SECURITY_DEPOSIT DEBIT ledger entries without overwriting existing modes. */
export class ManagerCoreBackfillDepositMode1796600000168 implements MigrationInterface {
  name = 'ManagerCoreBackfillDepositMode1796600000168';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
            FROM information_schema.tables
           WHERE table_schema = 'public' AND table_name = 'admin_security_deposits'
        ) THEN
          ALTER TABLE public.admin_security_deposits ADD COLUMN IF NOT EXISTS mode varchar(24) NULL;

          IF EXISTS (
            SELECT 1
              FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'ledger_entries' AND column_name = 'source_type'
          ) AND EXISTS (
            SELECT 1
              FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'ledger_entries' AND column_name = 'source_id'
          ) THEN
            UPDATE public.admin_security_deposits d
               SET mode = CASE le.account_id
                            WHEN 'UPI_CLEARING' THEN 'UPI'
                            WHEN 'BANK_SETTLEMENT' THEN 'BANK_TRANSFER'
                            WHEN 'CARD_CLEARING' THEN 'CARD'
                            WHEN 'CARD_SETTLEMENT' THEN 'CARD'
                            WHEN 'CASH_RECEIPTS' THEN 'CASH'
                            ELSE NULL
                          END
              FROM (
                SELECT DISTINCT ON (library_id, source_id)
                       library_id,
                       source_id,
                       account_id
                  FROM public.ledger_entries
                 WHERE source_type = 'SECURITY_DEPOSIT'
                   AND direction = 'DEBIT'
                   AND source_id IS NOT NULL
                   AND account_id IN ('UPI_CLEARING', 'BANK_SETTLEMENT', 'CARD_CLEARING', 'CARD_SETTLEMENT', 'CASH_RECEIPTS')
                 ORDER BY library_id, source_id, created_at ASC, id ASC
              ) le
             WHERE d.library_id = le.library_id
               AND d.id = le.source_id
               AND (d.mode IS NULL OR BTRIM(d.mode) = '');
          END IF;
        END IF;
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Forward-only non-destructive backfill migration; retained intentionally to preserve deposit mode audit accuracy.
  }
}
