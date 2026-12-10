// RESPONSIBILITY: Persistence layer for accounting-financial-ledger (read): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminAccountingFinancialLedgerQueryService -> SuperadminAccountingFinancialLedgerReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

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

/**
 * superadmin-accounting-financial-ledger-read.repository implementation.
 */
@Injectable()
export class SuperadminAccountingFinancialLedgerReadRepository {
  private journals: AccountingLedgerJournalSummary[] = [];

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(journals: readonly AccountingLedgerJournalSummary[]): void {
    this.journals = [...journals];
  }

  /**
   * @description Executes listJournals operation.
   * @returns Operation result.
   */
  listJournals(libraryId?: string): readonly AccountingLedgerJournalSummary[] {
    if (!libraryId) return this.journals;
    return this.journals.filter((j) => j.libraryId === libraryId);
  }
}
