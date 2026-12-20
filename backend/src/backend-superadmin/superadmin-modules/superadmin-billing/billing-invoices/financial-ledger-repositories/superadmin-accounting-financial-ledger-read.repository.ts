// RESPONSIBILITY: Persistence layer for accounting-financial-ledger (read): parameterized PostgreSQL data access; ORM rows never leave this layer (Rule 7, Rule 89).
// FLOW: SuperadminAccountingFinancialLedgerQueryService -> SuperadminAccountingFinancialLedgerReadRepository -> PostgreSQL (superadmin_accounting_ledger_journals, superadmin_accounting_ledger_entries)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';
import { SuperadminAccountingFinancialLedgerInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.js';

import type { DataSource } from 'typeorm';

export interface AccountingLedgerJournalSummary {
  readonly journalId: string;
  readonly libraryId: string;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly totalDebitMinor: string;
  readonly totalCreditMinor: string;
  readonly currency: string;
  readonly postedAt: string;
}

export interface AccountingLedgerJournalFilter {
  readonly libraryId?: string;
  readonly page: number;
  readonly limit: number;
}

export interface AccountingLedgerJournalPage {
  readonly items: readonly AccountingLedgerJournalSummary[];
  readonly total: number;
}

interface JournalAggregateRow {
  readonly journal_id: string;
  readonly library_id: string;
  readonly reference_type: string;
  readonly reference_id: string;
  readonly total_debit_minor: string;
  readonly total_credit_minor: string;
  readonly currency: string;
  readonly posted_at: string | Date;
}

interface TotalCountRow {
  readonly total: number | string;
}

/**
 * Parameterized read repository for platform financial ledger journals.
 * Intent: Query PostgreSQL ledger journals and aggregated debit/credit totals without leaking ORM entities.
 * Edge Cases: Supports offline unit-test seeding only when no initialized DataSource is injected; never swallows live DB errors.
 * Side Effects: Read-only SELECT queries.
 * AI Notes: Platform-scoped MASTER_DB tables; optional libraryId narrows results to a single tenant library.
 */
@Injectable()
export class SuperadminAccountingFinancialLedgerReadRepository {
  private journals: AccountingLedgerJournalSummary[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds in-memory journal summaries strictly for isolated offline unit tests when DataSource is absent.
   * @param journals - Deterministic test journal summary records.
   */
  seed(journals: readonly AccountingLedgerJournalSummary[]): void {
    this.journals = [...journals];
    this.seeded = true;
  }

  /**
   * @description Lists seeded journals synchronously for legacy unit-test compatibility.
   * @param libraryId - Optional library UUID filter.
   * @returns Filtered journal summary records from seeded test state.
   */
  listJournals(libraryId?: string): readonly AccountingLedgerJournalSummary[] {
    if (!libraryId) return this.journals;
    return this.journals.filter((j) => j.libraryId === libraryId);
  }

  /**
   * @description Lists paginated platform ledger journals with aggregated DEBIT and CREDIT totals from PostgreSQL.
   * @param filter - Optional libraryId filter and 1-indexed pagination bounds.
   * @returns Paginated journal summaries and total matching row count.
   * @throws SuperadminAccountingFinancialLedgerInternalException when PostgreSQL query execution fails.
   */
  async listJournalsAsync(filter: AccountingLedgerJournalFilter): Promise<AccountingLedgerJournalPage> {
    const offset = (filter.page - 1) * filter.limit;

    if (this.dataSource?.isInitialized) {
      try {
        const countRows = (await this.dataSource.query(
          `SELECT count(*)::int AS total
           FROM public.superadmin_accounting_ledger_journals j
           WHERE ($1::uuid IS NULL OR j.library_id = $1::uuid)`,
          [filter.libraryId ?? null],
        )) as TotalCountRow[];

        const total = Number(countRows[0]?.total ?? 0);
        if (total === 0) {
          return { items: [], total: 0 };
        }

        const rows = (await this.dataSource.query(
          `SELECT j.id AS journal_id,
                  j.library_id AS library_id,
                  j.source_type AS reference_type,
                  j.journal_reference AS reference_id,
                  COALESCE(SUM(CASE WHEN e.direction = 'DEBIT' THEN e.amount_minor_units ELSE 0 END), 0)::text AS total_debit_minor,
                  COALESCE(SUM(CASE WHEN e.direction = 'CREDIT' THEN e.amount_minor_units ELSE 0 END), 0)::text AS total_credit_minor,
                  j.currency AS currency,
                  j.occurred_at AS posted_at
           FROM public.superadmin_accounting_ledger_journals j
           LEFT JOIN public.superadmin_accounting_ledger_entries e
             ON e.journal_id = j.id AND e.library_id = j.library_id AND e.currency = j.currency
           WHERE ($1::uuid IS NULL OR j.library_id = $1::uuid)
           GROUP BY j.id, j.library_id, j.source_type, j.journal_reference, j.currency, j.occurred_at
           ORDER BY j.occurred_at DESC, j.id DESC
           LIMIT $2 OFFSET $3`,
          [filter.libraryId ?? null, filter.limit, offset],
        )) as JournalAggregateRow[];

        const items: AccountingLedgerJournalSummary[] = rows.map((row) => ({
          journalId: row.journal_id,
          libraryId: row.library_id,
          referenceType: row.reference_type,
          referenceId: row.reference_id,
          totalDebitMinor: String(row.total_debit_minor),
          totalCreditMinor: String(row.total_credit_minor),
          currency: row.currency,
          postedAt:
            row.posted_at instanceof Date
              ? Number.isNaN(row.posted_at.getTime()) ? '' : row.posted_at.toISOString()
              : row.posted_at ? String(row.posted_at) : '',
        }));

        return { items, total };
      } catch (err) {
        if (err instanceof SuperadminAccountingFinancialLedgerInternalException) {
          throw err;
        }
        throw new SuperadminAccountingFinancialLedgerInternalException(
          SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.QUERY_FAILED,
          'Failed to query platform financial ledger journals from PostgreSQL.',
        );
      }
    }

    if (!this.seeded) {
      throw new SuperadminAccountingFinancialLedgerInternalException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.QUERY_FAILED,
        'PostgreSQL DataSource is not initialized for financial ledger queries.',
      );
    }

    const filtered = this.listJournals(filter.libraryId);
    return {
      items: filtered.slice(offset, offset + filter.limit),
      total: filtered.length,
    };
  }
}
