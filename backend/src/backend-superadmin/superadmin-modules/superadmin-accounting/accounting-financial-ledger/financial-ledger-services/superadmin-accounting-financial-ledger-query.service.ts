// RESPONSIBILITY: Application service for accounting-financial-ledger (query): orchestrates SuperadminAccountingFinancialLedgerReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminAccountingFinancialLedgerQueryController -> SuperadminAccountingFinancialLedgerQueryService -> SuperadminAccountingFinancialLedgerReadRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { buildPaginationMeta } from '@/core/utils/pagination.utils.js';

import {
  SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS,
  SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS,
  SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-constants/superadmin-accounting-financial-ledger-constants.js';
import { isLedgerUuid } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-domain/superadmin-accounting-financial-ledger-journal.domain.js';
import { SuperadminAccountingFinancialLedgerValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-exceptions/superadmin-accounting-financial-ledger-exceptions.js';
import {
  SuperadminAccountingFinancialLedgerReadRepository,
  type AccountingLedgerJournalSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-repositories/superadmin-accounting-financial-ledger-read.repository.js';

import type { PaginationMeta } from '@/core/types/pagination.types.js';

export interface ListJournalsQueryInput {
  readonly libraryId?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface ListJournalsResult {
  readonly total: number;
  readonly items: readonly AccountingLedgerJournalSummary[];
  readonly balancedCount: number;
  readonly meta: PaginationMeta;
}

/**
 * Application query service for platform financial ledger journals.
 * Intent: Enforce actor authorization, validate filter bounds, and compute balanced-journal counts over repository results.
 * Edge Cases: Rejects malformed libraryId UUIDs and out-of-range pagination values before querying PostgreSQL.
 * Side Effects: None (read-only).
 * AI Notes: Never imports TypeORM entities directly (Rule 89).
 */
@Injectable()
export class SuperadminAccountingFinancialLedgerQueryService {
  constructor(private readonly readRepo: SuperadminAccountingFinancialLedgerReadRepository) {}

  /**
   * @description Lists paginated platform financial ledger journals with optional libraryId filtering.
   * @param actor - Verified superadmin actor context extracted from JWT guard.
   * @param query - Optional libraryId UUID filter and pagination parameters.
   * @returns Promise resolving to total count, journal summaries, balanced count, and PaginationMeta.
   * @throws SuperadminCoreForbiddenException if actor lacks `superadmin.accounting.ledger.view`.
   * @throws SuperadminAccountingFinancialLedgerValidationException if libraryId or pagination bounds are invalid.
   */
  async listJournals(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    query: ListJournalsQueryInput = {},
  ): Promise<ListJournalsResult> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_PERMISSIONS.VIEW,
      SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.FORBIDDEN,
    );

    const libraryId = query.libraryId;
    if (libraryId !== undefined && !isLedgerUuid(libraryId)) {
      throw new SuperadminAccountingFinancialLedgerValidationException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.VALIDATION_FAILED,
        'libraryId must be a valid UUID.',
      );
    }

    const page = query.page ?? SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS.DEFAULT_PAGE;
    const limit = query.limit ?? SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS.DEFAULT_LIMIT;
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_LIMITS.MAX_LIMIT
    ) {
      throw new SuperadminAccountingFinancialLedgerValidationException(
        SUPERADMIN_ACCOUNTING_FINANCIAL_LEDGER_ERRORS.VALIDATION_FAILED,
        'Invalid pagination bounds for ledger journals query.',
      );
    }

    const { items, total } = await this.readRepo.listJournalsAsync({ libraryId, page, limit });
    const balancedCount = items.filter((j) => {
      try {
        return BigInt(j.totalDebitMinor) === BigInt(j.totalCreditMinor) && BigInt(j.totalDebitMinor) > 0n;
      } catch {
        return false;
      }
    }).length;

    return {
      total,
      items,
      balancedCount,
      meta: buildPaginationMeta(total, page, limit),
    };
  }
}
