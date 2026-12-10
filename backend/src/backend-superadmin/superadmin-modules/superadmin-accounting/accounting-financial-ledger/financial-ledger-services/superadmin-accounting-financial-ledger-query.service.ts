// RESPONSIBILITY: Application service for accounting-financial-ledger (query): orchestrates SuperadminAccountingFinancialLedgerReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAccountingFinancialLedgerQueryController -> SuperadminAccountingFinancialLedgerQueryService -> SuperadminAccountingFinancialLedgerReadRepository

import { ForbiddenException, Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminAccountingFinancialLedgerReadRepository,
  type AccountingLedgerJournalSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';

/**
 * superadmin-accounting-financial-ledger-query.service implementation.
 */
@Injectable()
export class SuperadminAccountingFinancialLedgerQueryService {
  constructor(private readonly readRepo: SuperadminAccountingFinancialLedgerReadRepository) {}

  listJournals(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    libraryId?: string,
  ): {
    readonly total: number;
    readonly items: readonly AccountingLedgerJournalSummary[];
    readonly balancedCount: number;
  } {
    assertSuperadminActor(actor, 'superadmin.accounting.ledger.view', 'ACCOUNTING.LEDGER.FORBIDDEN');

    const items = this.readRepo.listJournals(libraryId);
    const balancedCount = items.filter((j) => j.totalDebitMinor === j.totalCreditMinor).length;

    return {
      total: items.length,
      items,
      balancedCount,
    };
  }
}
