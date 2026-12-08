// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';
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
    if (
      !actor?.actorId ||
      (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') ||
      !actor.permissions.includes('superadmin.accounting.ledger.view')
    ) {
      throw new ForbiddenException('ACCOUNTING.LEDGER.FORBIDDEN');
    }

    const items = this.readRepo.listJournals(libraryId);
    const balancedCount = items.filter((j) => j.totalDebitMinor === j.totalCreditMinor).length;

    return {
      total: items.length,
      items,
      balancedCount,
    };
  }
}
