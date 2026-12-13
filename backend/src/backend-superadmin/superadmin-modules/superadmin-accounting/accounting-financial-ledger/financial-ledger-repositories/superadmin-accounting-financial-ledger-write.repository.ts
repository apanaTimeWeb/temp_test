// RESPONSIBILITY: Persist an internally authorized balanced journal using the host-owned transaction.
// FLOW: SuperadminAccountingFinancialLedgerPostService -> SuperadminAccountingFinancialLedgerWriteRepository -> PostgreSQL (libraries, superadmin_accounting_ledger_journals, superadmin_accounting_ledger_entries)

import { randomUUID } from 'node:crypto';

import { SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';
import { snapshotJournal, type LedgerJournal } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';
import {
  SuperadminAccountingFinancialLedgerInternalException,
  SuperadminAccountingFinancialLedgerLibraryUnavailableException,
} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.js';

import type { EntityManager } from 'typeorm';

/**
 * Transactional write repository for immutable platform ledger journals and entries.
 * Intent: Atomically persist balanced double-entry journals and entries inside a host-owned transaction.
 * Edge Cases: Rejects inactive transactions, missing/soft-deleted libraries, and unbalanced journals.
 * Side Effects: Inserts into `superadmin_accounting_ledger_journals` and `superadmin_accounting_ledger_entries`.
 * AI Notes: Deterministic accountId sort order minimizes concurrent PostgreSQL lock deadlocks.
 */
export class SuperadminAccountingFinancialLedgerWriteRepository {
  /**
   * @description Inserts a validated, balanced double-entry journal and its lines within an active QueryRunner transaction.
   * @param manager - Active transactional TypeORM EntityManager.
   * @param input - Unfrozen ledger journal payload (snapshotted immediately before async SQL).
   * @returns Receipt containing the generated journal UUID and initial revision 0.
   * @throws SuperadminAccountingFinancialLedgerInternalException if no active transaction exists.
   * @throws SuperadminAccountingFinancialLedgerLibraryUnavailableException if the target library is missing or soft-deleted.
   */
  async insert(manager: EntityManager, input: LedgerJournal): Promise<{ id: string; revision: number }> {
    if (manager.queryRunner?.isTransactionActive !== true) {
      throw new SuperadminAccountingFinancialLedgerInternalException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.TRANSACTION_REQUIRED,
        'Ledger journal insertion requires an active database transaction.',
      );
    }
    const j = snapshotJournal(input);
    const id = randomUUID();
    const library = await manager.query(
      'SELECT id FROM public.libraries WHERE id=$1 AND deleted_at IS NULL FOR SHARE',
      [j.libraryId],
    );
    if (!Array.isArray(library) || library.length !== 1 || library[0]?.id !== j.libraryId) {
      throw new SuperadminAccountingFinancialLedgerLibraryUnavailableException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.LIBRARY_UNAVAILABLE,
      );
    }
    await manager.query(
      'INSERT INTO public.superadmin_accounting_ledger_journals(id,library_id,journal_reference,currency,occurred_at,source_type,source_id,reversal_of_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [id, j.libraryId, j.reference, j.currency, j.occurredAt, j.sourceType, j.sourceId, j.reversalOfId],
    );
    // Stable lock ordering reduces concurrent posting deadlocks; DB guards verify scope/currency/account status.
    for (const line of [...j.lines].sort((a, b) => a.accountId.localeCompare(b.accountId))) {
      await manager.query(
        'INSERT INTO public.superadmin_accounting_ledger_entries(id,library_id,journal_id,account_id,direction,amount_minor_units,currency) VALUES ($1,$2,$3,$4,$5,$6,$7)',
        [randomUUID(), j.libraryId, id, line.accountId, line.direction, line.amountMinorUnits, j.currency],
      );
    }
    return { id, revision: 0 };
  }
}
